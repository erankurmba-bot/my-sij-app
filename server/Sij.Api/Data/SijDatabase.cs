using System.Text.Json;
using Microsoft.Data.SqlClient;
using Sij.Api.Models;

namespace Sij.Api.Data;

public sealed class SijDatabase
{
    private readonly string _connectionString;

    private SqlConnection CreateConnection() => new(_connectionString);

    public SijDatabase(IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("SijDatabase")
            ?? throw new InvalidOperationException("SijDatabase connection string is not configured.");
        var builder = new SqlConnectionStringBuilder(connectionString)
        {
            ConnectTimeout = 60
        };
        _connectionString = builder.ConnectionString;
    }

    public async Task InitializeAsync(CancellationToken cancellationToken = default)
    {
        await using var databaseConnection = CreateConnection();
        await databaseConnection.OpenAsync(cancellationToken);

        const string sql = """
            IF OBJECT_ID(N'dbo.website_visits', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.website_visits (
                    id BIGINT IDENTITY(1,1) PRIMARY KEY,
                    ip_address NVARCHAR(100) NULL,
                    country NVARCHAR(100) NULL,
                    region NVARCHAR(100) NULL,
                    city NVARCHAR(100) NULL,
                    latitude FLOAT NULL,
                    longitude FLOAT NULL,
                    user_agent NVARCHAR(500) NULL,
                    page NVARCHAR(500) NULL,
                    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
                );
            END;

            IF OBJECT_ID(N'dbo.ai_chat_messages', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.ai_chat_messages (
                    id BIGINT IDENTITY(1,1) PRIMARY KEY,
                    ip_address NVARCHAR(100) NOT NULL,
                    sender NVARCHAR(10) NOT NULL,
                    message NVARCHAR(MAX) NOT NULL,
                    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
                    CONSTRAINT ck_ai_chat_sender CHECK (sender IN ('user', 'bot'))
                );
            END;

            IF OBJECT_ID(N'dbo.ai_project_requests', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.ai_project_requests (
                    id BIGINT IDENTITY(1,1) PRIMARY KEY,
                    ip_address NVARCHAR(100) NOT NULL,
                    requirement NVARCHAR(MAX) NOT NULL,
                    email NVARCHAR(320) NULL,
                    phone NVARCHAR(100) NULL,
                    name NVARCHAR(200) NULL,
                    technology NVARCHAR(500) NULL,
                    budget NVARCHAR(500) NULL,
                    status NVARCHAR(30) NOT NULL DEFAULT 'pending',
                    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
                );
            END;

            IF OBJECT_ID(N'dbo.contact_requests', N'U') IS NULL
            BEGIN
                CREATE TABLE dbo.contact_requests (
                    id BIGINT IDENTITY(1,1) PRIMARY KEY,
                    name NVARCHAR(200) NOT NULL,
                    email NVARCHAR(320) NOT NULL,
                    phone NVARCHAR(100) NULL,
                    company NVARCHAR(200) NULL,
                    service NVARCHAR(200) NOT NULL,
                    budget NVARCHAR(200) NULL,
                    timeline NVARCHAR(200) NULL,
                    message NVARCHAR(MAX) NOT NULL,
                    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
                );
            END;
        """;

        await using var command = new SqlCommand(sql, databaseConnection);
        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task<long> SaveVisitAsync(WebsiteVisitRequest request, string ipAddress, string userAgent, CancellationToken cancellationToken = default)
    {
        await using var connection = CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string sql = """
            INSERT INTO dbo.website_visits
                (ip_address, country, region, city, latitude, longitude, user_agent, page)
            OUTPUT INSERTED.id
            VALUES
                (@IpAddress, @Country, @Region, @City, @Latitude, @Longitude, @UserAgent, @Page);
        """;

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.AddWithValue("@IpAddress", ipAddress);
        command.Parameters.AddWithValue("@Country", (object?)request.Country ?? DBNull.Value);
        command.Parameters.AddWithValue("@Region", (object?)request.Region ?? DBNull.Value);
        command.Parameters.AddWithValue("@City", (object?)request.City ?? DBNull.Value);
        command.Parameters.AddWithValue("@Latitude", (object?)request.Latitude ?? DBNull.Value);
        command.Parameters.AddWithValue("@Longitude", (object?)request.Longitude ?? DBNull.Value);
        command.Parameters.AddWithValue("@UserAgent", (object?)userAgent ?? DBNull.Value);
        command.Parameters.AddWithValue("@Page", (object?)request.Page ?? "/");

        return (long)(await command.ExecuteScalarAsync(cancellationToken))!;
    }

    public async Task<long> SaveChatMessageAsync(ChatMessageRequest request, string ipAddress, CancellationToken cancellationToken = default)
    {
        await using var connection = CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string selectSql = """
            SELECT id, sender, message, created_at
            FROM dbo.ai_chat_messages
            WHERE ip_address = @IpAddress
            ORDER BY id ASC;
        """;

        var entries = new List<ChatHistoryItem>();
        long? keepId = null;

        await using (var selectCommand = new SqlCommand(selectSql, connection))
        {
            selectCommand.Parameters.AddWithValue("@IpAddress", ipAddress);
            await using var reader = await selectCommand.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                keepId ??= reader.GetInt64(0);
                var sender = reader.GetString(1);
                var message = reader.GetString(2);
                var createdAt = reader.GetDateTime(3);

                if (message.TrimStart().StartsWith('['))
                {
                    try
                    {
                        var savedEntries = JsonSerializer.Deserialize<List<ChatHistoryItem>>(message);
                        if (savedEntries is not null)
                        {
                            entries.AddRange(savedEntries);
                            continue;
                        }
                    }
                    catch (JsonException)
                    {
                    }
                }

                entries.Add(new ChatHistoryItem
                {
                    Sender = sender,
                    Message = message,
                    CreatedAt = createdAt
                });
            }
        }

        entries.Add(new ChatHistoryItem
        {
            Sender = request.Sender!,
            Message = request.Message!,
            CreatedAt = DateTime.UtcNow
        });

        var json = JsonSerializer.Serialize(entries);

        if (keepId is null)
        {
            const string insertSql = """
                INSERT INTO dbo.ai_chat_messages (ip_address, sender, message)
                OUTPUT INSERTED.id
                VALUES (@IpAddress, @Sender, @Message);
            """;

            await using var insertCommand = new SqlCommand(insertSql, connection);
            insertCommand.Parameters.AddWithValue("@IpAddress", ipAddress);
            insertCommand.Parameters.AddWithValue("@Sender", request.Sender!);
            insertCommand.Parameters.AddWithValue("@Message", json);
            return (long)(await insertCommand.ExecuteScalarAsync(cancellationToken))!;
        }

        const string updateSql = """
            UPDATE dbo.ai_chat_messages
            SET sender = @Sender, message = @Message
            WHERE id = @KeepId;

            DELETE FROM dbo.ai_chat_messages
            WHERE ip_address = @IpAddress AND id <> @KeepId;
        """;

        await using var updateCommand = new SqlCommand(updateSql, connection);
        updateCommand.Parameters.AddWithValue("@Sender", request.Sender!);
        updateCommand.Parameters.AddWithValue("@Message", json);
        updateCommand.Parameters.AddWithValue("@KeepId", keepId.Value);
        updateCommand.Parameters.AddWithValue("@IpAddress", ipAddress);
        await updateCommand.ExecuteNonQueryAsync(cancellationToken);

        return keepId.Value;
    }

