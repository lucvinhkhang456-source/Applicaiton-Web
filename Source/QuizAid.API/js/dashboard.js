if (!getToken()) {
    window.location.href = 'login.html';
}

let allQuizzes = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', async () => {
    // Hiển thị username
    const username = localStorage.getItem('username') || 'User';
    const welcomeUsernameEl = document.getElementById('welcomeUsername');

    if (welcomeUsernameEl) {
        welcomeUsernameEl.textContent = username;
    }

    // Load stat và quizzes song song
    await Promise.all([
        loadDashboardStats(),
        loadQuizzes()
    ]);

    setupSearch();
    setupFilters();
});

async function loadDashboardStats() {
    try {
        const res = await authFetch('/users/dashboard-stats'); // Đảm bảo route này đúng với backend của bạn
        if (!res || !res.ok) return;

        const stats = await res.json();

        // Animate numbers
        animateNumber('statCompleted', stats.completedQuizzes);
        animateNumber('statAvgScore', stats.averageScore, '%');
        animateNumber('statTotal', stats.totalQuizzes);

        updateWelcomeMessage(stats);
    } catch (error) {
        console.error('Lỗi load stats', error);
    }
}

// Animation số đếm
function animateNumber(elementId, target, suffix = '') {
    const element = document.getElementById(elementId);
    if (!element) return;

    const duration = 1500;
    const steps = 30;
    const stepValue = target / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
        step++;
        current = Math.min(target, stepValue * step);
        element.textContent = Math.round(current) + suffix;

        if (step >= steps) {
            clearInterval(timer);
            element.textContent = target + suffix;
        }
    }, duration / steps);
}

// Cập nhật lời chào theo thống kê
function updateWelcomeMessage(stats) {
    const messageEl = document.getElementById('welcomeMessage');
    if (!messageEl) return;

    const hour = new Date().getHours();
    let greeting = '';
    if (hour < 12) greeting = 'Buổi sáng tốt lành';
    else if (hour < 18) greeting = 'Buổi chiều vui vẻ';
    else greeting = 'Buổi tối an lành';

    // ✅ ĐÃ SỬA: Dùng averageScore thay vì completedQuizzes để so sánh %
    if (stats.completedQuizzes === 0) {
        messageEl.textContent = `${greeting}! Bạn chưa làm đề nào. Hãy bắt đầu ngay!`; // ✅ ĐÃ SỬA: Thêm dấu $
    } else if (stats.averageScore >= 80) {
        messageEl.textContent = `${greeting}! Xuất sắc! Bạn đang là ngôi sao của QuizAid! ⭐`;
    } else if (stats.averageScore >= 50) {
        messageEl.textContent = `${greeting}! Tiếp tục cố gắng, bạn đang tiến bộ rất tốt!`;
    } else {
        messageEl.textContent = `${greeting}! Đừng nản lòng, luyện tập thêm nhé! 📚`;
    }
}

// Load danh sách quiz
async function loadQuizzes() {
    const res = await authFetch('/quizzes');
    if (!res || !res.ok) return;
    allQuizzes = await res.json();
    renderQuizzes(allQuizzes);
}

// Render quizzes với card mới
function renderQuizzes(quizzes) {
    const container = document.getElementById('quizList');
    const emptyState = document.getElementById('emptyState');

    if (!quizzes || quizzes.length === 0) {
        if (container) container.innerHTML = '';
        if (emptyState) emptyState.style.display = 'block';
        return;
    }

    if (emptyState) emptyState.style.display = 'none';

    const icons = ['🎯', '💡', '💻', '📝', '🧠', '🔬', '🌍', '🚀'];

    container.innerHTML = quizzes.map((q, index) => {
        const icon = icons[index % icons.length];
        const progress = Math.min(100, (q.questionCount / 10) * 100);

        // ✅ ĐÃ SỬA: Dùng q.id thay vì quiz.id
        const editBtn = `
            <button onclick="editQuiz(${q.id})" class="btn btn-sm btn-outline-warning me-2" title="Sửa đề thi">
                <i class="bi bi-pencil"></i>
            </button>
        `;

        return `
            <div class="quiz-card-new" style="animation-delay: ${index * 0.1}s">
                <div class="quiz-card-header">
                    <div class="quiz-icon">${icon}</div>
                    <h5 class="quiz-card-title">${q.title}</h5>
                </div>
                <div class="quiz-card-body">
                    <p class="quiz-card-desc">${q.description || 'Không có mô tả'}</p>
                    
                    <div class="quiz-meta">
                        <div class="quiz-meta-item">
                            <i class="bi bi-clock-fill"></i>
                            <span>${q.timeLimitMinutes} phút</span>
                        </div>
                        <div class="quiz-meta-item">
                            <i class="bi bi-list-check-fill"></i>
                            <span>${q.questionCount} câu</span>
                        </div>
                    </div>

                    <div class="quiz-progress">
                        <div class="progress-label">
                            <span>Độ hoàn thiện</span>
                            <span>${Math.round(progress)}%</span>
                        </div>
                        <div class="progress-bar-custom">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                    </div>
                </div>
                <div class="quiz-card-footer">
                    <a href="take-quiz.html?id=${q.id}" class="btn-start-quiz">
                        <i class="bi bi-play-circle me-2"></i>Bắt Đầu
                    </a>
                    <div class="d-flex">
                        ${editBtn} <!-- ✅ ĐÃ SỬA: Chèn nút Sửa vào đây -->
                        <button onclick="deleteQuiz(${q.id}, '${q.title}')" class="btn btn-sm btn-outline-danger" title="Xóa đề thi">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Hàm xóa đề thi
async function deleteQuiz(quizId, quizTitle) {
    showRobotConfirm(
        `Bạn có chắc chắn muốn xóa đề thi "<strong>${quizTitle}</strong>"?`,
        async () => {
            try {
                const res = await authFetch(`/quizzes/${quizId}`, {
                    method: 'DELETE'
                });

                if (res && res.ok) {
                    showRobotAlert(`✅ Đã xóa đề thi "${quizTitle}" thành công!`);
                    await loadQuizzes();
                } else {
                    const error = await res.json().catch(() => ({}));
                    showRobotAlert(`❌ Lỗi: ${error.message || 'Không thể xóa đề thi'}`);
                }
            } catch (error) {
                console.error('Lỗi xóa đề thi:', error);
                showRobotAlert('❌ Có lỗi xảy ra khi xóa đề thi!');
            }
        }
    );
}

// Setup tìm kiếm 
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;

    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            const query = e.target.value.toLowerCase().trim();
            filterAndRender(query, currentFilter);
        }, 300);
    });
}

// Setup filter buttons
function setupFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;

            const searchInput = document.getElementById('searchInput');
            const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
            filterAndRender(query, currentFilter);
        });
    });
}

// Filter và render
function filterAndRender(query, filter) {
    let filtered = allQuizzes;

    // Filter theo search
    if (query) {
        filtered = filtered.filter(q =>
            q.title.toLowerCase().includes(query) ||
            (q.description && q.description.toLowerCase().includes(query)) // ✅ ĐÃ SỬA: includes thay vì inclues
        );
    }

    // Filter theo danh mục
    if (filter === 'recent') {
        // Giả sử allQuizzes đã được sắp xếp theo ngày tạo, lấy 5 cái mới nhất
        filtered = filtered.slice(0, 5);
    } else if (filter === 'popular') {
        filtered = [...filtered].sort((a, b) => b.questionCount - a.questionCount);
    }

    renderQuizzes(filtered);
}

function editQuiz(quizId) {
    window.location.href = `edit-quiz.html?id=${quizId}`;
}