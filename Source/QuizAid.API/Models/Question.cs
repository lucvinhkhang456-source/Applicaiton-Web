using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("questions")]
[Index("QuizId", Name = "QUIZ_ID")]
public partial class Question
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("QUIZ_ID")]
    public int QuizId { get; set; }

    [Column("TYPE", TypeName = "enum('MULTIPLECHOICE','ESSAY')")]
    public string Type { get; set; } = null!;

    [Column("QUESTION_TEXT", TypeName = "text")]
    public string QuestionText { get; set; } = null!;

    [Column("SCORE")]
    [Precision(5, 2)]
    public decimal? Score { get; set; }

    [Column("KEYWORDS_FOR_GRADING", TypeName = "text")]
    public string? KeywordsForGrading { get; set; }

    [InverseProperty("Question")]
    public virtual ICollection<Answer> Answers { get; set; } = new List<Answer>();

    [InverseProperty("Question")]
    public virtual ICollection<Option> Options { get; set; } = new List<Option>();

    [ForeignKey("QuizId")]
    [InverseProperty("Questions")]
    public virtual Quiz Quiz { get; set; } = null!;
}
