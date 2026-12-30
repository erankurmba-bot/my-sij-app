using Microsoft.AspNetCore.Mvc;

namespace Sij.Api.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => Ok(new { status = "healthy", service = "Sij.Api" });
}
