// ===== LOAD NAVBAR =====
async function loadNavbar() {
    const placeholder = document.getElementById('navbar-placeholder');
    if (!placeholder) {
        console.log('⚠️ Không tìm thấy navbar-placeholder');
        return;
    }

    try {
        const response = await fetch('components/navbar.html');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const html = await response.text();
        placeholder.innerHTML = html;

        updateNavbarUserInfo();
        setupNavbarEvents();
        setupConfirmButton();

    } catch (error) {
        console.error('❌ Lỗi load navbar:', error);
    }
}

// ===== CẬP NHẬT USER INFO =====
function updateNavbarUserInfo() {
    const username = localStorage.getItem('username') || 'User';
    const usernameEl = document.getElementById('nav-username');
    if (usernameEl) {
        usernameEl.textContent = username;
    }
}

// ===== SETUP NAVBAR EVENTS =====
function setupNavbarEvents() {
    const logoutBtn = document.getElementById('nav-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            showRobotConfirm(
                'Bạn có chắc chắn muốn đăng xuất không? Robot sẽ nhớ bạn đấy! ',
                () => logout()
            );
        });
    }
}

// ===== ROBOT CONFIRM POPUP (2 nút: Có/Không) =====
let confirmCallback = null;
let modalInstance = null;

function showRobotConfirm(message, onConfirm) {
    confirmCallback = onConfirm;

    const messageEl = document.getElementById('robotConfirmMessage');
    const confirmBtn = document.getElementById('robotConfirmBtn');
    const cancelBtn = document.querySelector('#robotConfirmModal button[data-bs-dismiss="modal"]');
    const modalEl = document.getElementById('robotConfirmModal');

    if (!modalEl) {
        console.error('Modal không tồn tại!');
        if (confirm(message.replace(/<[^>]*>/g, ''))) onConfirm();
        return;
    }

    // Setup cho chế độ Confirm (2 nút)
    if (messageEl) messageEl.innerHTML = message;
    if (cancelBtn) cancelBtn.style.display = 'inline-block';
    if (confirmBtn) {
        confirmBtn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Có, chắc chắn!';
        confirmBtn.classList.remove('btn-success');
        confirmBtn.classList.add('btn-robot');
    }

    // Setup event listener cho nút Confirm
    setupConfirmButton();

    // Show modal
    modalInstance = new bootstrap.Modal(modalEl);
    modalInstance.show();
}

// ===== ROBOT ALERT POPUP (1 nút: Đã hiểu) =====
function showRobotAlert(message) {
    const messageEl = document.getElementById('robotConfirmMessage');
    const confirmBtn = document.getElementById('robotConfirmBtn');
    const cancelBtn = document.querySelector('#robotConfirmModal button[data-bs-dismiss="modal"]');
    const modalEl = document.getElementById('robotConfirmModal');

    if (!modalEl) {
        console.error('Modal không tồn tại!');
        alert(message.replace(/<[^>]*>/g, ''));
        return;
    }

    // Setup cho chế độ Alert (1 nút)
    if (messageEl) messageEl.innerHTML = message;
    if (cancelBtn) cancelBtn.style.display = 'none';
    if (confirmBtn) {
        confirmBtn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Đã hiểu!';
        confirmBtn.classList.remove('btn-robot');
        confirmBtn.classList.add('btn-success');

        // Xóa event listener cũ và gắn mới
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);

        newBtn.addEventListener('click', () => {
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) {
                modal.hide();
            }
        });
    }

    // Reset khi modal đóng
    const resetOnHide = function () {
        const cBtn = document.getElementById('robotConfirmBtn');
        const caBtn = document.querySelector('#robotConfirmModal button[data-bs-dismiss="modal"]');

        if (caBtn) caBtn.style.display = 'inline-block';
        if (cBtn) {
            cBtn.innerHTML = '<i class="bi bi-check-circle me-2"></i>Có, chắc chắn!';
            cBtn.classList.remove('btn-success');
            cBtn.classList.add('btn-robot');
        }

        modalEl.removeEventListener('hidden.bs.modal', resetOnHide);
    };

    modalEl.addEventListener('hidden.bs.modal', resetOnHide);

    // Show modal
    modalInstance = new bootstrap.Modal(modalEl);
    modalInstance.show();
}

// ===== SETUP CONFIRM BUTTON =====
function setupConfirmButton() {
    const confirmBtn = document.getElementById('robotConfirmBtn');
    const modalEl = document.getElementById('robotConfirmModal');

    if (confirmBtn) {
        // Clone để xóa event listener cũ
        const newBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);

        newBtn.addEventListener('click', () => {
            if (confirmCallback) {
                confirmCallback();
                confirmCallback = null; // Xóa callback sau khi dùng
            }

            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
        });
    }
}

// ===== KHỞI ĐỘNG =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 components.js loaded');
    loadNavbar();
});