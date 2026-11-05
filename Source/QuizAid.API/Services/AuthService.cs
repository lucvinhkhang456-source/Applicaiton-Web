using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using System.IdentityModel.Tokens.Jwt;
using QuizAid.API.Data;
using QuizAid.API.DTOS;
using QuizAid.API.Models;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Security.Claims;

namespace QuizAid.API.Services;

public interface IAuthService
{
    Task<(bool Success, string Message, string? Token)> RegisterAsync(RegisterDto dto);
    Task<(bool Success, string Message, string? Token, string? Role, string? UserName)> LoginAsync(LoginDto dto);

}

public class AuthService : IAuthService
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _config;

    public AuthService(AppDbContext context, IConfiguration config)
    {
        _context = context;
        _config = config;
    }

    public async Task<(bool, string, string?)> RegisterAsync(RegisterDto dto)
    {
        if (await _context.Users.AnyAsync(u => u.Email == dto.Email))
            return (false, "Email đã được sử dụng.", null);

        if (!System.Text.RegularExpressions.Regex.IsMatch(dto.UserName, "^[a-zA-Z0-9_]+$"))
            return (false, "UserName chỉ chứa chữ cái ,số và dấu gạch dưới(_).", null);

        var user = new User
        {
            Email = dto.Email,
            Username = dto.UserName,
            Passwordhash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = "USER",
            AuthProvider = "Local"
        };
        _context.Users.Add(user);
        await _context.SaveChangesAsync();
        return (true, "Đăng ký thành công!", null);
    }

    public async Task<(bool, string, string?, string?, string?)> LoginAsync(LoginDto dto)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);
        if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.Passwordhash))
        {
            return (false, "Email hoặc mật khẩu không đúng.", null, null, null);
        }
        var token = GenerateJwtToken(user);
        return (true, "Đăng nhập thành công !", token, user.Role, user.Username);
    }
    private string GenerateJwtToken(User user)
    {
        var jwtSettings = _config.GetSection("JwtSettings");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["SecretKey"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier,user.Id.ToString()),
            new Claim(ClaimTypes.Email,user.Email),
            new Claim(ClaimTypes.Role, user.Role ?? "USER"),
            new Claim(ClaimTypes.Name, user.Username)
        };

        var token = new JwtSecurityToken(
            issuer: jwtSettings["Issuer"],
            audience: jwtSettings["Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(double.Parse(jwtSettings["ExpiryInMinutes"]!)),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}