using Microsoft.EntityFrameworkCore;
using NailCourse.Infrastructure.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using NailCourse.Infrastructure.Identity;
using System.Text;
using NailCourse.Application.Interfaces;
using NailCourse.Infrastructure.Services;
using System.Security.Claims;
using Microsoft.OpenApi;
using NailCourse.Application.Services;
using System.Text.RegularExpressions;



var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddCors(options =>
{
    options.AddPolicy("NextJs", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:3000",
                "http://localhost:3001")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});
builder.Services.AddScoped<IPaymentService, ZarinpalPaymentService>();
builder.Services.AddScoped<IOrderCompletionService, OrderCompletionService>();
builder.Services.AddHttpClient<ZarinpalPaymentService>();
builder.Services.AddHttpClient();
builder.Services.AddScoped<ISpotPlayerService, SpotPlayerService>();
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services
    .AddIdentityCore<ApplicationUser>(options =>
    {
        options.User.RequireUniqueEmail = true;

        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireNonAlphanumeric = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        options.Lockout.AllowedForNewUsers = true;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddDefaultTokenProviders();
    var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key is missing.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,

            IssuerSigningKey =
                new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(jwtKey))
        };
    });
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "JWT Authorization header using the Bearer scheme."
    });

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("bearer", document)] = []
        });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    foreach (var role in new[] { "Admin", "Teacher", "Student" })
    {
        if (!await roleManager.RoleExistsAsync(role))
            await roleManager.CreateAsync(new IdentityRole(role));
    }

    var teacherEmail = builder.Configuration["Teacher:Email"]?.Trim();
    if (!string.IsNullOrWhiteSpace(teacherEmail))
    {
        var teacher = await userManager.FindByEmailAsync(teacherEmail);
        if (teacher != null)
{
    if (!await userManager.IsInRoleAsync(teacher, "Teacher"))
    {
        var addTeacherRole = await userManager.AddToRoleAsync(
            teacher,
            "Teacher");

        if (!addTeacherRole.Succeeded)
        {
            throw new InvalidOperationException(
                "Unable to assign the Teacher role.");
        }
    }

    if (await userManager.IsInRoleAsync(teacher, "Student"))
    {
        var removeStudentRole = await userManager.RemoveFromRoleAsync(
            teacher,
            "Student");

        if (!removeStudentRole.Succeeded)
        {
            throw new InvalidOperationException(
                "Unable to remove the Student role from the configured teacher.");
        }
    }

            // One-time migration/backfill for existing courses created before course ownership existed.
            // Only the explicitly configured teacher receives these legacy courses.
            var legacyCourses = await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>()
                .Courses
                .Where(c => c.TeacherId == null)
                .ToListAsync();

            if (legacyCourses.Count > 0)
            {
                foreach (var course in legacyCourses)
                    course.TeacherId = teacher.Id;

                await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().SaveChangesAsync();
            }
        }
    }
}


app.MapMethods("/spotx", new[] { "GET", "HEAD" }, async (
    HttpContext context,
    IHttpClientFactory httpClientFactory,
    CancellationToken cancellationToken) =>
{
    var x = context.Request.Cookies["X"] ?? string.Empty;

    var refresh = context.Request.Query.ContainsKey("f");

    if (!refresh && x.Length >= 36)
    {
        var expiryText = x.Substring(24, 12);

        if (long.TryParse(
            expiryText,
            System.Globalization.NumberStyles.HexNumber,
            null,
            out var expiry))
        {
            refresh = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() >= expiry;
        }
        else
        {
            refresh = true;
        }
    }
    else if (string.IsNullOrWhiteSpace(x))
    {
        refresh = true;
    }

    if (!refresh)
        return Results.NoContent();

    using var request = new HttpRequestMessage(
        HttpMethod.Head,
        "https://app.spotplayer.ir/");

    request.Headers.TryAddWithoutValidation(
        "Cookie", $"X={x}");

    var client = httpClientFactory.CreateClient();

    using var response = await client.SendAsync(
        request,
        HttpCompletionOption.ResponseHeadersRead,
        cancellationToken);

    if (!response.IsSuccessStatusCode)
        return Results.Problem(
            "SpotPlayer cookie synchronization failed.",
            statusCode: StatusCodes.Status502BadGateway);

    if (!response.Headers.TryGetValues(
        "Set-Cookie", out var setCookies))
    {
        return Results.Problem(
            "SpotPlayer did not return a cookie.",
            statusCode: StatusCodes.Status502BadGateway);
    }

    var match = Regex.Match(
        string.Join("; ", setCookies),
        @"(?:^|[,;]\s*)X=([a-f0-9]+);",
        RegexOptions.IgnoreCase);

    if (!match.Success)
        return Results.Problem(
            "SpotPlayer returned an invalid cookie.",
            statusCode: StatusCodes.Status502BadGateway);

    context.Response.Cookies.Append(
        "X",
        match.Groups[1].Value,
        new CookieOptions
        {
            Path = "/",
            Expires = DateTimeOffset.UtcNow.AddDays(400),
            Secure = context.Request.IsHttps,
            HttpOnly = false,
            IsEssential = true,
            SameSite = SameSiteMode.Lax
        });

    return Results.NoContent();
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("NextJs");
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider
        .GetRequiredService<ApplicationDbContext>();

    await DbSeeder.SeedAsync(context);
}

app.Run();