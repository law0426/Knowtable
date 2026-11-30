using System.Text.Json;
using Knowtable.Api.Models;

namespace Knowtable.Api.Mapping;

public static class CardMapper
{
    public static CardDto ToDto(
        CardDocument card,
        CardGeometry geometry)
    {
        ArgumentNullException.ThrowIfNull(card);
        ArgumentNullException.ThrowIfNull(geometry);

        return new CardDto
        {
            Id = card.Id,
            FrontContent = CloneContent(card.FrontContent),
            TagIds = card.Metadata?.TagIds?.ToList() ?? new(),
            X = geometry.X,
            Y = geometry.Y,
            Width = geometry.Width,
            Height = geometry.Height,
            SavedAtUtc = card.SavedAtUtc
        };
    }

    public static CardDocument CreateWorkingCopy(CardDocument source)
    {
        ArgumentNullException.ThrowIfNull(source);

        var metadata = CloneMetadata(source.Metadata);
        metadata.CardId = source.Id;

        return new CardDocument
        {
            Id = source.Id,
            FrontContent = CloneContent(source.FrontContent),
            Metadata = metadata,
            SavedAtUtc = source.SavedAtUtc
        };
    }

    public static CardDocument ToDocument(
        CardDto card,
        DateTimeOffset savedAtUtc,
        CardDocument? existingCard)
    {
        ArgumentNullException.ThrowIfNull(card);

        var metadata = CloneMetadata(existingCard?.Metadata);

        metadata.CardId = card.Id;
        metadata.TagIds = card.TagIds.ToList();

        return new CardDocument
        {
            Id = card.Id,
            FrontContent = CloneContent(card.FrontContent),
            Metadata = metadata,
            SavedAtUtc = savedAtUtc
        };
    }

    public static CardGeometry ToGeometry(CardDto card)
    {
        ArgumentNullException.ThrowIfNull(card);

        return new CardGeometry
        {
            X = card.X,
            Y = card.Y,
            Width = card.Width,
            Height = card.Height
        };
    }

    public static CardInstance ToInstance(CardDto card)
    {
        ArgumentNullException.ThrowIfNull(card);

        return new CardInstance
        {
            CardId = card.Id,
            Geometry = ToGeometry(card)
        };
    }

    private static CardMetadataDocument CloneMetadata(
        CardMetadataDocument? metadata)
    {
        var sourceNode = metadata?.Node;
        var sourceEmbedding = sourceNode?.Embedding;

        return new CardMetadataDocument
        {
            CardId = metadata?.CardId ?? Guid.Empty,
            TagIds = metadata?.TagIds?.ToList() ?? new(),
            Node = new SemanticNodeMetadata
            {
                IsEmbeddingUpToDate = sourceNode?.IsEmbeddingUpToDate ?? false,
                Id = sourceNode?.Id is Guid nodeId &&
                     nodeId != Guid.Empty
                    ? nodeId
                    : Guid.NewGuid(),

                Type = string.IsNullOrWhiteSpace(sourceNode?.Type)
                    ? "content"
                    : sourceNode.Type,

                Embedding = sourceEmbedding is null
                    ? null
                    : new EmbeddingMetadata
                    {
                        Model = sourceEmbedding.Model,
                        ModelDigest = sourceEmbedding.ModelDigest,
                        Dimensions = sourceEmbedding.Dimensions,
                        InputHash = sourceEmbedding.InputHash,
                        Vector = sourceEmbedding.Vector?.ToArray()
                            ?? Array.Empty<float>()
                    }
            }
        };
    }

    private static JsonElement? CloneContent(JsonElement? content)
    {
        if (content is null ||
            content.Value.ValueKind == JsonValueKind.Undefined)
        {
            return null;
        }

        return content.Value.Clone();
    }
}