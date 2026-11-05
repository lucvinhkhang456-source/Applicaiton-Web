using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("password_reset_codes")]
[Index("Email", Name = "EMAIL")]
public partial class PasswordResetCode
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("EMAIL")]
    public string Email { get; set; } = null!;

    [Column("CODE")]
    [StringLength(10)]
    public string Code { get; set; } = null!;

    [Column("EXPIRES_AT", TypeName = "datetime")]
    public DateTime ExpiresAt { get; set; }

    [Column("IS_USED")]
    public bool? IsUsed { get; set; }

    [Column("CREATED_AT", TypeName = "datetime")]
    public DateTime? CreatedAt { get; set; }
}
