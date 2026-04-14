// auth.js - UPDATE VERSION (NO ALERT)
const API_BASE_URL = 'http://localhost:3000/api';

// Login Form Handler - TANPA ALERT
function initLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        if (!email || !password) {
            alert('Email dan password harus diisi');
            return;
        }
        
        const button = form.querySelector('button[type="submit"]');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Memproses...';
        button.disabled = true;
        
        try {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // SIMPAN DATA TANPA ALERT
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // REDIRECT LANGSUNG TANPA ALERT
                window.location.href = '/home-two';
            } else {
                // Hanya tampilkan alert untuk error
                alert('Login gagal: ' + data.message);
            }
        } catch (error) {
            alert('Terjadi kesalahan: ' + error.message);
        } finally {
            button.innerHTML = originalText;
            button.disabled = false;
        }
    });
}

// Register Form Handler - TANPA ALERT
function initRegisterForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const name = document.getElementById('fullName').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        // Validasi
        if (password !== confirmPassword) {
            alert('Password tidak cocok!');
            return;
        }
        
        if (password.length < 6) {
            alert('Password minimal 6 karakter');
            return;
        }
        
        const button = form.querySelector('button[type="submit"]');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Mendaftar...';
        button.disabled = true;
        
        try {
            const response = await fetch(`${API_BASE_URL}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // SIMPAN DATA TANPA ALERT
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // REDIRECT LANGSUNG TANPA ALERT
                window.location.href = '/login';
            } else {
                // Hanya tampilkan alert untuk error
                alert('Registrasi gagal: ' + data.message);
            }
        } catch (error) {
            alert('Terjadi kesalahan: ' + error.message);
        } finally {
            button.innerHTML = originalText;
            button.disabled = false;
        }
    });
}

// Export functions
window.initLoginForm = initLoginForm;
window.initRegisterForm = initRegisterForm;