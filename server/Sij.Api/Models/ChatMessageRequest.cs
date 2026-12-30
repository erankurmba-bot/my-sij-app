namespace Sij.Api.Models;

public sealed class ChatProjectRequest
{
    public string? Requirement { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Name { get; set; }
    public string? Technology { get; set; }
    public string? Budget { get; set; }
}

public sealed class ChatMessageRequest
{
    public string? Sender { get; set; }
    public string? Message { get; set; }
}
