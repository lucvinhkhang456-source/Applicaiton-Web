
using System.ComponentModel.DataAnnotations;

namespace QuizAid.API.DTOS;

public class ResetPasswordOtpDto
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;
    
    [Required, Length(6, 6)]
    public string Code { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string NewPassword { get; set; } = string.Empty;
}