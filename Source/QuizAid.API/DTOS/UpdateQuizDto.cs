namespace QuizAid.API.DTOS;

public class UpdateQuizDto
{
    public string? Title { get; set; }
    public string? Description { get; set; }
    public int TimeLimitMinutes { get; set; }
}