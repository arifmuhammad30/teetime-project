class BookingManagement {
  constructor() {
    this.auth = window.Auth;
    this.apiBaseUrl = '/api';
    this.bookings = [];
    this.filteredBookings = [];
    this.currentPage = 1;
    this.itemsPerPage = 10;
    this.searchTerm = '';
    this.selectedStatus = 'all';
    this.selectedDate = '';
    this.init();
  }

  init() {
    console.log('BookingManagement init');
    
    // Cek autentikasi
    if (!this.auth.getToken()) {
      window.location.href = '/login';
      return;
    }

    // Sembunyikan loading utama
    setTimeout(() => {
      this.hideMainLoading();
    }, 500);

    // Tampilkan user info
    this.displayUserInfo();
    
    // Setup event listeners
    this.setupEventListeners();
    
    // Load data bookings
    this.loadBookings();
  }

  // Tampilkan info user di navbar
  displayUserInfo() {
    const user = this.auth.getUser();
    if (user) {
      const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'AD';
      
      // Sidebar user info
      const userInfoElement = document.getElementById('userInfo');
      if (userInfoElement) {
        userInfoElement.innerHTML = `
          <div class="flex items-center space-x-3">
            <div class="w-12 h-12 bg-gradient-to-r from-blue-400 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
              ${initials}
            </div>
            <div>
              <p class="text-white font-medium">${user.name || 'Administrator'}</p>
              <p class="text-blue-200 text-sm">${user.email || 'admin@teetime.com'}</p>
              <div class="flex items-center mt-1">
                <div class="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                <span class="text-blue-300 text-xs">Online</span>
              </div>
            </div>
          </div>
        `;
      }
      
      // Mobile user info
      const mobileUserInfo = document.getElementById('mobileUserInfo');
      if (mobileUserInfo) {
        mobileUserInfo.innerHTML = `
          <div class="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
            <div class="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
              ${initials}
            </div>
            <div>
              <p class="font-medium text-gray-800">${user.name}</p>
              <p class="text-gray-500 text-sm">${user.role}</p>
            </div>
          </div>
        `;
      }
      
      // Mobile logout button
      const mobileLogoutBtn = document.getElementById('mobileLogoutBtn');
      if (mobileLogoutBtn) {
        mobileLogoutBtn.addEventListener('click', (e) => {
          e.preventDefault();
          if (confirm('Yakin ingin logout?')) {
            this.auth.logout();
          }
        });
      }
    }
  }

  // Setup event listeners
  setupEventListeners() {
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Yakin ingin logout?')) {
          this.auth.logout();
        }
      });
    }

    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.loadBookings();
      });
    }

    // Export button
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        this.exportBookings();
      });
    }

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value;
        this.filterBookings();
      });
    }

    // Date filter
    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter) {
      dateFilter.addEventListener('change', (e) => {
        this.selectedDate = e.target.value;
        this.filterBookings();
      });
    }

    // Status filter buttons (diubah sesuai permintaan)
    const statusFilterBtns = document.querySelectorAll('.status-filter-btn');
    statusFilterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        // Remove active class from all buttons
        statusFilterBtns.forEach(b => {
          b.classList.remove('bg-slate-900', 'text-white');
          b.classList.add('bg-slate-100', 'text-slate-700');
        });
        
        // Add active class to clicked button
        e.target.classList.remove('bg-slate-100', 'text-slate-700');
        e.target.classList.add('bg-slate-900', 'text-white');
        
        // Ambil data-status (all, pending, disetujui, ditolak)
        this.selectedStatus = e.target.dataset.status;
        this.filterBookings();
      });
    });

    // Pagination buttons
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (prevPageBtn) {
      prevPageBtn.addEventListener('click', () => {
        if (this.currentPage > 1) {
          this.currentPage--;
          this.renderBookings();
        }
      });
    }
    
    if (nextPageBtn) {
      nextPageBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(this.filteredBookings.length / this.itemsPerPage);
        if (this.currentPage < totalPages) {
          this.currentPage++;
          this.renderBookings();
        }
      });
    }

    // Modal close button
    const modalCloseBtn = document.querySelector('.modal-close');
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', () => {
        this.hideBookingDetailModal();
      });
    }

    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => {
        const mobileMenu = document.getElementById('mobileMenu');
        if (mobileMenu) {
          mobileMenu.classList.toggle('hidden');
        }
      });
    }
  }

  // Sembunyikan loading utama
  hideMainLoading() {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
      loadingElement.style.display = 'none';
    }
  }

  // Load semua bookings (hanya dari endpoint bookings, tidak pakai stats terpisah)
  async loadBookings() {
    try {
      // Tampilkan loading state
      this.showLoadingState();
      
      // Hanya ambil data bookings (tidak perlu stats terpisah karena akan dihitung dari data ini)
      const response = await fetch(`${this.apiBaseUrl}/bookings`, {
        headers: this.auth.getAuthHeader()
      });

      const data = await response.json();
      
      if (data.success) {
        this.bookings = data.data;
        // Hitung statistik dari data booking yang sudah diambil
        this.computeAndUpdateStats(this.bookings);
        this.filterBookings();
        this.showToast('success', 'Data booking berhasil dimuat', '');
      } else {
        this.showToast('error', 'Gagal memuat data booking', data.message);
        this.showEmptyState();
      }
      
      // Update last updated time
      this.updateLastUpdated();
      
    } catch (error) {
      console.error('Error loading bookings:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
      this.showEmptyState();
    }
  }

  // Hitung statistik dari array bookings
  computeAndUpdateStats(bookings) {
    if (!bookings || bookings.length === 0) {
      // Set semua stat ke 0
      const stats = {
        total: 0,
        today: 0,
        pending: 0,
        disetujui: 0
      };
      this.updateStatsUI(stats);
      console.log('Tidak ada booking, semua stat 0');
      return;
    }

    // Ambil tanggal hari ini dalam format YYYY-MM-DD
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    console.log('Tanggal hari ini:', todayStr);
    console.log('Sample booking tanggal:', bookings[0]?.tanggal);
    
    let total = bookings.length;
    let todayCount = 0;
    let pendingCount = 0;
    let disetujuiCount = 0;

    bookings.forEach(booking => {
      // Format tanggal booking - mungkin dari DB formatnya YYYY-MM-DD atau format lain
      let bookingDateStr = booking.tanggal;
      
      // Jika booking.tanggal adalah objek Date atau format ISO, konversi ke YYYY-MM-DD
      if (bookingDateStr) {
        // Jika berupa string dengan format 'YYYY-MM-DD'
        if (bookingDateStr.includes('-')) {
          // Ambil bagian tanggal saja (YYYY-MM-DD)
          bookingDateStr = bookingDateStr.split('T')[0];
        } else {
          // Coba parse sebagai Date
          try {
            const parsedDate = new Date(bookingDateStr);
            if (!isNaN(parsedDate.getTime())) {
              bookingDateStr = parsedDate.toISOString().split('T')[0];
            }
          } catch(e) {
            console.warn('Gagal parse tanggal:', bookingDateStr);
          }
        }
      }
      
      // Debug log untuk 5 booking pertama
      if (bookings.indexOf(booking) < 5) {
        console.log(`Booking ${booking.id}: tanggal=${booking.tanggal}, bookingDateStr=${bookingDateStr}, todayStr=${todayStr}, match=${bookingDateStr === todayStr}`);
      }
      
      // Hitung booking hari ini
      if (bookingDateStr === todayStr) {
        todayCount++;
      }
      
      // Hitung status
      if (booking.status_booking === 'pending') pendingCount++;
      if (booking.status_booking === 'disetujui') disetujuiCount++;
    });

    console.log(`Hasil perhitungan: total=${total}, today=${todayCount}, pending=${pendingCount}, disetujui=${disetujuiCount}`);

    this.updateStatsUI({
      total: total,
      today: todayCount,
      pending: pendingCount,
      disetujui: disetujuiCount
    });
  }

  // Update tampilan statistik cards
  updateStatsUI(stats) {
    // Main stats cards
    const totalEl = document.getElementById('totalBookings');
    if (totalEl) totalEl.textContent = stats.total;
    
    const todayEl = document.getElementById('todayBookings');
    if (todayEl) todayEl.textContent = stats.today;
    
    const pendingEl = document.getElementById('pendingBookings');
    if (pendingEl) pendingEl.textContent = stats.pending;
    
    const confirmedEl = document.getElementById('confirmedBookings');
    if (confirmedEl) confirmedEl.textContent = stats.disetujui;
    
    // Sidebar stats
    const sidebarTotal = document.getElementById('sidebarTotalBookings');
    if (sidebarTotal) sidebarTotal.textContent = stats.total;
    
    const sidebarToday = document.getElementById('sidebarTodayBookings');
    if (sidebarToday) sidebarToday.textContent = stats.today;
    
    const sidebarPending = document.getElementById('sidebarPendingBookings');
    if (sidebarPending) sidebarPending.textContent = stats.pending;
    
    // Badge sidebar
    const badge = document.getElementById('bookingCountBadge');
    if (badge) badge.textContent = stats.total;
  }

  // Filter bookings berdasarkan search, status, dan date
  filterBookings() {
    this.currentPage = 1;
    
    if (!this.bookings || this.bookings.length === 0) {
      this.filteredBookings = [];
      this.renderBookings();
      return;
    }

    this.filteredBookings = this.bookings.filter(booking => {
      // Filter by search term
      const matchesSearch = this.searchTerm === '' || 
        booking.kode_booking?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        booking.user_name?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        booking.user_email?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        booking.id_user?.toString().includes(this.searchTerm);
      
      // Filter by status (nilai status yang digunakan: pending, disetujui, ditolak)
      const matchesStatus = this.selectedStatus === 'all' || 
        booking.status_booking === this.selectedStatus;
      
      // Filter by date
      let matchesDate = true;
      if (this.selectedDate) {
        const bookingDate = new Date(booking.tanggal).toISOString().split('T')[0];
        matchesDate = bookingDate === this.selectedDate;
      }
      
      return matchesSearch && matchesStatus && matchesDate;
    });
    
    this.renderBookings();
  }

  // Render bookings ke table
  renderBookings() {
    const tbody = document.getElementById('bookingsTableBody');
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('bookingsTableContainer');
    const tableFooter = document.getElementById('tableFooter');
    const tableSummary = document.getElementById('tableSummary');
    
    if (!tbody) return;

    // Hide loading state
    if (loadingState) {
      loadingState.classList.add('hidden');
    }

    if (!this.filteredBookings || this.filteredBookings.length === 0) {
      // Show empty state
      if (emptyState) {
        emptyState.classList.remove('hidden');
      }
      if (tableContainer) {
        tableContainer.classList.add('hidden');
      }
      if (tableFooter) {
        tableFooter.classList.add('hidden');
      }
      if (tableSummary) {
        tableSummary.textContent = 'Tidak ada data booking';
      }
      return;
    }

    // Hide empty state, show table
    if (emptyState) {
      emptyState.classList.add('hidden');
    }
    if (tableContainer) {
      tableContainer.classList.remove('hidden');
    }
    if (tableFooter) {
      tableFooter.classList.remove('hidden');
    }

    // Calculate pagination
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    const paginatedBookings = this.filteredBookings.slice(startIndex, endIndex);
    
    // Update table summary
    if (tableSummary) {
      tableSummary.textContent = `Menampilkan ${this.filteredBookings.length} booking`;
    }
    
    // Update pagination controls
    this.updatePaginationControls();

    // Render table rows
    const rows = paginatedBookings.map(booking => {
      // Format tanggal
      const bookingDate = new Date(booking.tanggal);
      const formattedDate = bookingDate.toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      
      // Format waktu
      const timeRange = `${booking.jam_mulai} - ${booking.jam_selesai}`;
      
      // Status booking styling (ubah warna sesuai permintaan)
      let statusClass, statusIcon, statusText;
      switch(booking.status_booking) {
        case 'pending':
          statusClass = 'badge-pending';
          statusIcon = 'clock';
          statusText = 'Pending';
          break;
        case 'disetujui':
          statusClass = 'badge-disetujui';
          statusIcon = 'check-circle';
          statusText = 'Disetujui';
          break;
        case 'ditolak':
          statusClass = 'badge-ditolak';
          statusIcon = 'times-circle';
          statusText = 'Ditolak';
          break;
        default:
          statusClass = 'badge-pending';
          statusIcon = 'question-circle';
          statusText = booking.status_booking || 'Pending';
      }
      
      // Status pembayaran styling
      let paymentClass, paymentIcon, paymentText;
      switch(booking.status_pembayaran) {
        case 'lunas':
          paymentClass = 'badge-lunas';
          paymentIcon = 'check-circle';
          paymentText = 'Lunas';
          break;
        case 'belum_lunas':
          paymentClass = 'badge-belum-lunas';
          paymentIcon = 'clock';
          paymentText = 'Belum Lunas';
          break;
        default:
          paymentClass = 'badge-belum-lunas';
          paymentIcon = 'clock';
          paymentText = booking.status_pembayaran || 'Belum Lunas';
      }
      
      // Format created_at
      const createdAt = new Date(booking.created_at);
      const formattedCreatedAt = createdAt.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      
      return `
        <tr class="table-row-hover">
          <td class="px-6 py-4">
            <div class="font-mono font-medium text-blue-600">${booking.kode_booking || 'N/A'}</div>
            <div class="text-gray-500 text-xs">ID: ${booking.id}</div>
           </td>
          <td class="px-6 py-4">
            <div>
              <p class="font-medium text-gray-800">${booking.user_name || 'Unknown User'}</p>
              <p class="text-gray-500 text-sm">${booking.user_email || 'No email'}</p>
              <div class="text-gray-400 text-xs mt-1">ID: ${booking.id_user}</div>
            </div>
           </td>
          <td class="px-6 py-4">
            <div>
              <p class="font-medium text-gray-800">${formattedDate}</p>
              <p class="text-gray-500 text-sm">${timeRange}</p>
            </div>
           </td>
          <td class="px-6 py-4">
            <span class="px-3 py-1.5 rounded-full text-xs font-medium ${statusClass} inline-flex items-center">
              <i class="fas fa-${statusIcon} mr-1.5"></i>
              ${statusText}
            </span>
           </td>
          <td class="px-6 py-4">
            <span class="px-3 py-1.5 rounded-full text-xs font-medium ${paymentClass} inline-flex items-center">
              <i class="fas fa-${paymentIcon} mr-1.5"></i>
              ${paymentText}
            </span>
           </td>
          <td class="px-6 py-4 text-gray-600">${formattedCreatedAt}</td>
          <td class="px-6 py-4 text-center">
            <button onclick="bookingManagement.showBookingDetail(${booking.id})" 
                    class="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition">
              <i class="fas fa-eye"></i>
            </button>
           </td>
        </tr>
      `;
    }).join('');

    tbody.innerHTML = rows;
  }

  // Update pagination controls
  updatePaginationControls() {
    const totalPages = Math.ceil(this.filteredBookings.length / this.itemsPerPage);
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    const currentPageEl = document.getElementById('currentPage');
    const showingCountEl = document.getElementById('showingCount');
    const totalCountEl = document.getElementById('totalCount');
    
    // Update current page display
    if (currentPageEl) {
      currentPageEl.textContent = this.currentPage;
    }
    
    // Update showing count
    if (showingCountEl && totalCountEl) {
      const startIndex = (this.currentPage - 1) * this.itemsPerPage + 1;
      const endIndex = Math.min(startIndex + this.itemsPerPage - 1, this.filteredBookings.length);
      showingCountEl.textContent = `${startIndex}-${endIndex}`;
      totalCountEl.textContent = this.filteredBookings.length;
    }
    
    // Update button states
    if (prevBtn) {
      prevBtn.disabled = this.currentPage <= 1;
    }
    if (nextBtn) {
      nextBtn.disabled = this.currentPage >= totalPages;
    }
  }

  // Show loading state
  showLoadingState() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('bookingsTableContainer');
    const tableFooter = document.getElementById('tableFooter');
    
    if (loadingState) loadingState.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');
    if (tableContainer) tableContainer.classList.add('hidden');
    if (tableFooter) tableFooter.classList.add('hidden');
  }

  // Show empty state
  showEmptyState() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('bookingsTableContainer');
    const tableFooter = document.getElementById('tableFooter');
    
    if (loadingState) loadingState.classList.add('hidden');
    if (emptyState) emptyState.classList.remove('hidden');
    if (tableContainer) tableContainer.classList.add('hidden');
    if (tableFooter) tableFooter.classList.add('hidden');
  }

  // Show booking detail modal
  async showBookingDetail(bookingId) {
    try {
      const response = await fetch(`${this.apiBaseUrl}/bookings/${bookingId}`, {
        headers: this.auth.getAuthHeader()
      });

      const data = await response.json();
      
      if (data.success) {
        const booking = data.data;
        this.displayBookingDetail(booking);
      } else {
        this.showToast('error', 'Gagal memuat detail booking', data.message);
      }
    } catch (error) {
      console.error('Error loading booking detail:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
    }
  }

  // Display booking detail in modal
  displayBookingDetail(booking) {
    // Format tanggal
    const bookingDate = new Date(booking.tanggal);
    const formattedDate = bookingDate.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    
    // Format waktu
    const timeRange = `${booking.jam_mulai} - ${booking.jam_selesai}`;
    
    // Hitung durasi
    const startTime = booking.jam_mulai.split(':').map(Number);
    const endTime = booking.jam_selesai.split(':').map(Number);
    const durationHours = endTime[0] - startTime[0];
    const durationMinutes = endTime[1] - startTime[1];
    const duration = `${durationHours} jam ${durationMinutes} menit`;
    
    // Status booking styling (sesuai permintaan)
    let statusClass, statusText;
    switch(booking.status_booking) {
      case 'pending':
        statusClass = 'badge-pending';
        statusText = 'Pending';
        break;
      case 'disetujui':
        statusClass = 'badge-disetujui';
        statusText = 'Disetujui';
        break;
      case 'ditolak':
        statusClass = 'badge-ditolak';
        statusText = 'Ditolak';
        break;
      default:
        statusClass = 'badge-pending';
        statusText = booking.status_booking || 'Pending';
    }
    
    // Status pembayaran styling
    let paymentClass, paymentText;
    switch(booking.status_pembayaran) {
      case 'lunas':
        paymentClass = 'badge-lunas';
        paymentText = 'Lunas';
        break;
      case 'belum_lunas':
        paymentClass = 'badge-belum-lunas';
        paymentText = 'Belum Lunas';
        break;
      default:
        paymentClass = 'badge-belum-lunas';
        paymentText = booking.status_pembayaran || 'Belum Lunas';
    }
    
    // Format timestamps
    const createdAt = new Date(booking.created_at);
    const updatedAt = new Date(booking.updated_at || booking.created_at);
    
    const formattedCreatedAt = createdAt.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const formattedUpdatedAt = updatedAt.toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    // Update modal content
    document.getElementById('modalBookingCode').textContent = booking.kode_booking;
    document.getElementById('detailKodeBooking').textContent = booking.kode_booking;
    document.getElementById('detailTanggal').textContent = formattedDate;
    document.getElementById('detailWaktu').textContent = timeRange;
    document.getElementById('detailDurasi').textContent = duration;
    document.getElementById('detailFasilitas').textContent = booking.id_fasilitas;
    document.getElementById('detailUserId').textContent = booking.id_user;
    document.getElementById('detailUserName').textContent = booking.user_name || 'Unknown User';
    document.getElementById('detailUserEmail').textContent = booking.user_email || 'No email';
    document.getElementById('detailCreatedAt').textContent = formattedCreatedAt;
    document.getElementById('detailUpdatedAt').textContent = formattedUpdatedAt;
    
    // Update status badges
    const statusBookingEl = document.getElementById('detailStatusBooking');
    const statusPaymentEl = document.getElementById('detailStatusPembayaran');
    
    statusBookingEl.className = `px-3 py-1 rounded-full text-sm font-medium ${statusClass}`;
    statusBookingEl.textContent = statusText;
    
    statusPaymentEl.className = `px-3 py-1 rounded-full text-sm font-medium ${paymentClass}`;
    statusPaymentEl.textContent = paymentText;
    
    // Update bukti pembayaran
    const buktiPembayaranEl = document.getElementById('detailBuktiPembayaran');
    if (booking.bukti_pembayaran) {
      buktiPembayaranEl.innerHTML = `
        <a href="${booking.bukti_pembayaran}" target="_blank" class="inline-block">
          <img src="${booking.bukti_pembayaran}" alt="Bukti Pembayaran" class="max-w-full h-auto rounded-lg mx-auto">
          <p class="text-blue-600 text-sm mt-2">Klik untuk melihat bukti pembayaran</p>
        </a>
      `;
    } else {
      buktiPembayaranEl.innerHTML = `
        <i class="fas fa-receipt text-4xl text-gray-400 mb-2"></i>
        <p class="text-gray-500 text-sm">Tidak ada bukti pembayaran</p>
      `;
    }
    
    // Show modal
    document.getElementById('bookingDetailModal').classList.remove('hidden');
  }

  // Hide booking detail modal
  hideBookingDetailModal() {
    document.getElementById('bookingDetailModal').classList.add('hidden');
  }

  // Export bookings (simulasi)
  exportBookings() {
    if (this.filteredBookings.length === 0) {
      this.showToast('error', 'Tidak ada data', 'Tidak ada data booking untuk diexport');
      return;
    }
    
    this.showToast('success', 'Export berhasil', `Data ${this.filteredBookings.length} booking siap diunduh`);
    
    // Simulasi download
    setTimeout(() => {
      const dataStr = JSON.stringify(this.filteredBookings, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `bookings_export_${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    }, 1000);
  }

  // Update last updated time
  updateLastUpdated() {
    const lastUpdatedEl = document.getElementById('lastUpdated');
    if (lastUpdatedEl) {
      const now = new Date();
      lastUpdatedEl.textContent = now.toLocaleTimeString('id-ID');
    }
  }

  // Show toast message
  showToast(type, title, message) {
    const toastId = type === 'success' ? 'successToast' : 'errorToast';
    const toast = document.getElementById(toastId);
    const titleEl = document.getElementById(type === 'success' ? 'successMessage' : 'errorMessage');
    const detailEl = document.getElementById(type === 'success' ? '' : 'errorDetail');
    
    if (toast && titleEl) {
      titleEl.textContent = title;
      if (detailEl && message) {
        detailEl.textContent = message;
      }
      
      toast.classList.remove('hidden');
      
      // Auto hide after 5 seconds
      setTimeout(() => {
        toast.classList.add('hidden');
      }, 5000);
    }
  }
}

// Inisialisasi booking management
let bookingManagement;

document.addEventListener('DOMContentLoaded', () => {
  bookingManagement = new BookingManagement();
  window.bookingManagement = bookingManagement; // Export ke global scope
});