// ===== KHAI BÁO BIẾN TOÀN CỤC =====
window.quizId = null;
window.quizData = null;
window.currentQuestionIndex = 0;
window.userAnswers = {};
window.flaggedQuestions = new Set();
window.timeRemaining = 0;
window.timerInterval = null;

// Kiểm tra đăng nhập
if (!getToken()) {
    window.location.href = 'login.html';
}

// ===== KHỞI ĐỘNG TRANG =====
document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    window.quizId = urlParams.get('id');

    if (!window.quizId) {
        showRobotAlert('❌ Không tìm thấy mã đề thi trên URL!');
        setTimeout(() => window.location.href = 'dashboard.html', 2000);
        return;
    }

    const usernameEl = document.getElementById('usernameDisplay');
    if (usernameEl) usernameEl.textContent = localStorage.getItem('username') || 'User';

    await loadQuizData();
});

// ===== 1. HÀM TẢI DỮ LIỆU TỪ API =====
async function loadQuizData() {
    try {
        console.log('🔍 Đang gọi API lấy đề thi ID:', window.quizId);
        const res = await authFetch(`/quizzes/${window.quizId}`);

        if (!res || !res.ok) {
            throw new Error(`API trả về lỗi ${res ? res.status : 'Network Error'}`);
        }

        const rawData = await res.json();

        // ✅ CHUẨN HÓA DỮ LIỆU VỀ CAMELCASE (Đảm bảo JS đọc đúng 100%)
        window.quizData = {
            id: rawData.id || rawData.Id,
            title: rawData.title || rawData.Title,
            description: rawData.description || rawData.Description,
            timeLimitMinutes: rawData.timeLimitMinutes || rawData.TimeLimitMinutes,
            questions: (rawData.questions || rawData.Questions || []).map(q => ({
                id: q.id || q.Id,
                questionText: q.questionText || q.QuestionText,
                type: q.type || q.Type,
                keywordsForGrading: q.keywordsForGrading || q.KeywordsForGrading,
                options: (q.options || q.Options || []).map(o => ({
                    id: o.id || o.Id,
                    optionText: o.optionText || o.OptionText,
                    isCorrect: o.isCorrect || o.IsCorrect
                }))
            }))
        };

        console.log('✅ Dữ liệu đề thi đã được chuẩn hóa:', window.quizData);

        if (!window.quizData.questions || window.quizData.questions.length === 0) {
            showRobotAlert('⚠️ Đề thi này chưa có câu hỏi!<br>Vui lòng quay lại và Import file Excel.');
            return;
        }

        // Cập nhật tiêu đề
        const titleEl = document.getElementById('quizTitleBadge');
        if (titleEl) titleEl.textContent = window.quizData.title;

        // Khởi động đồng hồ
        window.timeRemaining = window.quizData.timeLimitMinutes * 60;
        updateTimerDisplay();
        startTimer();

        // Vẽ lưới câu hỏi bên phải
        renderQuestionGrid();

        // Hiển thị câu hỏi đầu tiên
        try {
            showQuestion(0);
            updateRobotMessage(`Chào bạn! Hãy làm bài thật tốt nhé! Bạn có ${window.quizData.timeLimitMinutes} phút. 🚀`);
        } catch (renderError) {
            console.error('❌ LỖI HIỂN THỊ GIAO DIỆN (UI):', renderError);
            showRobotAlert('❌ Lỗi hiển thị câu hỏi!<br>Mở Console (F12) để xem chi tiết.');
        }

    } catch (error) {
        console.error('❌ LỖI TẢI DỮ LIỆU (API/NETWORK):', error);
        showRobotAlert('❌ Không thể kết nối tải đề thi!<br><small>' + error.message + '</small>');
        setTimeout(() => window.location.href = 'dashboard.html', 3000);
    }
}

