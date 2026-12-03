using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NailCourse.Application.Services;
using NailCourse.Infrastructure.Data;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using NailCourse.Domain.Enums;

namespace NailCourse.Api.Controllers;
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class SpotPlayerController : ControllerBase
{
    private readonly ISpotPlayerService _spotPlayerService;
    private readonly ApplicationDbContext _db;

    public SpotPlayerController(
        ISpotPlayerService spotPlayerService,
        ApplicationDbContext db)
    {
        _spotPlayerService = spotPlayerService;
        _db = db;
    }

    
[HttpPost("issue-missing-license")]
public async Task<IActionResult> IssueMissingLicense()
{
    var userId = "4cf93293-7f43-4b37-807a-a17dcc370cf4";
    var courseId = Guid.Parse("20000000-0000-0000-0000-000000000001");
    var orderId = Guid.Parse("D4D9B591-0CC8-42D8-B07D-48EC540A3D41");
    var enrollmentId = Guid.Parse("7E159871-8302-4E50-B4B9-C98DCD9E66C5");

    var order = await _db.Orders
        .Include(x => x.Items)
        .FirstOrDefaultAsync(x =>
            x.Id == orderId &&
            x.UserId == userId &&
            x.Status == OrderStatus.Paid);

    if (order == null)
        return NotFound(new { message = "سفارش پرداخت‌شده پیدا نشد." });

    if (!order.Items.Any(x => x.CourseId == courseId))
        return BadRequest(new { message = "این سفارش شامل دوره موردنظر نیست." });

    var enrollment = await _db.Enrollments
        .FirstOrDefaultAsync(x =>
            x.Id == enrollmentId &&
            x.UserId == userId &&
            x.CourseId == courseId &&
            x.IsActive);

    if (enrollment == null)
        return NotFound(new { message = "ثبت‌نام فعال پیدا نشد." });

    var existingLicense = await _db.SpotPlayerLicenses
        .FirstOrDefaultAsync(x =>
            x.EnrollmentId == enrollmentId &&
            x.CourseId == courseId);

    if (existingLicense != null)
        return Ok(new
        {
            message = "برای این ثبت‌نام لایسنس موجود است.",
            existingLicense.SpotPlayerLicenseId
        });

    var course = await _db.Courses
        .FirstOrDefaultAsync(x =>
            x.Id == courseId &&
            !string.IsNullOrWhiteSpace(x.SpotPlayerCourseId));

    if (course == null)
        return BadRequest(new { message = "شناسه دوره SpotPlayer تنظیم نشده است." });

    var user = await _db.Users.FirstOrDefaultAsync(x => x.Id == userId);
    if (user == null)
        return NotFound(new { message = "هنرجو پیدا نشد." });

    var customerName = $"{user.FirstName} {user.LastName}".Trim();
    if (string.IsNullOrWhiteSpace(customerName))
        customerName = user.UserName ?? user.Email ?? userId;

    var license = await _spotPlayerService.CreateLicenseAsync(
        course,
        customerName,
        order.Id.ToString(),
        true);

    license.OrderId = order.Id;
    license.EnrollmentId = enrollment.Id;

    _db.SpotPlayerLicenses.Add(license);
    await _db.SaveChangesAsync();

    return Ok(new
    {
        message = "لایسنس برای ثبت‌نام موجود صادر و ذخیره شد.",
        license.SpotPlayerLicenseId,
        license.LicenseKey,
        license.LicenseUrl,
        license.IsTest
    });
}

 
[HttpGet("my-license/{courseId:guid}")]
public async Task<IActionResult> GetMyLicense(Guid courseId)
{
    var userId =
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? User.FindFirstValue("sub")
        ?? User.FindFirstValue("userId");

    if (string.IsNullOrWhiteSpace(userId))
        return Unauthorized();

    // فقط دوره‌هایی که به SpotPlayer متصل‌اند.
    var courseExists = await _db.Courses
        .AsNoTracking()
        .AnyAsync(x =>
            x.Id == courseId &&
            !string.IsNullOrWhiteSpace(x.SpotPlayerCourseId));

    if (!courseExists)
    {
        return NotFound(new
        {
            message = "این دوره به SpotPlayer متصل نیست."
        });
    }

    // ثبت‌نام فعال همین کاربر در همین دوره
    var enrollment = await _db.Enrollments
        .AsNoTracking()
        .Where(x =>
            x.CourseId == courseId &&
            x.UserId == userId &&
            x.IsActive)
        .OrderByDescending(x => x.EnrolledAt)
        .FirstOrDefaultAsync();

    if (enrollment == null)
    {
        return NotFound(new
        {
            message = "ثبت‌نام فعالی برای این دوره پیدا نشد."
        });
    }

    // لایسنس مرتبط با ثبت‌نام پیدا‌شده
    var license = await _db.SpotPlayerLicenses
    .AsNoTracking()
    .Where(x =>
        x.CourseId == courseId &&
        x.EnrollmentId == enrollment.Id &&
        x.OrderId != null)
    .OrderByDescending(x => x.CreatedAt)
    .FirstOrDefaultAsync();

    if (license == null)
    {
        return NotFound(new
        {
            message = "برای این ثبت‌نام هنوز لایسنس صادر نشده است."
        });
    }

    return Ok(new
    {
        license.SpotPlayerLicenseId,
        license.LicenseKey,
        license.LicenseUrl,
        license.IsTest
    });
}

}



