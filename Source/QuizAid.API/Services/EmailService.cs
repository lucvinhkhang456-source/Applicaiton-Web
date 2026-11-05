
using MailKit.Net.Smtp;
using MimeKit;
using Microsoft.Extensions.Configuration;
using System.Threading.Tasks;

namespace QuizAid.API.Services;

public interface IEmailService
{
    Task SendOtpEmailAsync(string toEmail, string otpCode);
}

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;

    public EmailService(IConfiguration config)
    {
        _config = config;
    }

    public async Task SendOtpEmailAsync(string toEmail, string otpCode)
    {
        var email = new MimeMessage();

        //Người gửi
        email.From.Add(new MailboxAddress(
            _config["EmailSetting:SenderName"],
            _config["EmailSettings:SenderEmail"]!
        ));

        //Người nhận
        email.To.Add(new MailboxAddress("", toEmail));
        email.Subject = "Mã OTP đặt lại mật khẩu - QuizAid";

        //Nội dung email 
        email.Body = new TextPart("html")
        {
            Text = $@"
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; padding: 20px; background-color: #fafafa;'>
                    <h2 style='color: #ff6b6b; text-align: center;'>🤖 QuizAid - Đặt lại mật khẩu</h2>
                    <p>Xin chào,</p>
                    <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
                    <p>Mã OTP xác thực của bạn là:</p>
                    <h1 style='text-align: center; background-color: #fff; padding: 15px; border: 2px dashed #ff6b6b; border-radius: 8px; letter-spacing: 8px; color: #333; font-size: 32px;'>{otpCode}</h1>
                    <p style='color: #d9534f;'><strong>⚠️ Lưu ý:</strong> Mã này chỉ có hiệu lực trong <strong>5 phút</strong>. Vui lòng không chia sẻ mã này với bất kỳ ai.</p>
                    <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
                    <br>
                    <p>Trân trọng,<br>Đội ngũ QuizAid</p>
                </div>"
        };

        using var client = new SmtpClient();
        try
        {
            // Kết nối đến SMTP Server
            await client.ConnectAsync(
                _config["EmailSettings:SmtpServer"]!,
                int.Parse(_config["EmailSettings:SmtpPort"]!),
                MailKit.Security.SecureSocketOptions.StartTls);

            // Xác thực
            await client.AuthenticateAsync(
                _config["EmailSettings:SenderEmail"]!,
                _config["EmailSettings:SenderPassword"]!);

            // Gửi email
            await client.SendAsync(email);
            await client.DisconnectAsync(true);

            Console.WriteLine($"[EMAIL] ✅ Đã gửi OTP thành công đến {toEmail}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[EMAIL ERROR] ❌ Không thể gửi email: {ex.Message}");

            throw new Exception("Lỗi hệ thống khi gửi email OTP. Vui lòng thử lại sau.");
        }
    }
}