    public async Task<IReadOnlyList<ChatHistoryItem>> GetChatHistoryAsync(string ipAddress, CancellationToken cancellationToken = default)
    {
        await using var connection = CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string sql = """
            SELECT sender, message, created_at
            FROM dbo.ai_chat_messages
            WHERE ip_address = @IpAddress
            ORDER BY id ASC;
        """;

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.AddWithValue("@IpAddress", ipAddress);

        var items = new List<ChatHistoryItem>();
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            var sender = reader.GetString(0);
            var message = reader.GetString(1);
            var createdAt = reader.GetDateTime(2);

            if (message.TrimStart().StartsWith('['))
            {
                try
                {
                    var savedEntries = JsonSerializer.Deserialize<List<ChatHistoryItem>>(message);
                    if (savedEntries is not null)
                    {
                        items.AddRange(savedEntries);
                        continue;
                    }
                }
                catch (JsonException)
                {
                }
            }

            items.Add(new ChatHistoryItem
            {
                Sender = sender,
                Message = message,
                CreatedAt = createdAt
            });
        }

        return items;
    }

    public async Task<long> SaveChatProjectAsync(ChatProjectRequest request, string ipAddress, CancellationToken cancellationToken = default)
    {
        await using var connection = CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string sql = """
            INSERT INTO dbo.ai_project_requests
                (ip_address, requirement, email, phone, name, technology, budget)
            OUTPUT INSERTED.id
            VALUES
                (@IpAddress, @Requirement, @Email, @Phone, @Name, @Technology, @Budget);
        """;

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.AddWithValue("@IpAddress", ipAddress);
        command.Parameters.AddWithValue("@Requirement", request.Requirement!.Trim());
        command.Parameters.AddWithValue("@Email", (object?)request.Email?.Trim().ToLowerInvariant() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Phone", (object?)request.Phone?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Name", (object?)request.Name?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Technology", (object?)request.Technology?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Budget", (object?)request.Budget?.Trim() ?? DBNull.Value);

        return (long)(await command.ExecuteScalarAsync(cancellationToken))!;
    }

    public async Task<long> SaveContactAsync(ContactRequest request, CancellationToken cancellationToken = default)
    {
        await using var connection = CreateConnection();
        await connection.OpenAsync(cancellationToken);

        const string sql = """
            INSERT INTO dbo.contact_requests
                (name, email, phone, company, service, budget, timeline, message)
            OUTPUT INSERTED.id
            VALUES
                (@Name, @Email, @Phone, @Company, @Service, @Budget, @Timeline, @Message);
        """;

        await using var command = new SqlCommand(sql, connection);
        command.Parameters.AddWithValue("@Name", request.Name!.Trim());
        command.Parameters.AddWithValue("@Email", request.Email!.Trim().ToLowerInvariant());
        command.Parameters.AddWithValue("@Phone", (object?)request.Phone?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Company", (object?)request.Company?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Service", request.Service!.Trim());
        command.Parameters.AddWithValue("@Budget", (object?)request.Budget?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Timeline", (object?)request.Timeline?.Trim() ?? DBNull.Value);
        command.Parameters.AddWithValue("@Message", request.Message!.Trim());

        return (long)(await command.ExecuteScalarAsync(cancellationToken))!;
    }
}
