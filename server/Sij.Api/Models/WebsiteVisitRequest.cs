namespace Sij.Api.Models;

public sealed class WebsiteVisitRequest
{
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string? Page { get; set; }
    public string? Country { get; set; }
    public string? Region { get; set; }
    public string? City { get; set; }
}
