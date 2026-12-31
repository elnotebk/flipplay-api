import { authRequest, setFlash } from './api.js';
import { clearFieldErrors, hideAlert, setButtonLoading, showAlert, showFieldErrors } from './ui.js';

const form = document.querySelector('#register-form');
const alertEl = document.querySelector('#page-alert');
const submitBtn = form.querySelector('button[type="submit"]');

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(form);
    hideAlert(alertEl);
    setButtonLoading(submitBtn, true, 'Mendaftarkan...');

    const email = form.email.value.trim();

    try {
        await authRequest('/auth/register', {
            name: form.name.value.trim(),
            email,
            password: form.password.value,
        });

        setFlash('Registrasi berhasil. Silakan login dengan akun barumu.', 'success');
        window.location.href = `login.html?email=${encodeURIComponent(email)}`;
    } catch (error) {
        if (error.status === 422) {
            showFieldErrors(form, error.errors);
            showAlert(alertEl, 'Periksa kembali isian form.', 'error');
        } else {
            showAlert(alertEl, error.message, 'error');
        }
        setButtonLoading(submitBtn, false);
    }
});
