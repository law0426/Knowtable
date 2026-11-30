using System.Text.Json;

namespace Knowtable.Api.Models;

public sealed class CardDto
{
    public Guid Id { get; set; }

    public JsonElement? FrontContent { get; set; }

    public List<string> TagIds { get; set; } = new();

    public double X { get; set; }
    public double Y { get; set; }

    public double Width { get; set; } = CardGeometry.DefaultWidth;
    public double Height { get; set; } = CardGeometry.DefaultHeight;

    public DateTimeOffset SavedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}