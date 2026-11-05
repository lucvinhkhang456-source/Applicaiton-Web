if (!getToken()) {
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', () => {
    console.log(' history.js loaded');
    loadHistory();
});

async function loadHistory() {
    const tbody = document.getElementById('historyTableBody');
    const robotMsg = document.getElementById('robotHistoryMsg');
    const totalEl = document.getElementById('totalSubmissions');
    const avgEl = document.getElementById('avgScore');

    try {
        console.log('🔍 Đang tải lịch sử bài làm...');
        // Gọi API lấy lịch sử
        const historyRes = await authFetch('/users/my-history');

        if (!historyRes || !historyRes.ok) {
            console.error('❌ API lỗi:', historyRes?.status);
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">️ Không thể tải lịch sử. Vui lòng thử lại.</td></tr>';
            return;
        }

        const history = await historyRes.json();
        console.log('✅ Nhận được', history.length, 'bài làm');

        // Trường hợp chưa có bài làm nào
        if (history.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Bạn chưa làm đề nào. Hãy bắt đầu ngay! 🚀</td></tr>';
            if (robotMsg) robotMsg.textContent = "Có vẻ bạn là người mới? Hãy thử sức với một bài quiz nhé";
            if (totalEl) totalEl.textContent = '0';
            if (avgEl) avgEl.textContent = '0%';
            return;
        }

        // Tính toán thống kê
        const total = history.length;
        const avg = history.reduce((sum, item) => sum + (item.percentage || 0), 0) / total;

        if (totalEl) totalEl.textContent = total;
        if (avgEl) avgEl.textContent = Math.round(avg) + '%';

        if (robotMsg) {
            if (avg >= 80) robotMsg.textContent = "Xuất sắc! Bạn đang là một học viên chăm chỉ! 🌟";
            else if (avg >= 50) robotMsg.textContent = "Tốt lắm! Tiếp tục phát huy nhé! 💪";
            else robotMsg.textContent = "Đừng nản lòng, luyện tập thêm sẽ giỏi thôi! 📚";
        }

        // Render bảng
        tbody.innerHTML = history.map((item, index) => {
            const p = item.percentage || 0;
            const badgeClass = p >= 80 ? 'bg-success' : p >= 50 ? 'bg-warning text-dark' : 'bg-danger';
            const date = item.completedAt ? new Date(item.completedAt).toLocaleString('vi-VN') : '---';

            // ✅ LOGIC MỚI: Hiển thị "< 1 phút" nếu thời gian quá ngắn, "---" nếu không có dữ liệu
            const timeTakenText = (item.timeTaken !== null && item.timeTaken !== undefined)
                ? (item.timeTaken > 0 ? `${item.timeTaken} phút` : '< 1 phút')
                : '---';

            return `
        <tr>
            <td class="fw-bold">${index + 1}</td>
            <td class="fw-bold" style="color: #0d6efd;">${item.quizTitle || 'Đề thi #' + item.quizId}</td>
            <td class="fw-bold" style="color: #212529;">${item.score} / ${item.maxScore}</td>
            <td><span class="badge ${badgeClass}" style="font-size: 0.95rem; padding: 8px 15px;">${p}%</span></td>
            <td style="color: #212529; font-weight: 500;">${timeTakenText}</td>
            <td style="color: #495057; font-weight: 500;">${date}</td>
        </tr>
    `;
        }).join('');
    } catch (error) {
        console.error(' Lỗi load history:', error);
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">⚠️ Có lỗi xảy ra khi tải dữ liệu.</td></tr>';
    }
}