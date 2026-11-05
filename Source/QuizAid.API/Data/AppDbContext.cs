using Microsoft.EntityFrameworkCore;
using QuizAid.API.Models;

namespace QuizAid.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Quiz> Quizzes { get; set; }
    public DbSet<Question> Questions { get; set; }
    public DbSet<Option> Options { get; set; }
    public DbSet<Submission> Submissions { get; set; }
    public DbSet<Answer> Answers { get; set; }

    // ✅ MỚI: Thêm DbSet cho bảng mã OTP đặt lại mật khẩu
    public DbSet<PasswordResetCode> PasswordResetCodes { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // 1. USERS
        modelBuilder.Entity<User>().ToTable("USERS");
        modelBuilder.Entity<User>().Property(u => u.Passwordhash).HasColumnName("PASSWORDHASH");
        modelBuilder.Entity<User>().Property(u => u.AuthProvider).HasColumnName("AUTH_PROVIDER");
        modelBuilder.Entity<User>().Property(u => u.ProviderId).HasColumnName("PROVIDER_ID");

        // 2. QUIZZES
        modelBuilder.Entity<Quiz>().ToTable("QUIZZES");
        modelBuilder.Entity<Quiz>().Property(q => q.TimeLimitMinutes).HasColumnName("TIME_LIMIT_MINUTES");
        modelBuilder.Entity<Quiz>().Property(q => q.CreatedAt).HasColumnName("CREATED_AT"); // ✅ Đã sửa từ CREATE_AT thành CREATED_AT cho khớp DB

        // 3. QUESTIONS
        modelBuilder.Entity<Question>().ToTable("QUESTIONS");
        modelBuilder.Entity<Question>().Property(q => q.QuizId).HasColumnName("QUIZ_ID");
        modelBuilder.Entity<Question>().Property(q => q.QuestionText).HasColumnName("QUESTION_TEXT");
        modelBuilder.Entity<Question>().Property(q => q.KeywordsForGrading).HasColumnName("KEYWORDS_FOR_GRADING");

        // 4. OPTIONS
        modelBuilder.Entity<Option>().ToTable("OPTIONS");
        modelBuilder.Entity<Option>().Property(o => o.QuestionId).HasColumnName("QUESTION_ID");
        modelBuilder.Entity<Option>().Property(o => o.OptionText).HasColumnName("OPTION_TEXT");
        modelBuilder.Entity<Option>().Property(o => o.IsCorrect).HasColumnName("IS_CORRECT");

        // 5. SUBMISSIONS
        modelBuilder.Entity<Submission>().ToTable("SUBMISSIONS");
        modelBuilder.Entity<Submission>().Property(s => s.QuizId).HasColumnName("QUIZ_ID");
        modelBuilder.Entity<Submission>().Property(s => s.UserId).HasColumnName("USER_ID");
        modelBuilder.Entity<Submission>().Property(s => s.StartTime).HasColumnName("START_TIME");
        modelBuilder.Entity<Submission>().Property(s => s.EndTime).HasColumnName("END_TIME");
        modelBuilder.Entity<Submission>().Property(s => s.TotalScore).HasColumnName("TOTAL_SCORE");
        modelBuilder.Entity<Submission>().Property(s => s.MaxScore).HasColumnName("MAX_SCORE");

        // 6. ANSWERS
        modelBuilder.Entity<Answer>().ToTable("ANSWERS");
        modelBuilder.Entity<Answer>().Property(a => a.SubmissionId).HasColumnName("SUBMISSION_ID");
        modelBuilder.Entity<Answer>().Property(a => a.QuestionId).HasColumnName("QUESTION_ID");
        modelBuilder.Entity<Answer>().Property(a => a.SelectedOptionId).HasColumnName("SELECTED_OPTION_ID");
        modelBuilder.Entity<Answer>().Property(a => a.EssayText).HasColumnName("ESSAY_TEXT");
        modelBuilder.Entity<Answer>().Property(a => a.Score).HasColumnName("SCORE"); // ✅ Thêm ánh xạ Score
        modelBuilder.Entity<Answer>().Property(a => a.IsCorrect).HasColumnName("IS_CORRECT");

        // 7. PASSWORD RESET CODES (OTP)
        modelBuilder.Entity<PasswordResetCode>().ToTable("PASSWORD_RESET_CODES");
        modelBuilder.Entity<PasswordResetCode>().Property(p => p.Email).HasColumnName("EMAIL");
        modelBuilder.Entity<PasswordResetCode>().Property(p => p.Code).HasColumnName("CODE");
        modelBuilder.Entity<PasswordResetCode>().Property(p => p.ExpiresAt).HasColumnName("EXPIRES_AT");
        modelBuilder.Entity<PasswordResetCode>().Property(p => p.IsUsed).HasColumnName("IS_USED");
        modelBuilder.Entity<PasswordResetCode>().Property(p => p.CreatedAt).HasColumnName("CREATED_AT");
    }
}