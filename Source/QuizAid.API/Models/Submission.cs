using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("submissions")]
[Index("QuizId", Name = "QUIZ_ID")]
[Index("UserId", Name = "USER_ID")]
public partial class Submission
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("QUIZ_ID")]
    public int QuizId { get; set; }

    [Column("USER_ID")]
    public int UserId { get; set; }

    [Column("START_TIME", TypeName = "datetime")]
    public DateTime? StartTime { get; set; }

    [Column("END_TIME", TypeName = "datetime")]
    public DateTime? EndTime { get; set; }

    [Column("TOTAL_SCORE")]
    [Precision(5, 2)]
    public decimal? TotalScore { get; set; }

    [Column("MAX_SCORE")]
    [Precision(5, 2)]
    public decimal? MaxScore { get; set; }

    [Column("STATUS", TypeName = "enum('InProgress','Submitted','Graded')")]
    public string? Status { get; set; }

    [InverseProperty("Submission")]
    public virtual ICollection<Answer> Answers { get; set; } = new List<Answer>();

    [ForeignKey("QuizId")]
    [InverseProperty("Submissions")]
    public virtual Quiz Quiz { get; set; } = null!;

    [ForeignKey("UserId")]
    [InverseProperty("Submissions")]
    public virtual User User { get; set; } = null!;
}
