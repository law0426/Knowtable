
using Knowtable.Api.Mapping;
using Knowtable.Api.Models;
using Knowtable.Api.Storage;
using Knowtable.Api.Configuration;

namespace Knowtable.Api.Services;

public sealed class StorageOrchestrator
{
    private readonly IProjectStorage _projectStorage;
    private readonly CardOrchestrator _cardOrchestrator;

    public StorageOrchestrator(
        IProjectStorage projectStorage,
        CardOrchestrator cardOrchestrator)
    {
        _projectStorage = projectStorage;
        _cardOrchestrator = cardOrchestrator;
    }

    public async Task<ProjectDto> LoadDraftProjectAsync(
        CancellationToken cancellationToken = default)
    {
        var welcomeCard = await _cardOrchestrator.GetOrCreateWelcomeCardAsync(
            cancellationToken);

        return new ProjectDto
        {
            Id = Guid.Empty,
            Title = string.Empty,
            SavedAtUtc = DateTimeOffset.UtcNow,
            Cards =
            {
                _cardOrchestrator.ToDto(
                    welcomeCard, ProjectConfig.CreateWelcomeCardGeometry())
            }
        };
    }

    public async Task<ProjectDto> CreateProjectAsync(
        string title,
        List<string>? tags = null,
        CancellationToken cancellationToken = default)
    {
        var welcomeCard = await _cardOrchestrator.GetOrCreateWelcomeCardAsync(
            cancellationToken);

        var geometry = ProjectConfig.CreateWelcomeCardGeometry();

        var project = new ProjectDocument
        {
            Id = Guid.NewGuid(),
            Title = title,
            Tags = tags?.ToList() ?? new(),
            Cards =
            {
                new CardInstance
                {
                    CardId = welcomeCard.Id,
                    Geometry = geometry
                }
            }
        };

        await _projectStorage.StoreProjectAsync(
            project, cancellationToken);

        var workingCopy = await _cardOrchestrator.CreateWorkingCopyAsync(
            project.Id, welcomeCard, cancellationToken);

        return new ProjectDto
        {
            Id = project.Id,
            Title = project.Title,
            SavedAtUtc = project.SavedAtUtc,
            Cards =
            {
                _cardOrchestrator.ToDto(workingCopy, geometry)
            },
            Tags = project.Tags.ToList()
        };
    }

    public Task<IReadOnlyList<ProjectDocument>> ListProjectsAsync(
        CancellationToken cancellationToken = default)
    {
        return _projectStorage.ListProjectsAsync(cancellationToken);
    }

    public async Task<ProjectDto?> LoadProjectAsync(
        Guid projectId,
        CancellationToken cancellationToken = default)
    {
        var project = await _projectStorage.LoadProjectAsync(
            projectId, cancellationToken);

        if (project is null)
            return null;

        var cards = new List<CardDto>(project.Cards.Count);

        foreach (var instance in project.Cards)
        {
            var card = await _cardOrchestrator.LoadProjectCardAsync(
                projectId, instance.CardId, cancellationToken);

            cards.Add(
                _cardOrchestrator.ToDto(card, instance.Geometry));
        }

        return new ProjectDto
        {
            Id = project.Id,
            Title = project.Title,
            SavedAtUtc = project.SavedAtUtc,
            Cards = cards,
            Tags = project.Tags.ToList()
        };
    }

    public async Task<ProjectDto> SaveDraftProjectAsync(
        ProjectDto draft,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(draft);

        if (draft.Id != Guid.Empty)
        {
            throw new ArgumentException(
                "Only drafts without a project ID can use this operation.",
                nameof(draft));
        }

        draft.Id = Guid.NewGuid();

        return await SaveProjectAsync(draft, cancellationToken);
    }

    public async Task<ProjectDto> SaveProjectAsync(
        ProjectDto project,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(project);

        if (project.Id == Guid.Empty)
            throw new ArgumentException("Project ID cannot be empty.");

        EnsureUniqueCardIds(project.Cards);

        var existingProject = await _projectStorage.LoadProjectAsync(
            project.Id, cancellationToken);

        // Create the initial project folder before storing working copies.
        if (existingProject is null)
        {
            var initialDocument = new ProjectDocument
            {
                Id = project.Id,
                Title = project.Title,
                Tags = project.Tags.ToList(),
                Cards = new()
            };

            await _projectStorage.StoreProjectAsync(
                initialDocument, cancellationToken);
        }

        // Save cards before publishing their references in the manifest.
        foreach (var card in project.Cards)
        {
            await _cardOrchestrator.SaveCardAsync(
                project.Id, card, cancellationToken);
        }

        return await AutosaveProjectLayoutAsync(
            project, cancellationToken);
    }

    public async Task<ProjectDto> AutosaveProjectLayoutAsync(
        ProjectDto project,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(project);

        if (project.Id == Guid.Empty)
            throw new ArgumentException("Project ID cannot be empty.");

        EnsureUniqueCardIds(project.Cards);

        var document = new ProjectDocument
        {
            Id = project.Id,
            Title = project.Title,
            Cards = project.Cards
                .Select(CardMapper.ToInstance)
                .ToList(),
            Tags = project.Tags.ToList()
        };

        await _projectStorage.StoreProjectAsync(
            document, cancellationToken);

        project.SavedAtUtc = document.SavedAtUtc;

        return project;
    }

    private static void EnsureUniqueCardIds(List<CardDto> cards)
    {
        if (cards.Select(card => card.Id).Distinct().Count() != cards.Count)
        {
            throw new InvalidOperationException(
                "A project cannot contain duplicate card IDs.");
        }
    }
}
