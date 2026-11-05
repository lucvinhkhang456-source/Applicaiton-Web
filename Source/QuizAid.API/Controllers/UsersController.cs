using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuizAid.API.Data;

namespace QuizAid.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _context;

    public UsersController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("dashboard-stats")]
    public async Task<IActionResult> GetDashBoardStats()
    {
        try
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var totalQuizzes = await _context.Quizzes.CountAsync();
            var completedQuizzes = await _context.Submissions.CountAsync(s => s.UserId == userId && s.Status == "Graded");

            var avgScore = await _context.Submissions
                .Where(s => s.UserId == userId && s.Status == "Graded" && s.MaxScore > 0)
                .Select(s => (double)((s.TotalScore ?? 0m) / (s.MaxScore * 100 ?? 0m)))
                .DefaultIfEmpty(0)
                .AverageAsync();

            return Ok(new
            {
                totalQuizzes,
                completedQuizzes,
                averageScore = Math.Round(avgScore, 2)
            });
        }
        catch (Exception ex)
        {
            // 🔥 IN LỖI RA TERMINAL ĐỂ DỄ DEBUG
            Console.WriteLine("========================================");
            Console.WriteLine("❌ LỖI DATABASE TRONG GetDashBoardStats:");
            Console.WriteLine(ex.Message);
            Console.WriteLine("========================================");

            return StatusCode(500, new { message = "Lỗi kết nối Database", error = ex.Message });
        }
    }

    [HttpGet("me")]
    public async Task<ActionResult> GetMyProfile()
    {
        try
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var user = await _context.Users.FindAsync(userId);

            if (user == null) return NotFound(new { message = "Không tìm thấy user" });

            return Ok(new { user.Id, user.Username, user.Email, user.Role });
        }
        catch (Exception ex)
        {
            Console.WriteLine("❌ LỖI GetMyProfile: " + ex.Message);
            return StatusCode(500, new { message = "Lỗi server", error = ex.Message });
        }
    }

    [HttpGet("my-history")]
    public async Task<ActionResult> GetMyHistory()
    {
        try
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            Console.WriteLine($"[DEBUG] Lấy lịch sử cho UserId: {userId}");

            // BƯỚC 1: Lấy dữ liệu thô từ Database (Chỉ dùng Include và Where đơn giản)
            var submissions = await _context.Submissions
                .Include(s => s.Quiz)
                .Where(s => s.UserId == userId && s.Status == "Graded")
                .OrderByDescending(s => s.EndTime)
                .ToListAsync();

            Console.WriteLine($"[DEBUG] Tìm thấy {submissions.Count} bài làm.");

            // BƯỚC 2: Tính toán và chuyển đổi trong bộ nhớ C# (Tránh lỗi dịch SQL của EF Core)
            var history = submissions.Select(s =>
            {
                // Tính thời gian làm bài (EndTime là DateTime, StartTime là DateTime?)
                double timeTaken = 0;
                if (s.StartTime.HasValue && s.EndTime.HasValue)
                {
                    TimeSpan duration = s.EndTime.Value - s.StartTime.Value;
                    timeTaken = Math.Round(duration.TotalMinutes, 1);
                }

                // Tính phần trăm điểm
                double percentage = 0;
                if ((s.MaxScore ?? 0) > 0)
                {
                    decimal total = s.TotalScore ?? 0m;
                    decimal max = s.MaxScore ?? 1m;
                    percentage = Math.Round((double)(total / max * 100), 2);
                }

                return new
                {
                    id = s.Id,
                    quizId = s.QuizId,
                    quizTitle = s.Quiz?.Title ?? $"Đề thi #{s.QuizId}", // Xử lý nếu đề thi bị xóa
                    score = s.TotalScore,
                    maxScore = s.MaxScore,
                    percentage = percentage,
                    completedAt = s.EndTime,
                    timeTaken = timeTaken
                };
            }).ToList();

            return Ok(history);
        }
        catch (Exception ex)
        {
            // In lỗi chi tiết ra Terminal để dễ debug nếu vẫn có vấn đề
            Console.WriteLine("========================================");
            Console.WriteLine($"❌ LỖI GetMyHistory: {ex.Message}");
            Console.WriteLine($"Inner: {ex.InnerException?.Message}");
            Console.WriteLine("========================================");

            return StatusCode(500, new
            {
                message = "Lỗi server khi lấy lịch sử",
                error = ex.Message
            });
        }
    }
}