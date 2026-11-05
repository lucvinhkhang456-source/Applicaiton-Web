using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace QuizAid.API.Models;

[Table("options")]
[Index("QuestionId", Name = "QUESTION_ID")]
public partial class Option
{
    [Key]
    [Column("ID")]
    public int Id { get; set; }

    [Column("QUESTION_ID")]
    public int QuestionId { get; set; }

    [Column("OPTION_TEXT", TypeName = "text")]
    public string OptionText { get; set; } = null!;

    [Column("IS_CORRECT")]
    public bool? IsCorrect { get; set; }

    [InverseProperty("SelectedOption")]
    public virtual ICollection<Answer> Answers { get; set; } = new List<Answer>();

    [ForeignKey("QuestionId")]
    [InverseProperty("Options")]
    public virtual Question Question { get; set; } = null!;
}
