class Auth {
    constructor() {
        this.token = localStorage.getItem('petugas_token');
        this.user = JSON.parse(localStorage.getItem('petugas_user')) || null;
        this.baseUrl = 'http://localhost:5002/api/petugas';
    }

    // Cek status login
    isLoggedIn() {
        return this.token !== null;
    }

    // Redirect jika belum login
    requireLogin() {
        if (!this.isLoggedIn() && !window.location.pathname.includes('login.html')) {
            window.location.href = '/pages/login.html';
        }
    }

    // Redirect jika sudah login
    redirectIfLoggedIn() {
        if (this.isLoggedIn() && window.location.pathname.includes('login.html')) {
            window.location.href = '/pages/dashboard.html';
        }
    }

    // Login
    async login(email, password) {
        try {
            const response = await fetch(`${this.baseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success) {
                // Simpan token dan user data
                localStorage.setItem('petugas_token', data.token);
                localStorage.setItem('petugas_user', JSON.stringify(data.user));
                
                this.token = data.token;
                this.user = data.user;

                return { success: true, data };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Terjadi kesalahan jaringan' };
        }
    }

    // Logout
    logout() {
        localStorage.removeItem('petugas_token');
        localStorage.removeItem('petugas_user');
        this.token = null;
        this.user = null;
        window.location.href = 'pages/login.html';
    }

    // Get headers dengan token
    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`
        };
    }

    // Refresh token (optional)
    async refreshToken() {
        try {
            const response = await fetch(`${this.baseUrl}/auth/refresh`, {
                headers: this.getHeaders()
            });
            
            const data = await response.json();
            
            if (data.success) {
                localStorage.setItem('petugas_token', data.token);
                this.token = data.token;
            }
        } catch (error) {
            console.error('Refresh token error:', error);
        }
    }
}

// Initialize auth
const auth = new Auth();