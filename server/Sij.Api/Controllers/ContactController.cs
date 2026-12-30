using Microsoft.AspNetCore.Mvc;
using Sij.Api.Data;
using Sij.Api.Models;

namespace Sij.Api.Controllers;

[ApiController]
[Route("api/contact")]
public sealed class ContactController(SijDatabase database) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] ContactRequest request, CancellationToken cancellationToken)
    {
        var name = request.Name?.Trim();
        var email = request.Email?.Trim();
        var service = request.Service?.Trim();
        var message = request.Message?.Trim();

        if (string.IsNullOrWhiteSpace(name)
            || string.IsNullOrWhiteSpace(email)
            || !email.Contains('@')
            || string.IsNullOrWhiteSpace(service)
            || string.IsNullOrWhiteSpace(message))
        {
            return BadRequest(new { error = "Please provide your name, valid email, service, and message." });
        }

        var id = await database.SaveContactAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, id });
    }
}
