// ===== ROBOT ANIMATION CONTROLLER =====
class RobotController {
    constructor() {
        this.bubble = document.getElementById('bubbleText');
        this.eyes = document.querySelectorAll('.eye');
        this.mouth = document.querySelector('.robot-mouth');
        this.antenna = document.querySelector('.antenna');
    }

    say(message) {
        if (this.bubble) {
            this.bubble.textContent = message;
            const bubble = this.bubble.parentElement;
            bubble.style.animation = 'none';
            setTimeout(() => { bubble.style.animation = 'bubblePop 0.3s ease'; }, 10);
        }
    }

    setHappy() {
        if (!this.eyes) return;
        this.eyes.forEach(eye => {
            eye.classList.remove('sad');
            eye.classList.add('happy');
        });
        if (this.mouth) {
            this.mouth.classList.remove('sad');
            this.mouth.classList.add('happy');
        }
    }

    setSad() {
        if (!this.eyes) return;
        this.eyes.forEach(eye => {
            eye.classList.remove('happy');
            eye.classList.add('sad');
        });
        if (this.mouth) {
            this.mouth.classList.remove('happy');
            this.mouth.classList.add('sad');
        }
    }

    setNeutral() {
        if (!this.eyes) return;
        this.eyes.forEach(eye => {
            eye.classList.remove('happy', 'sad');
        });
        if (this.mouth) {
            this.mouth.classList.remove('happy', 'sad');
        }
    }

    lookAt(x, y) {
        if (!this.eyes) return;
        this.eyes.forEach(eye => {
            const rect = eye.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const angle = Math.atan2(y - centerY, x - centerX);
            const distance = Math.min(5, Math.hypot(x - centerX, y - centerY) / 25);
            const moveX = Math.cos(angle) * distance;
            const moveY = Math.sin(angle) * distance;
            eye.style.setProperty('--pupil-x', `${moveX}px`);
            eye.style.setProperty('--pupil-y', `${moveY}px`);
        });
    }

    blink() {
        if (!this.eyes) return;
        this.eyes.forEach(eye => {
            eye.style.transform = 'scaleY(0.1)';
            setTimeout(() => { eye.style.transform = 'scaleY(1)'; }, 150);
        });
    }

    setProcessing() {
        if (this.antenna) this.antenna.style.animationDuration = '0.3s';
    }

    setDone() {
        if (this.antenna) this.antenna.style.animationDuration = '1s';
    }
}

const robot = new RobotController();

document.addEventListener('mousemove', (e) => { robot.lookAt(e.clientX, e.clientY); });
setInterval(() => { if (Math.random() > 0.7) robot.blink(); }, 3000);

// ===== XỬ LÝ INPUT FIELDS =====
const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"]');
inputs.forEach(input => {
    input.addEventListener('focus', () => {
        input.classList.remove('is-invalid');
        const fieldName = input.getAttribute('data-field-name') || 'this field';
        if (input.type === 'password') { robot.say('Shh! Secret password time! 🤫'); robot.setHappy(); }
        else if (input.type === 'email') { robot.say('Enter your email address! 📧'); }
        else { robot.say(`Tell me your ${fieldName}! 🤖`); }
    });

    input.addEventListener('input', () => {
        if (input.value.length > 0) { input.classList.remove('is-invalid'); input.classList.add('is-valid'); robot.setHappy(); }
        else { input.classList.remove('is-valid'); robot.setNeutral(); }
    });

    input.addEventListener('blur', () => {
        if (input.value.length === 0) { input.classList.remove('is-valid'); robot.say('Hey! Don\'t leave me hanging! 😢'); robot.setSad(); }
    });
});

// ===== XỬ LÝ PASSWORD TOGGLE =====
document.querySelectorAll('#togglePassword').forEach(toggle => {
    toggle.addEventListener('click', () => {
        const inputGroup = toggle.closest('.input-group');
        const input = inputGroup.querySelector('input');
        const icon = toggle.querySelector('i');
        if (input.type === 'password') {
            input.type = 'text'; icon.classList.remove('bi-eye'); icon.classList.add('bi-eye-slash');
            robot.say('I\'m not looking! 🙈');
        } else {
            input.type = 'password'; icon.classList.remove('bi-eye-slash'); icon.classList.add('bi-eye');
            robot.say('Back to secret mode! 🔒');
        }
    });
});

function showMessage(msg, type) {
    const box = document.getElementById('messageBox');
    if (!box) return;
    box.textContent = msg;
    box.className = `message ${type}`;
    box.style.display = 'block';
    if (type === 'success') { robot.say('Yay! Success! 🎉'); robot.setHappy(); }
    else { robot.say('Oops! Something went wrong! 😢'); robot.setSad(); }
    setTimeout(() => { box.style.display = 'none'; }, 5000);
}

// ===== HÀM XỬ LÝ ĐĂNG NHẬP =====
async function handleLogin(e) {
    e.preventDefault();
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const btn = document.getElementById('submitBtn') || document.querySelector('.submit-btn');

    if (!emailInput || !passwordInput) return;

    if (!emailInput.value || !passwordInput.value) {
        robot.say('Please fill in all fields! 😠'); robot.setSad(); return;
    }

    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span> Processing...';
    robot.setProcessing(); robot.say('Let me check that... 🔍');

    try {
        const res = await fetch(API_URL + '/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailInput.value, password: passwordInput.value })
        });
        const data = await res.json();

        if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('username', data.username);
            showMessage(data.message, 'success');
            setTimeout(() => window.location.href = 'dashboard.html', 1500);
        } else {
            showMessage(data.message || 'Sai thông tin!', 'error');
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Log Me In';
        }
    } catch (error) {
        showMessage('Lỗi kết nối server!', 'error');
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Log Me In';
    }
}

// ===== HÀM XỬ LÝ ĐĂNG KÝ =====
async function handleRegister(e) {
    e.preventDefault();
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const btn = document.getElementById('submitBtn') || document.querySelector('.submit-btn');

    if (!usernameInput || !emailInput || !passwordInput) return;

    if (!usernameInput.value || !emailInput.value || !passwordInput.value) {
        robot.say('Please fill in all fields! 😠'); robot.setSad(); return;
    }

    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span> Creating...';
    robot.setProcessing(); robot.say('Creating your account... ⚙️');

    try {
        const res = await fetch(API_URL + '/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: usernameInput.value,
                email: emailInput.value,
                password: passwordInput.value
            })
        });
        const data = await res.json();

        if (res.ok) {
            showMessage(data.message, 'success');
            setTimeout(() => window.location.href = 'login.html', 2000);
        } else {
            showMessage(data.message || 'Đăng ký thất bại!', 'error');
            btn.disabled = false;
            btn.innerHTML = 'CREATE ACCOUNT';
        }
    } catch (error) {
        showMessage('Lỗi kết nối server!', 'error');
        btn.disabled = false;
        btn.innerHTML = 'CREATE ACCOUNT';
    }
}

const loginForm = document.getElementById('loginForm');
if (loginForm) loginForm.addEventListener('submit', handleLogin);

const registerForm = document.getElementById('registerForm');
if (registerForm) registerForm.addEventListener('submit', handleRegister);

window.addEventListener('load', () => {
    setTimeout(() => {
        if (loginForm) robot.say('Hi! I\'m Volt. I guard this form! 🤖');
        else if (registerForm) robot.say('Welcome! Let\'s create your account! 🎉');
    }, 500);
});