// ===== 2. HÀM HIỂN THỊ CÂU HỎI =====
function showQuestion(index) {
    if (!window.quizData || !window.quizData.questions || index < 0 || index >= window.quizData.questions.length) {
        throw new Error('Dữ liệu câu hỏi không hợp lệ hoặc vượt quá số lượng.');
    }

    window.currentQuestionIndex = index;
    const question = window.quizData.questions[index];

    console.log(`[SHOW Q${index + 1}]`, {
        id: question.id,
        text: question.questionText,
        type: question.type,
        optionsCount: question.options?.length || 0
    });

    // Chuẩn hóa loại câu hỏi
    const isMultipleChoice = question.type?.toUpperCase() === 'MULTIPLECHOICE';

    // Cập nhật text
    safeSetText('questionNumber', `Câu ${index + 1}`);
    safeSetText('questionType', isMultipleChoice ? 'Trắc nghiệm' : 'Tự luận');
    safeSetText('questionText', question.questionText || 'Không có nội dung');

    const optionsArea = document.getElementById('optionsArea');
    const essayArea = document.getElementById('essayArea');

    if (isMultipleChoice) {
        if (optionsArea) optionsArea.style.display = 'flex';
        if (essayArea) essayArea.style.display = 'none';

        if (question.options && question.options.length > 0) {
            renderOptions(question);
        } else {
            if (optionsArea) optionsArea.innerHTML = '<p class="text-danger p-3">⚠️ Câu hỏi này chưa có đáp án A/B/C/D!</p>';
        }
    } else {
        if (optionsArea) optionsArea.style.display = 'none';
        if (essayArea) essayArea.style.display = 'block';
        renderEssayArea(question);
    }

    updateNavigationButtons();
    updateProgress();
    updateQuestionGrid();
    updateFlagButtonState();

    // Hiệu ứng fade-in
    const questionContainer = document.getElementById('questionContainer');
    if (questionContainer) {
        questionContainer.classList.remove('fade-in-up');
        void questionContainer.offsetWidth; // Trigger reflow
        questionContainer.classList.add('fade-in-up');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateFlagButtonState() {
    const currentQ = window.quizData.questions[window.currentQuestionIndex];
    const flagBtn = document.getElementById('flagBtn');
    if (!flagBtn || !currentQ) return;

    if (window.flaggedQuestions.has(currentQ.id)) {
        flagBtn.classList.add('active');
        flagBtn.innerHTML = '<i class="bi bi-flag-fill me-1"></i> <span class="d-none d-sm-inline">Bỏ đánh dấu</span>';
    } else {
        flagBtn.classList.remove('active');
        flagBtn.innerHTML = '<i class="bi bi-flag me-1"></i> <span class="d-none d-sm-inline">Đánh dấu</span>';
    }
}

// ===== 3. CÁC HÀM HỖ TRỢ RENDER =====
function renderOptions(question) {
    const optionsArea = document.getElementById('optionsArea');
    if (!optionsArea) return;

    const letters = ['A', 'B', 'C', 'D'];

    optionsArea.innerHTML = question.options.map((option, idx) => {
        const isSelected = window.userAnswers[question.id] === option.id;
        return `
            <div class="option-item ${isSelected ? 'selected' : ''}" 
                 onclick="selectOption(${question.id}, ${option.id})">
                <div class="option-letter">${letters[idx] || '?'}</div>
                <div class="option-text">${option.optionText || 'Đáp án trống'}</div>
            </div>
        `;
    }).join('');
}

function renderEssayArea(question) {
    const textarea = document.getElementById('essayAnswer');
    const keywordsHint = document.getElementById('keywordsHint');

    if (textarea) {
        textarea.value = window.userAnswers[question.id] || '';
        textarea.oninput = (e) => {
            window.userAnswers[question.id] = e.target.value;
            updateQuestionGrid();
        };
    }
    if (keywordsHint) keywordsHint.textContent = question.keywordsForGrading || 'Không có gợi ý từ khóa';
}

function safeSetText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

// ===== 4. ĐIỀU HƯỚNG & TIẾN ĐỘ =====
function selectOption(questionId, optionId) {
    console.log(`✅ Chọn đáp án: Question ${questionId}, Option ${optionId}`);
    window.userAnswers[questionId] = optionId;

    showQuestion(window.currentQuestionIndex);
    updateQuestionGrid();
}

function previousQuestion() {
    if (window.currentQuestionIndex > 0) showQuestion(window.currentQuestionIndex - 1);
}

function nextQuestion() {
    if (window.currentQuestionIndex < window.quizData.questions.length - 1) {
        showQuestion(window.currentQuestionIndex + 1);
    }
}

function updateNavigationButtons() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    if (prevBtn) prevBtn.disabled = window.currentQuestionIndex === 0;

    const isLast = window.currentQuestionIndex === window.quizData.questions.length - 1;

    if (nextBtn) {
        nextBtn.classList.toggle('d-none', isLast);
    }
    if (submitBtn) {
        submitBtn.classList.toggle('d-none', !isLast);
    }
}

function renderQuestionGrid() {
    const grid = document.getElementById('questionGrid');
    if (!grid) return;

    grid.innerHTML = window.quizData.questions.map((_, idx) => `
        <div class="question-number-item pending" id="qnum-${idx}" onclick="showQuestion(${idx})">
            ${idx + 1}
        </div>
    `).join('');
}

function updateQuestionGrid() {
    if (!window.quizData || !window.quizData.questions) return;

    window.quizData.questions.forEach((q, idx) => {
        const el = document.getElementById(`qnum-${idx}`);
        if (!el) return;

        el.classList.remove('current', 'answered', 'pending', 'flagged');

        const hasAnswer = window.userAnswers[q.id] !== undefined && window.userAnswers[q.id] !== null && window.userAnswers[q.id] !== '';
        const isFlagged = window.flaggedQuestions.has(q.id);

        if (idx === window.currentQuestionIndex) {
            el.classList.add('current');
        } else if (isFlagged) {
            el.classList.add('flagged');
        } else if (hasAnswer) {
            el.classList.add('answered');
        } else {
            el.classList.add('pending');
        }
    });
}

function updateProgress() {
    const total = window.quizData.questions.length;
    const answered = Object.keys(window.userAnswers).filter(key => window.userAnswers[key] !== '').length;
    const percent = total > 0 ? (answered / total) * 100 : 0;

    const bar = document.getElementById('progressBar');
    const text = document.getElementById('progressText');
    if (bar) bar.style.width = `${percent}%`;
    if (text) text.textContent = `${answered}/${total}`;
}

// ===== 5. ĐỒNG HỒ & NỘP BÀI =====
function startTimer() {
    window.timerInterval = setInterval(() => {
        window.timeRemaining--;
        updateTimerDisplay();

        const timerEl = document.getElementById('timerDisplay');
        if (window.timeRemaining <= 60) {
            if (timerEl) timerEl.classList.add('danger');
        } else if (window.timeRemaining <= 300) {
            if (timerEl) timerEl.classList.add('warning');
        }

        if (window.timeRemaining <= 0) {
            clearInterval(window.timerInterval);
            showRobotAlert('⏰ Hết giờ! Hệ thống sẽ tự động nộp bài.');
            setTimeout(submitQuiz, 2000);
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(window.timeRemaining / 60);
    const seconds = window.timeRemaining % 60;
    const timeEl = document.getElementById('timeRemaining');
    if (timeEl) {
        timeEl.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}

function updateRobotMessage(msg) {
    const el = document.getElementById('robotMessage');
    if (el) el.textContent = msg;
}

async function confirmSubmit() {
    const answered = Object.keys(window.userAnswers).filter(key => window.userAnswers[key] !== '').length;
    const total = window.quizData.questions.length;
    const unanswered = total - answered;

    let message = `Bạn đã trả lời ${answered}/${total} câu hỏi.`;
    if (unanswered > 0) message += `<br><strong class="text-warning">⚠️ Còn ${unanswered} câu chưa trả lời!</strong>`;
    message += '<br><br>Bạn có chắc chắn muốn nộp bài?';

    showRobotConfirm(message, submitQuiz);
}

async function submitQuiz() {
    const submitBtn = document.getElementById('submitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang nộp...';
    }

    try {
        const answers = window.quizData.questions.map(q => ({
            questionId: q.id,
            selectedOptionId: q.type?.toUpperCase() === 'MULTIPLECHOICE' ? window.userAnswers[q.id] : null,
            essayText: q.type?.toUpperCase() === 'ESSAY' ? (window.userAnswers[q.id] || '') : null
        }));

        const res = await authFetch('/quizzes/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quizId: parseInt(window.quizId), answers })
        });

        if (!res || !res.ok) throw new Error('Lỗi khi gửi bài lên server');

        const result = await res.json();
        clearInterval(window.timerInterval);

        sessionStorage.setItem('quizResult', JSON.stringify(result));
        sessionStorage.setItem('currentQuizId', window.quizId);
        sessionStorage.setItem('submissionId', result.submissionId);

        showRobotAlert(`✅ Nộp bài thành công!<br>Điểm của bạn: <strong>${result.totalScore}/${result.maxScore} (${result.percentage}%)</strong>`);
        setTimeout(() => window.location.href = 'result.html', 2500);

    } catch (error) {
        console.error('Lỗi nộp bài:', error);
        showRobotAlert('❌ Có lỗi khi nộp bài. Vui lòng thử lại!');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Nộp bài';
        }
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebarContainer');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar && overlay) {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    }
}

function toggleFlag() {
    if (!window.quizData || !window.quizData.questions) return;

    const currentQ = window.quizData.questions[window.currentQuestionIndex];
    const qId = currentQ.id;
    const flagBtn = document.getElementById('flagBtn');

    if (window.flaggedQuestions.has(qId)) {
        window.flaggedQuestions.delete(qId);
        flagBtn.classList.remove('active');
        flagBtn.innerHTML = '<i class="bi bi-flag me-1"></i> <span class="d-none d-sm-inline">Đánh dấu</span>';
    } else {
        window.flaggedQuestions.add(qId);
        flagBtn.classList.add('active');
        flagBtn.innerHTML = '<i class="bi bi-flag-fill me-1"></i> <span class="d-none d-sm-inline">Bỏ đánh dấu</span>';
    }

    updateQuestionGrid();
}