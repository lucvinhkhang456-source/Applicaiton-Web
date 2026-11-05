
using Microsoft.AspNetCore.Mvc;
using QuizAid.API.Services;
using QuizAid.API.DTOS;
using QuizAid.API.Data;
using System.Security.Principal;
using Microsoft.EntityFrameworkCore;
using QuizAid.API.Models;
using System.ComponentModel.DataAnnotations;
namespace QuizAid.API.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly AppDbContext _context;

    private readonly IEmailService _emailService;
    public AuthController(IAuthService authService, AppDbContext context, IEmailService emailService)
    {
        _authService = authService;
        _context = context;
        _emailService = emailService;
    }
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        var r = await _authService.RegisterAsync(dto);
        return r.Success ? Ok(new { message = r.Message }) : BadRequest(new { message = r.Message });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var r = await _authService.LoginAsync(dto);
        if (!r.Success) return Unauthorized(new { message = r.Message });
        return Ok(new { message = r.Message, token = r.Token, role = r.Role, username = r.UserName });
    }

    [HttpPost("forgot-password")]
    public async Task<ActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
        if (user == null)
        {
            return Ok(new { message = "Nếu email tồn tại , mã OPT đã được gửi" });
        }
        // Sinh mã OTP 6 số
        var otpCode = new Random().Next(100000, 999999).ToString();
        var expiresAt = DateTime.UtcNow.AddMinutes(5);

        // Xóa các mã OTP cũ chưa dùng của email này trước khi thêm mã mới
        var oldCodes = _context.PasswordResetCodes.Where(c => c.Email == dto.Email && c.IsUsed == false).ToList();
        _context.PasswordResetCodes.Add(new PasswordResetCode
        {
            Email = dto.Email,
            Code = otpCode,
            ExpiresAt = expiresAt,
            IsUsed = false
        });
        await _context.SaveChangesAsync();

        try
        {
            await _emailService.SendOtpEmailAsync(dto.Email, otpCode);
            return Ok(new { message = "Mã OTP đã dược gửi đến email của bạn." });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[ERROR] Lỗi gửi email: {ex.Message}");
            return StatusCode(500, new { message = "Không thể gửi email OTP. Vui lòng kiểm tra cấu hình hoặc thử lại sau." });
        }

    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordOtpDto dto)
    {
        var otpRecord = await _context.PasswordResetCodes.FirstOrDefaultAsync(c => c.Email == dto.Email && c.Code == dto.Code && c.IsUsed == false);

        if (otpRecord == null || otpRecord.ExpiresAt < DateTime.UtcNow)
        {
            return BadRequest(new { message = "Mã OTP không hợp lệ hoặc đã hết hạn!" });
        }

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
        if (user == null) return BadRequest(new { message = "User không tồn tại !" });

        user.Passwordhash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

        // Đánh dấu OTP đã dùng
        otpRecord.IsUsed = true;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Đặt lại mật khẩu thành công!" });
    }

    [HttpGet("{id}/leaderboard")]
    public async Task<ActionResult> getLeaderboard(int id)
    {
        try
        {
            var leaderboard = await _context.Submissions
            .Where(s => s.QuizId == id && s.Status == "Graded")
            .Include(s => s.User)
            .OrderByDescending(s => s.TotalScore)
            .ThenBy(s => s.EndTime) // Ai nộp sớm thì xếp trên
            .Take(10)
            .Select(s => new
            {
                username = s.User.Username,
                score = s.TotalScore,
                maxScore = s.MaxScore,
                percentage = s.MaxScore > 0 ? Math.Round((double)(s.TotalScore ?? 0m / s.MaxScore * 100), 2) : 0,
                completedAt = s.EndTime
            })
            .ToListAsync();
            return Ok(leaderboard);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Lỗi GetLeaderboard:{ex.Message}");
            return StatusCode(500, new { message = "Lỗi sever", error = ex.Message });
        }
    }
}