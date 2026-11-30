
using System.Net.Http;
using System.Text.Json;

using Knowtable.Api.Models;

namespace Knowtable.Api.Services;

public sealed class CardEmbeddingService
{
    private readonly IOllamaEmbeddingService _embeddingService;
    private readonly ILogger<CardEmbeddingService> _logger;

    public CardEmbeddingService(
        IOllamaEmbeddingService embeddingService,
        ILogger<CardEmbeddingService> logger)
    {
        _embeddingService = embeddingService;
        _logger = logger;
    }

    public async Task UpdateEmbeddingAsync(
        CardDocument document,
        CardDocument? existingCard,
        CancellationToken cancellationToken = default)
    {
        var node = document.Metadata.Node
            ??= new SemanticNodeMetadata();

        var text = TiptapTextExtractor.ExtractText(
            document.FrontContent);

        if (string.IsNullOrWhiteSpace(text))
        {
            node.Embedding = null;
            node.IsEmbeddingUpToDate = false;
            return;
        }

        try
        {
            var embedding =
                await _embeddingService.GetOrCreateEmbeddingAsync(
                    text,
                    existingCard?.Metadata?.Node?.Embedding,
                    cancellationToken);

            node.Embedding = embedding;
            node.IsEmbeddingUpToDate = embedding is not null;
        }
        catch (OperationCanceledException)
            when (!cancellationToken.IsCancellationRequested)
        {
            MarkOutdated(document);

            _logger.LogWarning(
                "Embedding request timed out for card {CardId}.",
                document.Id);
        }
        catch (Exception ex) when (
            ex is HttpRequestException
            or InvalidOperationException
            or InvalidDataException
            or JsonException)
        {
            MarkOutdated(document);

            _logger.LogWarning(
                ex,
                "Embedding update failed for card {CardId}. Card content will still be saved.",
                document.Id);
        }
    }

    private static void MarkOutdated(CardDocument document)
    {
        document.Metadata.Node.IsEmbeddingUpToDate = false;
    }
}
