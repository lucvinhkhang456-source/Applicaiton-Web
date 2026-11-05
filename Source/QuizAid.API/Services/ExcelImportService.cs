using OfficeOpenXml;
using QuizAid.API.Data;
using QuizAid.API.Models;

namespace QuizAid.API.Services;

public interface IExcelImportService
{
    Task<int> ImportQuestionsAsync(int quizId, IFormFile file);
}

public class ExcelImportService : IExcelImportService
{
    private readonly AppDbContext _context;

    public ExcelImportService(AppDbContext context)
    {
        _context = context;
        ExcelPackage.LicenseContext = LicenseContext.NonCommercial;
    }

    public async Task<int> ImportQuestionsAsync(int quizId, IFormFile file)
    {
        int count = 0;
        using var stream = new MemoryStream();
        await file.CopyToAsync(stream);

        using var package = new ExcelPackage(stream);
        var ws = package.Workbook.Worksheets.FirstOrDefault();

        if (ws == null) throw new Exception("File Excel không hợp lệ hoặc trống.");

        // 1. TÌM DÒNG HEADER CHÍNH XÁC
        int startRow = 2;
        for (int row = 1; row <= 20; row++)
        {
            var col1 = ws.Cells[row, 1].Text?.Trim().ToLower();
            var col2 = ws.Cells[row, 2].Text?.Trim().ToLower();

            // Tìm dòng có "stt" và "nội dung câu hỏi"
            if (col1 == "stt" && col2.Contains("nội dung"))
            {
                startRow = row + 1;
                Console.WriteLine($"[DEBUG] ✅ Tìm thấy header ở dòng {row}. Dữ liệu bắt đầu từ dòng {startRow}");
                break;
            }
        }

        int rowCount = ws.Dimension?.Rows ?? 0;
        var questionsToAdd = new List<Question>();

        // 2. ĐỌC DỮ LIỆU TỪNG DÒNG
        for (int row = startRow; row <= rowCount; row++)
        {
            var stt = ws.Cells[row, 1].Text?.Trim();
            var questionText = ws.Cells[row, 2].Text?.Trim(); // Cột B

            if (string.IsNullOrEmpty(questionText)) continue;

            var optA = ws.Cells[row, 3].Text?.Trim(); // Cột C
            var optB = ws.Cells[row, 4].Text?.Trim(); // Cột D
            var optC = ws.Cells[row, 5].Text?.Trim(); // Cột E
            var optD = ws.Cells[row, 6].Text?.Trim(); // Cột F

            var correctRaw = ws.Cells[row, 7].Text;   // Cột G
            var correctAns = correctRaw?.Trim().ToUpper(); // Chuyển thành "A", "B", "C", hoặc "D"

            var typeRaw = ws.Cells[row, 8].Text?.Trim().ToLower(); // Cột H
            string type = (typeRaw == "tự luận" || typeRaw == "tuluan" || typeRaw == "essay") ? "Essay" : "MultipleChoice";

            // 🔥 IN RA MÀN HÌNH ĐỂ KIỂM TRA CHÍNH XÁC
            Console.WriteLine($"[DEBUG ROW {row}] STT='{stt}' | Q='{questionText.Substring(0, Math.Min(15, questionText.Length))}...' | Đáp án đúng đọc được: '{correctAns}'");

            var question = new Question
            {
                QuizId = quizId,
                Type = type,
                QuestionText = questionText,
                Score = 1.0m,
                KeywordsForGrading = type == "Essay" ? (ws.Cells[row, 9].Text?.Trim() ?? "") : null,
                Options = new List<Option>()
            };

            if (type == "MultipleChoice")
            {
                // So sánh chính xác từng ký tự
                bool isA = (correctAns == "A");
                bool isB = (correctAns == "B");
                bool isC = (correctAns == "C");
                bool isD = (correctAns == "D");

                question.Options.Add(new Option { OptionText = optA ?? "", IsCorrect = isA });
                question.Options.Add(new Option { OptionText = optB ?? "", IsCorrect = isB });
                question.Options.Add(new Option { OptionText = optC ?? "", IsCorrect = isC });
                question.Options.Add(new Option { OptionText = optD ?? "", IsCorrect = isD });
            }

            questionsToAdd.Add(question);
            count++;
        }

        // 3. LƯU VÀO DATABASE
        if (count > 0)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                await _context.Questions.AddRangeAsync(questionsToAdd);
                var saveResult = await _context.SaveChangesAsync();
                await transaction.CommitAsync();
                Console.WriteLine($"[SUCCESS] ✅ Đã lưu thành công {saveResult} câu hỏi vào database!");
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                Console.WriteLine($"[ERROR] ❌ Lỗi save: {ex.Message}");
                Console.WriteLine($"[ERROR] Inner: {ex.InnerException?.Message}");
                throw new Exception($"Lỗi lưu database: {ex.InnerException?.Message ?? ex.Message}");
            }
        }

        return count;
    }
}