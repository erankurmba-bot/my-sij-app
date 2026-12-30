using System.Text.Json.Serialization;

namespace Sij.Api.Models;

public sealed class ChatHistoryItem
{
    [JsonPropertyName("sender")]
    public required string Sender { get; init; }

    [JsonPropertyName("message")]
    public required string Message { get; init; }

    [JsonPropertyName("createdAt")]
    public required DateTime CreatedAt { get; init; }
}
