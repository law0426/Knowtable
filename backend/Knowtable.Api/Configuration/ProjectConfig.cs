
using Knowtable.Api.Models;

namespace Knowtable.Api.Configuration;

public static class ProjectConfig
{
    public static CardGeometry CreateWelcomeCardGeometry() => new()
    {
        X = 100,
        Y = 100,
        Width = 560,
        Height = 280
    };
}
