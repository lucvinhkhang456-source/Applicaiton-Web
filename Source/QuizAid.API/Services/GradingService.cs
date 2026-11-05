
using Microsoft.EntityFrameworkCore;
using QuizAid.API.Data;
using QuizAid.API.DTOS;
using QuizAid.API.Models;

namespace QuizAid.API.Services;

public interface IGradingService
{
    Task<Submission> GradeSubmissionAsync(int userId, SubmitQuizDto dto);
}

public class GradingService : IGradingService
{
    private readonly AppDbContext _context;

    public GradingService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<Submission> GradeSubmissionAsync(int UserId, SubmitQuizDto dto)
    {
        var submission = new Submission
        {
            QuizId = dto.QuizId,
            UserId = UserId,
            StartTime = DateTime.Now,
            EndTime = DateTime.Now,
            Status = "Graded"
        };
        _context.Submissions.Add(submission);
        await _context.SaveChangesAsync();

        decimal totalScore = 0;
        decimal maxScore = 0;

        foreach (var ansDto in dto.Answers)
        {
            var question = await _context.Questions
            .Include(q => q.Options)
            .FirstOrDefaultAsync(q => q.Id == ansDto.QuestionId);

            if (question == null)
            {
                Console.WriteLine($"[GRADING] ⚠️ LỖI: Không tìm thấy câu hỏi có ID = {ansDto.QuestionId}");
                continue;
            }
            Console.WriteLine($"[GRADING] Tìm thấy câu hỏi. Type trong DB là: '{question.Type}'");
            maxScore += question.Score ?? 0m;

            var answer = new Answer
            {
                SubmissionId = submission.Id,
                QuestionId = question.Id,
                SelectedOptionId = ansDto.SelectedOptionId,
                EssayText = ansDto.EssayText
            };
            // ✅ SỬA LỖI: So sánh không phân biệt hoa thường (IgnoreCase)

            if (question.Type.Equals("MultipleChoice", StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine($"[GRADING] Đây là câu TRẮC NGHIỆM. Đang tìm Option có ID = {ansDto.SelectedOptionId}");
                var selected = question.Options.FirstOrDefault(o => o.Id == ansDto.SelectedOptionId);

                if (selected == null)
                {
                    Console.WriteLine($"[GRADING] ⚠️ LỖI: Không tìm thấy Option với ID = {ansDto.SelectedOptionId}. Các ID có sẵn: {string.Join(", ", question.Options.Select(o => o.Id))}");
                    answer.IsCorrect = false;
                    answer.Score = 0;
                }
                else
                {
                    Console.WriteLine($"[GRADING] ✅ Tìm thấy Option. IsCorrect = {selected.IsCorrect}");
                    answer.IsCorrect = (selected.IsCorrect == true);
                    answer.Score = answer.IsCorrect == true ? (question.Score ?? 0m) : 0m;
                }

                answer.IsCorrect = (selected?.IsCorrect == true);
                decimal currentScore = answer.IsCorrect == true ? (question.Score ?? 0m) : 0m;
                Console.WriteLine($"[GRADING] Kết quả câu này: IsCorrect={answer.IsCorrect}, Score={answer.Score}");
            }
            else if (question.Type.Equals("Essay", StringComparison.OrdinalIgnoreCase))
            {
                Console.WriteLine($"[GRADING] Đây là câu TỰ LUẬN.");

                decimal essayScore = GradeEssay(ansDto.EssayText ?? "", question.KeywordsForGrading ?? "", question.Score ?? 0m);
                answer.Score = essayScore;
                answer.IsCorrect = (essayScore == (question.Score ?? 0m));

                Console.WriteLine($"[GRADING] Kết quả câu này: Score={answer.Score}");
            }
            else
            {
                Console.WriteLine($"[GRADING] ⚠️ Cảnh báo: Type '{question.Type}' không được nhận diện.");
            }
            totalScore += answer.Score ?? 0m;
            _context.Answers.Add(answer);
        }

        submission.TotalScore = totalScore;
        submission.MaxScore = maxScore;
        await _context.SaveChangesAsync();

        Console.WriteLine($"[GRADING] ✅ KẾT QUẢ CUỐI CÙNG: Tổng điểm = {totalScore} / {maxScore}");
        Console.WriteLine("========================================");

        return submission;
    }

    private decimal GradeEssay(string studentAnswer, string keywords, decimal maxScore)
    {
        if (string.IsNullOrWhiteSpace(studentAnswer) || string.IsNullOrWhiteSpace(keywords))
            return 0;

        studentAnswer = studentAnswer.ToLower();
        var list = keywords.ToLower().Split(',', StringSplitOptions.RemoveEmptyEntries).Select(k => k.Trim()).ToList();
        if (list.Count == 0) return 0;

        int matched = list.Count(k => studentAnswer.Contains(k));
        return Math.Round(matched / (decimal)list.Count * maxScore, 2);
    }
}