using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Pomelo.EntityFrameworkCore.MySql.Scaffolding.Internal;

namespace QuizAid.API.Models;

public partial class QuizaidbContext : DbContext
{
    public QuizaidbContext()
    {
    }

    public QuizaidbContext(DbContextOptions<QuizaidbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Answer> Answers { get; set; }

    public virtual DbSet<Option> Options { get; set; }

    public virtual DbSet<PasswordResetCode> PasswordResetCodes { get; set; }

    public virtual DbSet<Question> Questions { get; set; }

    public virtual DbSet<Quiz> Quizzes { get; set; }

    public virtual DbSet<Submission> Submissions { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        => optionsBuilder.UseMySql("server=localhost;database=QUIZAIDB;user=root;password=123456;port=3306", Microsoft.EntityFrameworkCore.ServerVersion.Parse("8.0.45-mysql"));

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder
            .UseCollation("utf8mb4_0900_ai_ci")
            .HasCharSet("utf8mb4");

        modelBuilder.Entity<Answer>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.IsCorrect).HasDefaultValueSql("'0'");
            entity.Property(e => e.Score).HasDefaultValueSql("'0.00'");

            entity.HasOne(d => d.Question).WithMany(p => p.Answers).HasConstraintName("answers_ibfk_2");

            entity.HasOne(d => d.SelectedOption).WithMany(p => p.Answers)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("answers_ibfk_3");

            entity.HasOne(d => d.Submission).WithMany(p => p.Answers).HasConstraintName("answers_ibfk_1");
        });

        modelBuilder.Entity<Option>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.IsCorrect).HasDefaultValueSql("'0'");

            entity.HasOne(d => d.Question).WithMany(p => p.Options).HasConstraintName("options_ibfk_1");
        });

        modelBuilder.Entity<PasswordResetCode>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.IsUsed).HasDefaultValueSql("'0'");
        });

        modelBuilder.Entity<Question>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.Score).HasDefaultValueSql("'1.00'");

            entity.HasOne(d => d.Quiz).WithMany(p => p.Questions).HasConstraintName("questions_ibfk_1");
        });

        modelBuilder.Entity<Quiz>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.TimeLimitMinutes).HasDefaultValueSql("'60'");

            entity.HasOne(d => d.Creator).WithMany(p => p.Quizzes)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("quizzes_ibfk_1");
        });

        modelBuilder.Entity<Submission>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.MaxScore).HasDefaultValueSql("'0.00'");
            entity.Property(e => e.StartTime).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Status).HasDefaultValueSql("'InProgress'");
            entity.Property(e => e.TotalScore).HasDefaultValueSql("'0.00'");

            entity.HasOne(d => d.Quiz).WithMany(p => p.Submissions).HasConstraintName("submissions_ibfk_1");

            entity.HasOne(d => d.User).WithMany(p => p.Submissions).HasConstraintName("submissions_ibfk_2");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("PRIMARY");

            entity.Property(e => e.AuthProvider).HasDefaultValueSql("'Local'");
            entity.Property(e => e.CreatedAt).HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.Property(e => e.Role).HasDefaultValueSql("'USER'");
            entity.Property(e => e.UpdatedAt)
                .ValueGeneratedOnAddOrUpdate()
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
