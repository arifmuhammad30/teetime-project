class Dashboard {
  constructor() {
    this.auth = window.Auth || {
      getToken: () => localStorage.getItem('admin_token'),
      getUser: () => {
        const user = localStorage.getItem('admin_user');
        return user ? JSON.parse(user) : null;
      },
      logout: () => {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        window.location.href = '/login';
      }
    };
    
    this.init();
  }

  init() {
    console.log('Dashboard init');
    const token = this.auth.getToken();
    if (!token) {
      console.log('No token, redirecting to login');
      window.location.href = '/login';
      return;
    }
    setTimeout(() => this.hideLoading(), 1000);
    this.displayUserInfo();
    this.setupEventListeners();
    this.loadDashboardData();
  }

  displayUserInfo() {
    const user = this.auth.getUser();
    if (user) {
      const userInfoElement = document.getElementById('userInfo');
      if (userInfoElement) {
        userInfoElement.innerHTML = `
          <div class="flex items-center space-x-2">
            <div class="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
              ${user.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div>
              <p class="text-sm font-medium">${user.name || 'Admin'}</p>
              <p class="text-xs text-gray-500">${user.role || 'admin'}</p>
            </div>
          </div>
        `;
      }
    }
  }

  setupEventListeners() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Yakin ingin logout?')) this.auth.logout();
      });
    }
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => {
        const mobileMenu = document.getElementById('mobileMenu');
        if (mobileMenu) mobileMenu.classList.toggle('hidden');
      });
    }
  }

  async loadDashboardData() {
    try {
      console.log('Loading dashboard data...');
      const token = this.auth.getToken();
      if (!token) throw new Error('No token');

      // Parallel fetch semua data
      const [usersRes, bookingsRes, activeRes, totalLapangRes, revenueRes] = await Promise.all([
        fetch('/api/users', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/bookings', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/bookings/active-count', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/fasilitas/total', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/bookings/monthly-revenue?year=2026', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      // Process users
      const usersData = await usersRes.json();
      if (usersData.success) {
        const users = usersData.data;
        document.getElementById('totalUsers').textContent = users.length;
        this.renderRecentUsers(users.slice(0, 5));
      } else {
        console.error('Users API error:', usersData);
      }

      // Process bookings (total)
      const bookingsData = await bookingsRes.json();
      if (bookingsData.success) {
        document.getElementById('totalBookings').textContent = bookingsData.data.length;
      } else {
        console.error('Bookings API error:', bookingsData);
      }

      // Process active bookings
      const activeData = await activeRes.json();
      if (activeData.success) {
        document.getElementById('activeBookings').textContent = activeData.data.active;
      } else {
        console.error('Active bookings API error:', activeData);
        document.getElementById('activeBookings').textContent = '0';
      }

      // Process total lapang
      const lapangData = await totalLapangRes.json();
      if (lapangData.success) {
        document.getElementById('totalLapang').textContent = lapangData.data.total;
      } else {
        console.error('Total lapang API error:', lapangData);
        document.getElementById('totalLapang').textContent = '0';
      }

      // Process revenue chart
      const revenueData = await revenueRes.json();
      if (revenueData.success && revenueData.data.monthly) {
        this.renderChart(revenueData.data.monthly);
      } else {
        console.error('Monthly revenue API error:', revenueData);
      }

      this.hideLoading();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      this.hideLoading();
    }
  }

  renderRecentUsers(users) {
    const container = document.getElementById('recentUsers');
    if (!container) return;
    if (!users || users.length === 0) {
      container.innerHTML = '<div class="p-8 text-center text-gray-500">Belum ada user</div>';
      return;
    }
    const html = users.map(user => `
      <div class="flex items-center justify-between py-3 border-b border-gray-100">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <span class="text-blue-600 font-semibold">${user.name ? user.name.charAt(0).toUpperCase() : 'U'}</span>
          </div>
          <div>
            <p class="font-medium text-gray-800">${user.name || 'Unknown'}</p>
            <p class="text-sm text-gray-500">${user.email || '-'}</p>
          </div>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-medium ${
          user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
          user.role === 'petugas' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
        }">${user.role || 'user'}</span>
      </div>
    `).join('');
    container.innerHTML = html;
  }

  renderChart(monthlyData) {
    const canvas = document.getElementById('revenueChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    // Hapus chart sebelumnya jika ada
    if (window.revenueChartInstance) window.revenueChartInstance.destroy();
    window.revenueChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
        datasets: [{
          label: 'Pendapatan (Rp)',
          data: monthlyData,
          backgroundColor: 'rgba(59, 130, 246, 0.7)',
          borderColor: '#3b82f6',
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => 'Rp ' + ctx.raw.toLocaleString('id-ID')
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (val) => val >= 1000000 ? (val/1000000).toFixed(1)+'jt' : val >= 1000 ? (val/1000).toFixed(0)+'rb' : val
            }
          }
        }
      }
    });
  }

  hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'none';
  }
}

// Start dashboard when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing dashboard...');
  new Dashboard();
});