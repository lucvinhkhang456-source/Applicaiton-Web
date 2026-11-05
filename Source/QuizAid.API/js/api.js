const API_URL = 'http://localhost:5014/api'; 

function getToken() { return localStorage.getItem('token'); }
async function authFetch(url, options = {}) {
    options.headers = options.headers || {};
    const token = getToken();
    if (token) options.headers['Authorization'] = 'Bearer ' + token;
    if (!(options.body instanceof FormData)) {
        options.headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(API_URL + url, options);
    if (res.status === 401) {
        alert('Phiên đăng nhập đã hết hạn.Vui lòng đăng nhập lại.');
        localStorage.clear();
        window.location.href = 'login.html';
        return null;
    }
    return res;
}

function logout()
{
    localStorage.clear();
    window.location.href='login.html'
}