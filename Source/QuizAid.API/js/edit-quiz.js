// js/edit-quiz.js

// ===== KHAI BÁO BIẾN TOÀN CỤC =====
window.quizId = null;
window.quizData = null;

// ===== KHỞI ĐỘNG =====
if (!getToken()) {
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    window.quizId = urlParams.get('id');

    if (!window.quizId) {
        showRobotAlert('❌ Không tìm thấy mã đề thi!');
        setTimeout(() => window.location.href = 'dashboard.html', 2000);
        return;
    }

    await loadQuizEditDetails();
});

// ===== 1. TẢI DỮ LIỆU ĐỀ THI =====
async function loadQuizEditDetails() {
    try {
        console.log('🔍 Đang tải chi tiết đề thi ID:', window.quizId);
        const res = await authFetch(`/quizzes/${window.quizId}/edit-details`);

        if (!res || !res.ok) {
            throw new Error(`API lỗi: ${res?.status || 'Network Error'}`);
        }

        window.quizData = await res.json();
        console.log('✅ Dữ liệu đề thi:', window.quizData);

        // Điền thông tin vào form
        document.getElementById('editTitle').value = window.quizData.title || '';
        document.getElementById('editTime').value = window.quizData.timeLimitMinutes || 45;
        document.getElementById('editDescription').value = window.quizData.description || '';

        // Render danh sách câu hỏi
        renderQuestionsList();

        // Ẩn loading, hiện content
        document.getElementById('loadingSection').style.display = 'none';
        document.getElementById('mainContent').style.display = 'block';

    } catch (error) {
        console.error('❌ Lỗi tải dữ liệu:', error);
        showRobotAlert('❌ Không thể tải dữ liệu đề thi!<br>' + error.message);
        setTimeout(() => window.location.href = 'dashboard.html', 3000);
    }
}

