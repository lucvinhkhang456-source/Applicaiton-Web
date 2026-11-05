using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("users")]
[Index("Email", Name = "EMAIL", IsUnique = true)]
public partial class User
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("EMAIL")]
    public string Email { get; set; } = null!;

    [Column("USERNAME")]
    [StringLength(100)]
    public string Username { get; set; } = null!;

    [Column("PASSWORDHASH")]
    [StringLength(255)]
    public string? Passwordhash { get; set; }

    [Column("ROLE")]
    [StringLength(50)]
    public string? Role { get; set; }

    [Column("AUTH_PROVIDER")]
    [StringLength(50)]
    public string? AuthProvider { get; set; }

    [Column("PROVIDER_ID")]
    [StringLength(255)]
    public string? ProviderId { get; set; }

    [Column("CREATED_AT", TypeName = "datetime")]
    public DateTime? CreatedAt { get; set; }

    [Column("UPDATED_AT", TypeName = "datetime")]
    public DateTime? UpdatedAt { get; set; }

    [InverseProperty("Creator")]
    public virtual ICollection<Quiz> Quizzes { get; set; } = new List<Quiz>();

    [InverseProperty("User")]
    public virtual ICollection<Submission> Submissions { get; set; } = new List<Submission>();
}
