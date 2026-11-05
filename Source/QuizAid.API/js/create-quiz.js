// Kiểm tra đăng nhập
if (!getToken()) {
    window.location.href = 'login.html';
}

let currentQuizId = null;
let selectedFile = null;

// ===== STEP NAVIGATION =====
function goToStep(stepNumber) {
    document.querySelectorAll('.step-content').forEach(step => {
        step.style.display = 'none';
    });

    document.querySelectorAll('.step').forEach((step, index) => {
        const stepNum = index + 1;
        step.classList.remove('active', 'completed');
        if (stepNum < stepNumber) {
            step.classList.add('completed');
        } else if (stepNum === stepNumber) {
            step.classList.add('active');
        }
    });

    document.getElementById(`step${stepNumber}`).style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== STEP 1: CREATE QUIZ =====
document.getElementById('createQuizForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = document.getElementById('quizTitle').value;
    const description = document.getElementById('quizDesc').value;
    const timeLimit = parseInt(document.getElementById('timeLimit').value);

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang tạo...';
    submitBtn.disabled = true;

    try {
        const res = await authFetch('/quizzes', {
            method: 'POST',
            body: JSON.stringify({
                title: title,
                description: description,
                timeLimitMinutes: timeLimit
            })
        });

        if (!res) throw new Error('Failed to create quiz');

        const data = await res.json();
        currentQuizId = data.id;

        document.getElementById('finalQuizTitle').textContent = title;
        goToStep(2);

    } catch (error) {
        console.error('Lỗi:', error);
        showRobotAlert('Oops! Có lỗi xảy ra khi tạo đề thi. Vui lòng thử lại nhé! 🤖');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// ===== STEP 2: FILE UPLOAD =====
const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('excelFile');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');

// Drag and drop
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].name.endsWith('.xlsx')) {
        handleFileSelect(files[0]);
    } else {
        showRobotAlert('Vui lòng chọn file có định dạng <strong>.xlsx</strong> nhé! 📁');
    }
});

// File input change
fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    selectedFile = file;
    fileName.textContent = `${file.name} (${(file.size / 1024).toFixed(2)} KB)`;
    fileInfo.style.display = 'block';
    uploadZone.classList.add('has-file'); // Thêm class để CSS đổi màu
}

// Download template (Sử dụng SheetJS như đã thống nhất)
function downloadTemplate() {
    const data = [
        ['QuestionText', 'OptionA', 'OptionB', 'OptionC', 'OptionD', 'CorrectOption', 'Type', 'KeywordsForGrading'],
        ['HTML là viết tắt của?', 'Hyper Text Markup Language', 'Home Tool', 'Hyperlinks and Text', 'None', 'A', 'MultipleChoice', ''],
        ['CPU là gì?', 'Central Processing Unit', 'Computer Personal Unit', 'Central Process Unit', 'None', 'A', 'MultipleChoice', ''],
        ['Nêu 2 thành phần chính của máy tính', '', '', '', '', '', 'Essay', 'phần cứng, phần mềm']
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{ wch: 50 }, { wch: 30 }, { wch: 30 }, { wch: 30 }, { wch: 30 }, { wch: 15 }, { wch: 20 }, { wch: 30 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    XLSX.writeFile(wb, 'quiz_template.xlsx');

    showRobotAlert('File template Excel đã được tải về thành công!📥');
}

// View instructions
function viewInstructions() {
    const instructions = `
        <strong>📖 HƯỚNG DẪN TẠO FILE EXCEL:</strong><br><br>
        <strong>1. Cấu trúc file:</strong><br>
        • Cột A: QuestionText (Nội dung câu hỏi)<br>
        • Cột B, C, D, E: OptionA, B, C, D (Đáp án)<br>
        • Cột F: CorrectOption (Đáp án đúng: A/B/C/D)<br>
        • Cột G: Type (MultipleChoice hoặc Essay)<br>
        • Cột H: KeywordsForGrading (Từ khóa chấm điểm cho câu tự luận)<br><br>
        <strong>2. Lưu ý:</strong><br>
        • Câu trắc nghiệm: Điền đầy đủ 4 đáp án và chọn đáp án đúng.<br>
        • Câu tự luận: Để trống các cột B-F, điền từ khóa vào cột H.<br>
        • <strong>Phải lưu file với định dạng .xlsx</strong>
    `;
    showRobotAlert(instructions);
}

// Import Excel
async function importExcel() {
    if (!selectedFile) {
        showRobotAlert('Bạn chưa chọn file nào cả!<br>Hãy kéo thả hoặc bấm chọn file nhé. 📂');
        return;
    }

    if (!currentQuizId) {
        showRobotAlert('Lỗi hệ thống: Chưa tạo khung đề thi.<br>Vui lòng quay lại Bước 1. ⚠️');
        goToStep(1);
        return;
    }

    const importBtn = document.getElementById('importBtn');
    const importStatus = document.getElementById('importStatus');
    const importProgress = document.getElementById('importProgress');
    const importMessage = document.getElementById('importMessage');

    importStatus.style.display = 'block';
    importBtn.disabled = true;
    importProgress.style.width = '30%';
    importMessage.textContent = 'Đang upload file...';

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
        importProgress.style.width = '60%';
        importMessage.textContent = 'Đang xử lý câu hỏi...';

        const res = await authFetch(`/quizzes/${currentQuizId}/import-excel`, {
            method: 'POST',
            body: formData
        });

        // ✅ SỬA: Kiểm tra res.ok thay vì chỉ !res
        if (!res || !res.ok) {
            const errorData = await res.json().catch(() => ({ message: 'Unknown error' }));
            throw new Error(errorData.message || `HTTP ${res.status}`);
        }

        const data = await res.json();
        console.log('✅ Import response:', data);

        importProgress.style.width = '100%';
        importMessage.textContent = `✅ Thành công! Đã import ${data.count || 0} câu hỏi.`;
        importProgress.classList.remove('progress-bar-animated', 'bg-danger');
        importProgress.classList.add('bg-success');

        document.getElementById('finalQuestionCount').textContent = data.count || 0;

        setTimeout(() => {
            goToStep(3);
        }, 1500);

    } catch (error) {
        console.error('❌ Lỗi import:', error);
        importProgress.classList.remove('bg-danger');
        importProgress.classList.add('bg-danger');
        importMessage.textContent = `❌ Lỗi: ${error.message}`;
        importBtn.disabled = false;

        showRobotAlert(`❌ Import thất bại!<br><br><strong>Lỗi:</strong> ${error.message}<br><br>Vui lòng kiểm tra lại file Excel.`);
    }
}