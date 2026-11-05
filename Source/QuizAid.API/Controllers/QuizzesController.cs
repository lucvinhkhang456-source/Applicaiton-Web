using System;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using QuizAid.API.Data;
using QuizAid.API.DTOS;
using QuizAid.API.Models;
using QuizAid.API.Services;

namespace QuizAid.API.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class QuizzesController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IExcelImportService _excelService;
    private readonly IGradingService _gradingService;

    public QuizzesController(AppDbContext context, IExcelImportService excelService, IGradingService gradingService)
    {
        _context = context;
        _excelService = excelService;
        _gradingService = gradingService;
    }

    private int GetUserId() => int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

    // 1. Lấy danh sách quiz (cho Dashboard)
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var quizzes = await _context.Quizzes
            .Select(q => new
            {
                q.Id,
                q.Title,
                q.Description,
                q.TimeLimitMinutes,
                QuestionCount = q.Questions.Count
            })
            .ToListAsync();
        return Ok(quizzes);
    }

    // 2. Tạo khung đề
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateQuizDto dto)
    {
        var quiz = new Quiz
        {
            Title = dto.Title,
            Description = dto.Description,
            TimeLimitMinutes = dto.TimeLimitMinutes,
            CreatorId = GetUserId()
        };
        _context.Quizzes.Add(quiz);
        await _context.SaveChangesAsync();
        return Ok(new { id = quiz.Id, message = "Tạo đề thành công !" });
    }

    // 3. Import Excel
    [HttpPost("{id}/import-excel")]
    public async Task<IActionResult> ImportExcel(int id, IFormFile file)
    {
        if (file == null || file.Length == 0) return BadRequest("File trống.");

        var quiz = await _context.Quizzes.FindAsync(id);
        if (quiz == null) return NotFound(new { message = "Không tìm thấy đề thi" });

        try
        {
            int count = await _excelService.ImportQuestionsAsync(id, file);
            return Ok(new { message = $"Import {count} câu hỏi thành công!", count });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = "Lỗi: " + ex.Message });
        }
    }

    // 4. Lấy chi tiết đề để làm bài
    [HttpGet("{id}")]
    public async Task<IActionResult> GetQuizForTake(int id)
    {
        var quiz = await _context.Quizzes
            .Include(q => q.Questions)
                .ThenInclude(q => q.Options)
            .Where(q => q.Id == id)
            .Select(q => new
            {
                q.Id,
                q.Title,
                q.Description,
                q.TimeLimitMinutes,
                Questions = q.Questions.Select(qs => new
                {
                    qs.Id,
                    QuestionText = qs.QuestionText ?? "Không có nội dung", // ✅ Thêm null check
                    Type = qs.Type ?? "MultipleChoice", // ✅ Thêm default value
                    KeywordsForGrading = qs.KeywordsForGrading,
                    Options = qs.Options.Select(o => new
                    {
                        o.Id,
                        OptionText = o.OptionText ?? "Đáp án trống", // ✅ Thêm null check
                                                                     // ✅ QUAN TRỌNG: KHÔNG trả về IsCorrect khi làm bài (để tránh gian lận)
                    }).ToList()
                }).ToList()
            })
            .FirstOrDefaultAsync();

        if (quiz == null)
            return NotFound(new { message = "Không tìm thấy đề thi" });

        // ✅ DEBUG: In ra console để kiểm tra
        Console.WriteLine($"[API] Lấy đề thi ID: {id}");
        Console.WriteLine($"[API] Số câu hỏi: {quiz.Questions?.Count ?? 0}");
        if (quiz.Questions != null && quiz.Questions.Count > 0)
        {
            Console.WriteLine($"[API] Câu 1 Type: '{quiz.Questions[0].Type}'");
            Console.WriteLine($"[API] Câu 1 Text: '{quiz.Questions[0].QuestionText}'");
        }

        return Ok(quiz);
    }

    // 5. Nộp bài
    [HttpPost("submit")]
    public async Task<IActionResult> Submit([FromBody] SubmitQuizDto dto)
    {
        var submission = await _gradingService.GradeSubmissionAsync(GetUserId(), dto);

        // ✅ SỬA: Xử lý nullable cho TotalScore và MaxScore
        decimal total = submission.TotalScore ?? 0m;
        decimal max = submission.MaxScore ?? 1m;

        return Ok(new
        {
            submissionId = submission.Id,
            totalScore = total,
            maxScore = max,
            percentage = max > 0 ? Math.Round((double)(total / max * 100), 2) : 0
        });
    }

    // 6. Xóa đề thi
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteQuiz(int id)
    {
        try
        {
            var quiz = await _context.Quizzes
                .Include(q => q.Questions)
                .ThenInclude(q => q.Options)
                .FirstOrDefaultAsync(q => q.Id == id);

            if (quiz == null)
                return NotFound(new { message = "Không tìm thấy đề thi" });

            _context.Questions.RemoveRange(quiz.Questions);
            _context.Quizzes.Remove(quiz);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Đã xóa đề thi thành công" });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Lỗi xóa đề thi: {ex.Message}");
            return StatusCode(500, new { message = "Lỗi server", error = ex.Message });
        }
    }

    // 7. Lấy chi tiết bài làm để xem lại
    [HttpGet("submissions/{id}/details")]
    public async Task<IActionResult> GetSubmissionDetails(int id)
    {
        Console.WriteLine($"[DEBUG API] Đang lấy chi tiết cho Submission ID: {id}");

        var submission = await _context.Submissions
            .Include(s => s.Answers)
                .ThenInclude(a => a.Question)
                    .ThenInclude(q => q.Options)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (submission == null)
        {
            Console.WriteLine($"[DEBUG API] Không tìm thấy Submission ID: {id}");
            return NotFound(new { message = "Không tìm thấy bài nộp" });
        }

        Console.WriteLine($"[DEBUG API] Tìm thấy submission. Số lượng answers: {submission.Answers?.Count ?? 0}");

        var details = new
        {
            submission.Id,
            submission.TotalScore,
            submission.MaxScore,
            // ✅ SỬA: Đổi tên thành "answers" (chữ thường) để khớp với frontend JS
            answers = submission.Answers?.Select(a => new
            {
                a.Id,
                QuestionText = a.Question?.QuestionText ?? "Không có nội dung",
                QuestionType = a.Question?.Type ?? "Unknown",

                // ✅ SỬA LỖI BOOL?: Thêm "== true" để ép kiểu bool? sang bool
                UserAnswerText = a.Question?.Type == "MultipleChoice"
                    ? a.Question.Options.FirstOrDefault(o => o.IsCorrect == true)?.OptionText
                    : a.EssayText,

                CorrectAnswerText = a.Question?.Type == "MultipleChoice"
                    ? a.Question.Options.FirstOrDefault(o => o.IsCorrect == true)?.OptionText
                    : a.Question?.KeywordsForGrading,

                // ✅ SỬA LỖI BOOL?: Ép kiểu an toàn
                IsCorrect = a.IsCorrect == true,

                // ✅ SỬA LỖI DECIMAL?: Thêm ?? 0m để xử lý null
                Score = a.Score ?? 0m,
                MaxQuestionScore = a.Question?.Score ?? 0m
            }).ToList()
        };

        Console.WriteLine("[DEBUG API] Đã tạo xong object details, chuẩn bị trả về OK");
        return Ok(details);
    }

    // 8. Lấy bảng xếp hạng
    [HttpGet("{id}/leaderboard")]
    public async Task<IActionResult> GetLeaderboard(int id)
    {
        var submissions = await _context.Submissions
            .Include(s => s.User)
            .Where(s => s.QuizId == id && s.Status == "Graded")
            .OrderByDescending(s => s.TotalScore)
            .ThenByDescending(s => s.EndTime)
            .Select(s => new
            {
                username = s.User != null ? s.User.Username : "Người dùng đã xóa",
                Score = s.TotalScore,
                maxScore = s.MaxScore,

                // ✅ SỬA LỖI DECIMAL?: Xử lý null cho phép chia
                percentage = (s.MaxScore ?? 0m) > 0
                    ? Math.Round((double)((s.TotalScore ?? 0m) / (s.MaxScore ?? 1m) * 100), 2)
                    : 0,

                completedAt = s.EndTime
            }).Take(10)
            .ToListAsync();

        return Ok(submissions);
    }

    // 9. Cập nhật thông tin đề thi
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateQuiz(int id, [FromBody] UpdateQuizDto dto)
    {
        var quiz = await _context.Quizzes.FindAsync(id);
        if (quiz == null)
        {
            return NotFound(new { message = "Không tìm thấy đề thi" });
        }

        if (quiz.CreatorId != GetUserId())
        {
            return Forbid();
        }

        quiz.Title = dto.Title ?? quiz.Title;
        quiz.Description = dto.Description ?? quiz.Description;
        quiz.TimeLimitMinutes = dto.TimeLimitMinutes > 0 ? dto.TimeLimitMinutes : quiz.TimeLimitMinutes;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Cập nhật đề thi thành công!", quiz });
    }

    // 10. Xóa một câu hỏi cụ thể
    [HttpDelete("{quizId}/questions/{questionId}")]
    public async Task<IActionResult> DeleteQuestion(int quizId, int questionId)
    {
        var question = await _context.Questions
            .Include(q => q.Options)
            .FirstOrDefaultAsync(q => q.Id == questionId && q.QuizId == quizId);

        if (question == null)
        {
            return NotFound(new { message = "Không tìm thấy câu hỏi" });
        }

        _context.Options.RemoveRange(question.Options);
        _context.Questions.Remove(question);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Đã xóa câu hỏi thành công!" });
    }

    // 11. Lấy chi tiết đề để chỉnh sửa
    [HttpGet("{id}/edit-details")]
    public async Task<IActionResult> GetQuizEditDetails(int id)
    {
        var quiz = await _context.Quizzes
            .Include(q => q.Questions)
            .ThenInclude(q => q.Options)
            .Where(q => q.Id == id)
            .Select(q => new
            {
                q.Id,
                q.Title,
                q.Description,
                q.TimeLimitMinutes,
                Questions = q.Questions.Select(qs => new
                {
                    qs.Id,
                    qs.QuestionText,
                    qs.Type,
                    Score = qs.Score ?? 0m, // ✅ SỬA: Xử lý nullable
                    Options = qs.Options.Select(o => new
                    {
                        o.Id,
                        o.OptionText,
                        IsCorrect = o.IsCorrect == true // ✅ SỬA: Ép kiểu bool? sang bool
                    }).ToList()
                }).ToList()
            }).FirstOrDefaultAsync();

        if (quiz == null)
        {
            return NotFound(new { message = "Không tìm thấy đề thi" });
        }

        return Ok(quiz);
    }
}