import { authRequest, session } from './api.js';
import { clearFieldErrors, hideAlert, setButtonLoading, showAlert, showFieldErrors, showFlash } from './ui.js';

const form = document.querySelector('#login-form');
const alertEl = document.querySelector('#page-alert');
const submitBtn = form.querySelector('button[type="submit"]');

showFlash(alertEl);

// Prefill email setelah registrasi (login.html?email=...)
const prefillEmail = new URLSearchParams(window.location.search).get('email');
if (prefillEmail) form.email.value = prefillEmail;

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    hideAlert(alertEl);
    setButtonLoading(submitBtn, true, 'Memproses...');

    try {
        const result = await authRequest('/auth/login', {
            email: form.email.value.trim(),
            password: form.password.value,
        });

        // Simpan token JWT + role dari response (result.token, bukan result.data.token)
        session.save({ token: result.token, user: result.user });
        window.location.href = 'index.html';
    } catch (error) {
        if (error.status === 422) {
            showFieldErrors(form, error.errors);
            showAlert(alertEl, 'Periksa kembali isian form.', 'error');
        } else if (error.status === 401) {
            showAlert(alertEl, 'Email atau password salah.', 'error');
        } else {
            showAlert(alertEl, error.message, 'error');
        }
        setButtonLoading(submitBtn, false);
    }
});
