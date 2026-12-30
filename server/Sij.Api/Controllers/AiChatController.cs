using Microsoft.AspNetCore.Mvc;
using Sij.Api.Data;
using Sij.Api.Models;

namespace Sij.Api.Controllers;

[ApiController]
[Route("api/chat")]
public sealed class AiChatController(SijDatabase database) : ControllerBase
{
    [HttpGet("history")]
    public async Task<IActionResult> History(CancellationToken cancellationToken)
    {
        var messages = await database.GetChatHistoryAsync(GetVisitorIp(), cancellationToken);
        return Ok(new { messages });
    }

    [HttpPost("request")]
    public async Task<IActionResult> ProjectRequest([FromBody] ChatProjectRequest request, CancellationToken cancellationToken)
    {
        var requirement = request.Requirement?.Trim();
        if (string.IsNullOrWhiteSpace(requirement))
        {
            return BadRequest(new { error = "Please provide your project requirement." });
        }

        request.Requirement = requirement[..Math.Min(4000, requirement.Length)];
        var id = await database.SaveChatProjectAsync(request, GetVisitorIp(), cancellationToken);
        return StatusCode(StatusCodes.Status201Created, new { success = true, id });
    }

    [HttpPost("message")]
    public async Task<IActionResult> Message([FromBody] ChatMessageRequest request, CancellationToken cancellationToken)
    {
        var sender = request.Sender?.Trim().ToLowerInvariant();
        var message = request.Message?.Trim();

        if ((sender != "user" && sender != "bot") || string.IsNullOrWhiteSpace(message))
        {
            return BadRequest(new { error = "Sender and message are required." });
        }

        request.Sender = sender;
        request.Message = message[..Math.Min(4000, message.Length)];
        var id = await database.SaveChatMessageAsync(request, GetVisitorIp(), cancellationToken);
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
