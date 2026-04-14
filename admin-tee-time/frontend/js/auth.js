class Auth {
  constructor() {
    this.apiBaseUrl = '/api';  // PASTIKAN INI '/api' BUKAN 'http://localhost:4000/api'
    this.tokenKey = 'admin_token';
    this.userKey = 'admin_user';
    
    this.init();
  }

  init() {
    // Cek apakah ada token di localStorage
    this.checkAuth();
  }

  // Cek status autentikasi
  checkAuth() {
    const token = this.getToken();
    const currentPath = window.location.pathname;
    
    // Jika tidak ada token dan bukan di halaman login, redirect ke login
    if (!token && !currentPath.includes('login.html')) {
      window.location.href = 'login.html';
      return;
    }
    
    // Jika ada token dan di halaman login, redirect ke dashboard
    if (token && currentPath.includes('login.html')) {
      window.location.href = 'index.html';
      return;
    }
    
    // Jika ada token, verifikasi dengan server
    if (token && !currentPath.includes('login.html')) {
      this.verifyToken();
    }
  }

  // Ambil token dari localStorage
  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  // Ambil data user dari localStorage
  getUser() {
    const userData = localStorage.getItem(this.userKey);
    return userData ? JSON.parse(userData) : null;
  }

  // Simpan data user ke localStorage
  setUser(userData) {
    localStorage.setItem(this.userKey, JSON.stringify(userData));
  }

  // Login
  async login(email, password) {
    try {
      const response = await fetch(`${this.apiBaseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (data.success) {
        // Simpan token dan user data
        localStorage.setItem(this.tokenKey, data.data.token);
        this.setUser(data.data.user);
        
        return {
          success: true,
          message: data.message
        };
      } else {
        return {
          success: false,
          message: data.message
        };
      }
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: 'Koneksi ke server gagal'
      };
    }
  }

  // Verifikasi token dengan server
  async verifyToken() {
    const token = this.getToken();
    
    if (!token) return false;

    try {
      const response = await fetch(`${this.apiBaseUrl}/auth/verify`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!data.success) {
        // Token tidak valid, logout
        this.logout();
        return false;
      }

      return true;
    } catch (error) {
      console.error('Token verification error:', error);
      return false;
    }
  }

  // Logout
  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    window.location.href = 'login.html';
  }

  // Header authorization untuk API calls
  getAuthHeader() {
    const token = this.getToken();
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }
}

// Inisialisasi Auth
const auth = new Auth();

// Export untuk penggunaan di file lain
window.Auth = auth;