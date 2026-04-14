class Dashboard {
    constructor() {
        this.auth = new Auth();
        this.baseUrl = 'http://localhost:5002/api/petugas';
        
        // CEK LOGIN
        const token = localStorage.getItem('petugas_token');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
        
        // INIT
        this.init();
    }

    async init() {
        console.log('Dashboard initialized');
        this.setUserInfo();
        await this.loadDashboardStats();
        await this.loadAllBookings(); // LANGSUNG LOAD SEMUA BOOKING
        this.setupEventListeners();
    }

    setUserInfo() {
        const userStr = localStorage.getItem('petugas_user');
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                document.getElementById('userName').textContent = user.name || 'Petugas';
                document.getElementById('userEmail').textContent = user.email || '';
                document.getElementById('userRole').textContent = user.role || 'petugas';
            } catch (e) {
                console.error('Error parsing user:', e);
            }
        }
    }

    async loadDashboardStats() {
        try {
            const token = localStorage.getItem('petugas_token');
            const response = await fetch(`${this.baseUrl}/dashboard/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            const data = await response.json();
            
            if (data.success) {
                const stats = data.data || {};
                document.getElementById('pendingCount').textContent = stats.pending_count || 0;
                document.getElementById('approvedCount').textContent = stats.approved_count || 0;
                document.getElementById('rejectedCount').textContent = stats.rejected_count || 0;
                document.getElementById('paymentPendingCount').textContent = stats.payment_pending_count || 0;
            }
        } catch (error) {
            console.error('Load stats error:', error);
        }
    }

    async loadAllBookings() {
        const tbody = document.getElementById('bookingsTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '<tr><td colspan="9" class="loading"><div class="spinner"></div></td></tr>';
        
        try {
            const token = localStorage.getItem('petugas_token');
            const response = await fetch(`${this.baseUrl}/bookings/all`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.renderAllBookings(data.data || []);
            } else {
                tbody.innerHTML = '<tr><td colspan="9" class="text-center">Gagal memuat data</td></tr>';
            }
        } catch (error) {
            console.error('Error:', error);
            tbody.innerHTML = '<tr><td colspan="9" class="text-center">Error koneksi</td></tr>';
        }
    }

    renderAllBookings(bookings) {
        const tbody = document.getElementById('bookingsTableBody');
        if (!tbody) return;
        
        if (!bookings || bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center">Tidak ada data booking</td></tr>';
            return;
        }
        
        let html = '';
        bookings.forEach(booking => {
            // Format tanggal
            let tanggal = booking.tanggal || '-';
            if (tanggal && tanggal.includes('T')) {
                tanggal = tanggal.split('T')[0];
            }
            
            // Tentukan class status
            const statusBookingClass = 
                booking.status_booking === 'disetujui' ? 'status-approved' : 
                booking.status_booking === 'ditolak' ? 'status-rejected' : 
                'status-pending';
                
            const statusPembayaranClass = 
                booking.status_pembayaran === 'lunas' ? 'status-approved' : 
                booking.status_pembayaran === 'ditolak' ? 'status-rejected' : 
                'status-pending';
            
            html += `
                <tr>
                    <td>${booking.kode_booking || '-'}</td>
                    <td>${booking.user_name || '-'}</td>
                    <td>${booking.user_email || '-'}</td>
                    <td>${booking.fasilitas_nama || '-'}</td>
                    <td>${tanggal}</td>
                    <td>${booking.jam_mulai || '-'} - ${booking.jam_selesai || '-'}</td>
                    <td><span class="status-badge ${statusBookingClass}">${booking.status_booking || '-'}</span></td>
                    <td><span class="status-badge ${statusPembayaranClass}">${booking.status_pembayaran || '-'}</span></td>
                    <td>
                        ${booking.status_booking === 'pending' ? `
                            <button class="btn-sm btn-success" onclick="dashboard.approveBooking(${booking.id})">Setujui</button>
                            <button class="btn-sm btn-danger" onclick="dashboard.rejectBooking(${booking.id})">Tolak</button>
                        ` : 
                        booking.status_booking === 'disetujui' ? '✅ Disetujui' :
                        booking.status_booking === 'ditolak' ? '❌ Ditolak' : '-'}
                    </td>
                </tr>
            `;
        });
        
        tbody.innerHTML = html;
    }

    async approveBooking(bookingId) {
        if (!confirm('Setujui booking ini?')) return;
        
        try {
            const token = localStorage.getItem('petugas_token');
            const response = await fetch(`${this.baseUrl}/bookings/${bookingId}/approve`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert('✅ Booking disetujui!');
                // LANGSUNG RELOAD SEMUA BOOKING, BUKAN FILTER
                await this.loadDashboardStats();
                await this.loadAllBookings();
            } else {
                alert('❌ Gagal: ' + data.message);
            }
        } catch (error) {
            alert('❌ Error: ' + error.message);
        }
    }

    async rejectBooking(bookingId) {
        if (!confirm('Tolak booking ini?')) return;
        
        try {
            const token = localStorage.getItem('petugas_token');
            const response = await fetch(`${this.baseUrl}/bookings/${bookingId}/reject`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert('✅ Booking ditolak!');
                // LANGSUNG RELOAD SEMUA BOOKING, BUKAN FILTER
                await this.loadDashboardStats();
                await this.loadAllBookings();
            } else {
                alert('❌ Gagal: ' + data.message);
            }
        } catch (error) {
            alert('❌ Error: ' + error.message);
        }
    }

    setupEventListeners() {
        // Logout
        document.getElementById('logoutBtn')?.addEventListener('click', () => {
            localStorage.removeItem('petugas_token');
            localStorage.removeItem('petugas_user');
            window.location.href = 'login.html';
        });
        
        // Refresh
        document.getElementById('refreshBtn')?.addEventListener('click', () => {
            this.loadDashboardStats();
            this.loadAllBookings();
        });
    }
}

// INIT
const dashboard = new Dashboard();