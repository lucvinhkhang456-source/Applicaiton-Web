using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("answers")]
[Index("QuestionId", Name = "QUESTION_ID")]
[Index("SelectedOptionId", Name = "SELECTED_OPTION_ID")]
[Index("SubmissionId", Name = "SUBMISSION_ID")]
public partial class Answer
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("SUBMISSION_ID")]
    public int SubmissionId { get; set; }

    [Column("QUESTION_ID")]
    public int QuestionId { get; set; }

    [Column("SELECTED_OPTION_ID")]
    public int? SelectedOptionId { get; set; }

    [Column("ESSAY_TEXT", TypeName = "text")]
    public string? EssayText { get; set; }

    [Column("SCORE")]
    [Precision(5, 2)]
    public decimal? Score { get; set; }

    [Column("IS_CORRECT")]
    public bool? IsCorrect { get; set; }

    [ForeignKey("QuestionId")]
    [InverseProperty("Answers")]
    public virtual Question Question { get; set; } = null!;

    [ForeignKey("SelectedOptionId")]
    [InverseProperty("Answers")]
    public virtual Option? SelectedOption { get; set; }

    [ForeignKey("SubmissionId")]
    [InverseProperty("Answers")]
    public virtual Submission Submission { get; set; } = null!;
}
