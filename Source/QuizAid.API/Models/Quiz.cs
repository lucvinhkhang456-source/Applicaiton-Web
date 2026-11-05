using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("quizzes")]
[Index("CreatorId", Name = "CREATOR_ID")]
public partial class Quiz
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("TITLE")]
    [StringLength(255)]
    public string Title { get; set; } = null!;

    [Column("DESCRIPTION", TypeName = "text")]
    public string? Description { get; set; }

    [Column("CREATOR_ID")]
    public int? CreatorId { get; set; }

    [Column("TIME_LIMIT_MINUTES")]
    public int? TimeLimitMinutes { get; set; }

    [Column("CREATED_AT", TypeName = "datetime")]
    public DateTime? CreatedAt { get; set; }

    [ForeignKey("CreatorId")]
    [InverseProperty("Quizzes")]
    public virtual User? Creator { get; set; }

    [InverseProperty("Quiz")]
    public virtual ICollection<Question> Questions { get; set; } = new List<Question>();

    [InverseProperty("Quiz")]
    public virtual ICollection<Submission> Submissions { get; set; } = new List<Submission>();
}
