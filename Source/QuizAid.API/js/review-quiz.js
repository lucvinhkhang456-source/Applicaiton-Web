
const submissionId = sessionStorage.getItem('submissionId');
const currentQuizId = sessionStorage.getItem('currentQuizId');

if (!submissionId) {
    window.location.href = 'dashboard.html';
}

async function loadReviewDetails() {
    const reviewList = document.getElementById('reviewList');

    try {
        console.log('🔍 Đang tải chi tiết bài làm cho Submission ID:', submissionId);
        const res = await authFetch(`/quizzes/submissions/${submissionId}/details`);

        if (!res || !res.ok) throw new Error("Không thể tải dữ liệu từ server");

        const data = await res.json();

        const answersArray = data.answers || data.answer;

        if (!answersArray || !Array.isArray(answersArray)) {
            reviewList.innerHTML = `
                <div class="alert alert-warning text-center py-4">
                    <i class="bi bi-exclamation-triangle-fill me-2"></i>
                    Không tìm thấy chi tiết bài làm.
                </div>`;
            return;
        }

        reviewList.innerHTML = ''; //Xóa hiệu ứng loading

        answersArray.forEach((ans, index) => {
            const statusColor = ans.isCorrect ? 'success' : 'danger';
            const statusIcon = ans.isCorrect ? 'bi-check-circle-fill' : 'bi-x-circle-fill';
            const statusText = ans.isCorrect ? 'Chính xác' : 'Chưa chính xác'
            const userAnswer = ans.userAnswerText || '<em class="text-muted">(Bạn không trả lời)</em>';

            // Chỉ hiện đáp án đúng nếu người dùng trả lời sai
            const correctAnswerHtml = !ans.isCorrect && ans.correctAnswerText
                ? `<div class="mt-3 p-3 bg-success bg-opacity-10 border border-success border-opacity-25 rounded-3">
                     <small class="text-success fw-bold d-block mb-1"><i class="bi bi-lightbulb me-1"></i>Đáp án đúng:</small>
                     <span class="text-success fw-bold fs-6">${ans.correctAnswerText}</span>
                   </div>`
                : '';

            const html = `
                <div class="card border-${statusColor} border-3 shadow-sm">
                    <div class="card-header bg-${statusColor} bg-opacity-10 d-flex justify-content-between align-items-center py-3">
                        <span class="fw-bold fs-5"><i class="bi bi-question-circle me-2"></i>Câu ${index + 1}</span>
                        <span class="badge bg-${statusColor} px-3 py-2 fs-6">
                            <i class="bi ${statusIcon} me-1"></i>${statusText} 
                            <span class="ms-2">(${ans.score}/${ans.maxQuestionScore} điểm)</span>
                        </span>
                    </div>
                    <div class="card-body p-4">
                        <p class="fw-bold fs-5 mb-4 text-dark">${ans.questionText}</p>
                        
                        <div class="mb-3">
                            <small class="text-muted text-uppercase fw-bold" style="font-size: 0.85rem; letter-spacing: 0.5px;">Câu trả lời của bạn:</small>
                            <p class="mb-0 ${ans.isCorrect ? 'text-success' : 'text-danger'} fw-bold fs-6 mt-2 p-2 rounded bg-light">
                                ${userAnswer}
                            </p>
                        </div>
                        
                        ${correctAnswerHtml}
                    </div>
                </div>
            `;
            reviewList.innerHTML += html;
        });
    } catch (error) {
        console.error('❌ Lỗi tải chi tiết bài làm:', error);
        reviewList.innerHTML = `
            <div class="alert alert-danger text-center py-4">
                <i class="bi bi-x-circle-fill me-2"></i>
                Có lỗi xảy ra khi tải chi tiết bài làm. Vui lòng thử lại.
            </div>`;
    }
}

function retryQuiz() {
    if (currentQuizId) {
        window.location.href = `take-quiz.html?id=${currentQuizId}`;
    } else {
        window.location.href = 'dashboard.html';
    }
}

document.addEventListener('DOMContentLoaded', loadReviewDetails);