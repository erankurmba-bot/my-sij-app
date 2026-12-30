using Microsoft.AspNetCore.Mvc;
using Sij.Api.Data;
using Sij.Api.Models;

namespace Sij.Api.Controllers;

[ApiController]
[Route("api/visit")]
public sealed class WebsiteVisitsController(SijDatabase database) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WebsiteVisitRequest request, CancellationToken cancellationToken)
    {
        var ipAddress = GetVisitorIp();
        var userAgent = Request.Headers.UserAgent.ToString()[..Math.Min(500, Request.Headers.UserAgent.ToString().Length)];

        if (request.Latitude is < -90 or > 90 || request.Longitude is < -180 or > 180)
        {
            return BadRequest(new { error = "Invalid latitude or longitude." });
        }

        var id = await database.SaveVisitAsync(request, ipAddress, userAgent, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, id });
    }

    private string GetVisitorIp()
    {
        var forwarded = Request.Headers["X-Forwarded-For"].FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(forwarded))
        {
            return forwarded.Split(',', StringSplitOptions.TrimEntries)[0];
        }

        return HttpContext.Connection.RemoteIpAddress?.ToString() ?? string.Empty;
    }
}
