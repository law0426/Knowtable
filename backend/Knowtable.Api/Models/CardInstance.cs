namespace Knowtable.Api.Models;

public sealed class CardInstance
{
    public Guid CardId { get; set; }

    public CardGeometry Geometry { get; set; } = new();
}

public sealed class CardGeometry
{
    public const double DefaultWidth = 240;
    public const double DefaultHeight = 180;

    public double X { get; set; }
    public double Y { get; set; }

    public double Width { get; set; } = DefaultWidth;
    public double Height { get; set; } = DefaultHeight;
}