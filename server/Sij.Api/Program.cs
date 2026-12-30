
using Sij.Api.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new Microsoft.OpenApi.OpenApiInfo
    {
        Title = "SIJ API",
        Version = "v1",
        Description = "Website visits, AI chat, and contact request APIs"
    });
});

builder.Services.AddSingleton<SijDatabase>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy => policy
        .AllowAnyOrigin()
        .AllowAnyHeader()
        .AllowAnyMethod());
});

var app = builder.Build();

// Enable Swagger in all environments temporarily
app.UseSwagger();

app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint(
        "/swagger/v1/swagger.json",
        "SIJ API v1"
    );

    options.RoutePrefix = "swagger";
});

app.UseCors("Frontend");

app.UseAuthorization();

app.MapControllers();

// Root API health check
app.MapGet("/", () => Results.Ok(new
{
    status = "Success",
    message = "SIJ API is running",
    version = "1.0"
}));

var database = app.Services.GetRequiredService<SijDatabase>();
app.Lifetime.ApplicationStarted.Register(() =>
{
    _ = InitializeDatabaseAsync(database, app);
});

app.Run();

static async Task InitializeDatabaseAsync(SijDatabase database, WebApplication app)
{
    try
    {
        await database.InitializeAsync(app.Lifetime.ApplicationStopping);
    }
    catch (OperationCanceledException) when (app.Lifetime.ApplicationStopping.IsCancellationRequested)
    {
    }
    catch (Exception exception)
    {
        app.Logger.LogWarning(
            exception,
            "SQL Server is unavailable. Database endpoints may not work."
        );
    }
}