// ===== 2. RENDER DANH SÁCH CÂU HỎI =====
function renderQuestionsList() {
    const container = document.getElementById('questionsList');
    const questions = window.quizData.questions || [];
    
    document.getElementById('questionCount').textContent = questions.length;

    if (questions.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5 text-muted">
                <i class="bi bi-inbox display-4 d-block mb-3"></i>
                <p class="fs-5">Chưa có câu hỏi nào trong đề thi.</p>
                <p>Hãy import file Excel ở phần bên dưới để thêm câu hỏi!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = questions.map((q, index) => {
        const isMC = q.type?.toUpperCase() === 'MULTIPLECHOICE';
        const typeLabel = isMC ? 'Trắc nghiệm' : 'Tự luận';
        const typeColor = isMC ? 'primary' : 'warning';
        
        // Render options cho trắc nghiệm
        let optionsHtml = '';
        if (isMC && q.options && q.options.length > 0) {
            const letters = ['A', 'B', 'C', 'D'];
            optionsHtml = `
                <div class="mt-3 p-3 bg-light rounded">
                    <small class="text-muted fw-bold d-block mb-2">CÁC ĐÁP ÁN:</small>
                    <div class="row g-2">
                        ${q.options.map((opt, idx) => `
                            <div class="col-md-6">
                                <div class="p-2 rounded ${opt.isCorrect ? 'bg-success text-white' : 'bg-white border'}">
                                    <strong>${letters[idx] || '?'}</strong>. ${opt.optionText || '(trống)'}
                                    ${opt.isCorrect ? '<i class="bi bi-check-circle-fill ms-2"></i>' : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        return `
            <div class="card border-2 shadow-sm">
                <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
                    <div class="d-flex align-items-center gap-2">
                        <span class="badge bg-dark fs-6">${index + 1}</span>
                        <span class="badge bg-${typeColor}">${typeLabel}</span>
                        <span class="text-muted small">(${q.score || 1} điểm)</span>
                    </div>
                    <button onclick="deleteQuestion(${q.id})" class="btn btn-sm btn-outline-danger">
                        <i class="bi bi-trash me-1"></i>Xóa
                    </button>
                </div>
                <div class="card-body">
                    <p class="fw-bold fs-5 mb-0">${q.questionText || '(Không có nội dung)'}</p>
                    ${optionsHtml}
                </div>
            </div>
        `;
    }).join('');
}

// ===== 3. LƯU THÔNG TIN ĐỀ THI =====
async function saveQuizInfo() {
    const title = document.getElementById('editTitle').value.trim();
    const time = parseInt(document.getElementById('editTime').value);
    const description = document.getElementById('editDescription').value.trim();

    if (!title) {
        showRobotAlert('⚠️ Vui lòng nhập tên đề thi!');
        return;
    }
    if (time < 5 || time > 180) {
        showRobotAlert('️ Thời gian phải từ 5 đến 180 phút!');
        return;
    }

    try {
        const res = await authFetch(`/quizzes/${window.quizId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: title,
                description: description,
                timeLimitMinutes: time
            })
        });

        if (!res || !res.ok) {
            throw new Error('Lỗi khi lưu');
        }

        showRobotAlert('✅ Đã lưu thông tin đề thi thành công!');
        
        // Cập nhật dữ liệu local
        window.quizData.title = title;
        window.quizData.description = description;
        window.quizData.timeLimitMinutes = time;

    } catch (error) {
        console.error('Lỗi lưu:', error);
        showRobotAlert('❌ Lỗi khi lưu thông tin!');
    }
}

// ===== 4. XÓA CÂU HỎI =====
async function deleteQuestion(questionId) {
    // Hiển thị confirm
    const confirmed = await showRobotConfirm(
        'Bạn có chắc chắn muốn xóa câu hỏi này?<br><strong class="text-danger">Hành động này không thể hoàn tác!</strong>',
        null,
        true // return promise
    );

    if (!confirmed) return;

    try {
        const res = await authFetch(`/quizzes/${window.quizId}/questions/${questionId}`, {
            method: 'DELETE'
        });

        if (!res || !res.ok) {
            throw new Error('Lỗi khi xóa');
        }

        // Xóa khỏi danh sách local và render lại
        window.quizData.questions = window.quizData.questions.filter(q => q.id !== questionId);
        renderQuestionsList();
        
        showRobotAlert('✅ Đã xóa câu hỏi thành công!');

    } catch (error) {
        console.error('Lỗi xóa:', error);
        showRobotAlert('❌ Lỗi khi xóa câu hỏi!');
    }
}

// ===== 5. IMPORT THÊM CÂU HỎI =====
let selectedImportFile = null;

document.addEventListener('DOMContentLoaded', () => {
    const fileInput = document.getElementById('importFile');
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            selectedImportFile = e.target.files[0];
        });
    }
});

async function importMoreQuestions() {
    if (!selectedImportFile) {
        showRobotAlert('⚠️ Vui lòng chọn file Excel!');
        return;
    }

    const importBtn = document.getElementById('importBtn');
    const importStatus = document.getElementById('importStatus');
    const importProgress = document.getElementById('importProgress');
    const importMessage = document.getElementById('importMessage');

    importStatus.style.display = 'block';
    importBtn.disabled = true;
    importProgress.style.width = '30%';
    importMessage.textContent = 'Đang upload...';

    const formData = new FormData();
    formData.append('file', selectedImportFile);

    try {
        importProgress.style.width = '60%';
        importMessage.textContent = 'Đang xử lý...';

        const res = await authFetch(`/quizzes/${window.quizId}/import-excel`, {
            method: 'POST',
            body: formData
        });

        if (!res || !res.ok) {
            const errData = await res.json().catch(() => ({ message: 'Unknown error' }));
            throw new Error(errData.message || `HTTP ${res.status}`);
        }

        const data = await res.json();
        importProgress.style.width = '100%';
        importProgress.classList.remove('bg-danger');
        importProgress.classList.add('bg-success');
        importMessage.textContent = `✅ Đã thêm ${data.count} câu hỏi!`;

        // Reload dữ liệu để cập nhật danh sách
        setTimeout(async () => {
            await loadQuizEditDetails();
            importStatus.style.display = 'none';
            selectedImportFile = null;
            document.getElementById('importFile').value = '';
        }, 1500);

    } catch (error) {
        console.error('Lỗi import:', error);
        importProgress.classList.add('bg-danger');
        importMessage.textContent = `❌ Lỗi: ${error.message}`;
        importBtn.disabled = false;
    }
}

// ===== 6. XEM TRƯỚC =====
function previewQuiz() {
    if (window.quizData.questions && window.quizData.questions.length > 0) {
        window.location.href = `take-quiz.html?id=${window.quizId}`;
    } else {
        showRobotAlert('⚠️ Đề thi chưa có câu hỏi nào!<br>Hãy import file Excel trước.');
    }
}

// ===== HÀM HỖ TRỢ: Confirm dạng Promise =====
async function showRobotConfirm(message, callback, returnPromise = false) {
    return new Promise((resolve) => {
        const modalHtml = `
            <div class="modal fade show" id="confirmModal" tabindex="-1" style="display: block; background: rgba(0,0,0,0.5);">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-body text-center p-5">
                            <div class="mb-4" style="font-size: 4rem;"></div>
                            <p class="fs-5 mb-4">${message}</p>
                            <div class="d-flex gap-3 justify-content-center">
                                <button type="button" class="btn btn-outline-dark btn-lg px-4" id="btnNo">
                                    <i class="bi bi-x-circle me-2"></i>Không
                                </button>
                                <button type="button" class="btn btn-danger btn-lg px-4" id="btnYes">
                                    <i class="bi bi-check-circle me-2"></i>Có, chắc chắn!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = modalHtml;
        document.body.appendChild(tempDiv.firstElementChild);

        const modal = document.getElementById('confirmModal');
        const btnYes = document.getElementById('btnYes');
        const btnNo = document.getElementById('btnNo');

        btnYes.onclick = () => {
            modal.remove();
            resolve(true);
            if (callback) callback();
        };
        
        btnNo.onclick = () => {
            modal.remove();
            resolve(false);
        };
    });
}