class FasilitasManagement {
  constructor() {
    this.auth = window.Auth;
    this.apiBaseUrl = '/api';
    this.fasilitas = [];
    this.filteredFasilitas = [];
    this.currentPage = 1;
    this.itemsPerPage = 10;
    this.searchTerm = '';
    this.selectedStatus = 'all';
    this.selectedJenis = '';
    this.sortBy = 'newest';
    this.init();
  }

  init() {
    console.log('FasilitasManagement init');
    if (!this.auth.getToken()) {
      window.location.href = '/login';
      return;
    }
    setTimeout(() => this.hideMainLoading(), 500);
    this.displayUserInfo();
    this.setupEventListeners();
    this.loadFasilitas();
  }

  displayUserInfo() {
    const user = this.auth.getUser();
    if (user) {
      const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'AD';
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
    }
  }

  setupEventListeners() {
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); if (confirm('Yakin ingin logout?')) this.auth.logout(); });

    // Add buttons
    const addBtn = document.getElementById('addFasilitasBtn');
    if (addBtn) addBtn.addEventListener('click', () => this.showAddFasilitasModal());
    const addFirstBtn = document.getElementById('addFirstFasilitasBtn');
    if (addFirstBtn) addFirstBtn.addEventListener('click', () => this.showAddFasilitasModal());

    // Refresh
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', () => this.loadFasilitas());

    // Search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.addEventListener('input', (e) => { this.searchTerm = e.target.value; this.filterFasilitas(); });

    // Status filter
    const statusBtns = document.querySelectorAll('.status-filter-btn');
    statusBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        statusBtns.forEach(b => { b.classList.remove('bg-blue-600', 'text-white'); b.classList.add('bg-gray-100', 'text-gray-800'); });
        e.target.classList.remove('bg-gray-100', 'text-gray-800');
        e.target.classList.add('bg-blue-600', 'text-white');
        this.selectedStatus = e.target.dataset.status;
        this.filterFasilitas();
      });
    });

    // Jenis filter
    const jenisFilter = document.getElementById('jenisFilter');
    if (jenisFilter) jenisFilter.addEventListener('change', (e) => { this.selectedJenis = e.target.value; this.filterFasilitas(); });

    // Sort filter
    const sortFilter = document.getElementById('sortFilter');
    if (sortFilter) sortFilter.addEventListener('change', (e) => { this.sortBy = e.target.value; this.filterFasilitas(); });

    // Modal close
    document.querySelectorAll('.modal-close, .cancel-btn').forEach(btn => btn.addEventListener('click', () => this.hideAllModals()));

    // Add form submit
    const addForm = document.getElementById('addFasilitasForm');
    if (addForm) addForm.addEventListener('submit', (e) => { e.preventDefault(); this.createFasilitas(); });

    // Edit form submit
    const editForm = document.getElementById('editFasilitasForm');
    if (editForm) editForm.addEventListener('submit', (e) => { e.preventDefault(); this.updateFasilitas(); });

    // Confirm delete
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', () => {
      const id = confirmDeleteBtn.dataset.fasilitasId;
      if (id) this.deleteFasilitas(id);
    });
  }

  hideMainLoading() {
    const loading = document.getElementById('loading');
    if (loading) loading.style.display = 'none';
  }

  async loadFasilitas() {
    try {
      this.showLoadingState();
      const token = this.auth.getToken();
      // Ambil semua fasilitas termasuk yang nonaktif
      const response = await fetch(`${this.apiBaseUrl}/fasilitas?includeInactive=true`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      console.log('Load fasilitas response:', data); // debug

      if (data.success && data.data) {
        this.fasilitas = data.data;
        this.computeAndUpdateStats(this.fasilitas);
        this.filterFasilitas();
        this.showToast('success', 'Data fasilitas berhasil dimuat', '');
      } else {
        this.showToast('error', 'Gagal memuat data', data.message || 'Unknown error');
        this.showEmptyState();
      }
      this.updateLastUpdated();
    } catch (error) {
      console.error('Error loading fasilitas:', error);
      this.showToast('error', 'Koneksi gagal', 'Periksa koneksi internet Anda');
      this.showEmptyState();
    }
  }

  computeAndUpdateStats(fasilitas) {
    if (!fasilitas || fasilitas.length === 0) {
      this.updateStatsUI({ total: 0, active: 0, hole18: 0, avgHarga: 0 });
      return;
    }
    const total = fasilitas.length;
    const active = fasilitas.filter(f => f.status === 'active').length;
    const hole18 = fasilitas.filter(f => f.jenis === '18 hole').length;
    const totalHarga = fasilitas.reduce((sum, f) => sum + (f.harga_per_jam || 0), 0);
    const avgHarga = total > 0 ? totalHarga / total : 0;
    this.updateStatsUI({ total, active, hole18, avgHarga });
  }

  updateStatsUI(stats) {
    const avgFormatted = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(stats.avgHarga);
    const elements = {
      'totalFasilitas': stats.total,
      'activeFasilitas': stats.active,
      'hole18Count': stats.hole18,
      'avgHarga': avgFormatted,
      'sidebarTotalFasilitas': stats.total,
      'sidebarActiveFasilitas': stats.active,
      'sidebarHole18': stats.hole18
    };
    for (const [id, value] of Object.entries(elements)) {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    }
    const badge = document.getElementById('fasilitasCountBadge');
    if (badge) badge.textContent = stats.total;
  }

  filterFasilitas() {
    this.currentPage = 1;
    if (!this.fasilitas.length) {
      this.filteredFasilitas = [];
      this.renderFasilitas();
      return;
    }
    this.filteredFasilitas = this.fasilitas.filter(f => {
      const matchSearch = this.searchTerm === '' ||
        f.nama_lapangan.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        f.jenis.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        (f.deskripsi && f.deskripsi.toLowerCase().includes(this.searchTerm.toLowerCase()));
      const matchStatus = this.selectedStatus === 'all' || f.status === this.selectedStatus;
      const matchJenis = this.selectedJenis === '' || f.jenis === this.selectedJenis;
      return matchSearch && matchStatus && matchJenis;
    });
    this.sortFasilitas();
    this.renderFasilitas();
  }

  sortFasilitas() {
    const sort = this.sortBy;
    const data = this.filteredFasilitas;
    if (sort === 'newest') data.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    else if (sort === 'oldest') data.sort((a,b) => new Date(a.created_at) - new Date(b.created_at));
    else if (sort === 'name_asc') data.sort((a,b) => a.nama_lapangan.localeCompare(b.nama_lapangan));
    else if (sort === 'name_desc') data.sort((a,b) => b.nama_lapangan.localeCompare(a.nama_lapangan));
    else if (sort === 'price_asc') data.sort((a,b) => a.harga_per_jam - b.harga_per_jam);
    else if (sort === 'price_desc') data.sort((a,b) => b.harga_per_jam - a.harga_per_jam);
  }

  renderFasilitas() {
    const tbody = document.getElementById('fasilitasTableBody');
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('fasilitasTableContainer');
    const tableSummary = document.getElementById('tableSummary');

    if (!tbody) return;
    if (loadingState) loadingState.classList.add('hidden');

    if (this.filteredFasilitas.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      if (tableContainer) tableContainer.classList.add('hidden');
      if (tableSummary) tableSummary.textContent = 'Tidak ada data fasilitas';
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');
    if (tableContainer) tableContainer.classList.remove('hidden');
    if (tableSummary) tableSummary.textContent = `Menampilkan ${this.filteredFasilitas.length} fasilitas`;

    // Pagination sederhana (tampilkan semua)
    const rows = this.filteredFasilitas.map(f => {
      const harga = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(f.harga_per_jam);
      const createdAt = new Date(f.created_at);
      const formattedDate = createdAt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      const statusClass = f.status === 'active' ? 'badge-active' : 'badge-inactive';
      const statusText = f.status === 'active' ? 'Aktif' : 'Nonaktif';
      const statusIcon = f.status === 'active' ? 'check-circle' : 'times-circle';

      let jenisClass, jenisIcon;
      switch(f.jenis) {
        case '18 hole': jenisClass = 'badge-18hole'; jenisIcon = 'golf-ball'; break;
        case '9 hole': jenisClass = 'badge-9hole'; jenisIcon = 'golf-ball'; break;
        case 'driving range': jenisClass = 'badge-driving'; jenisIcon = 'bullseye'; break;
        default: jenisClass = 'badge-9hole'; jenisIcon = 'golf-ball';
      }

      return `
        <tr class="table-row-hover">
          <td class="px-6 py-4">
            <div class="flex items-center">
              <div class="w-10 h-10 bg-gradient-to-r from-blue-400 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold mr-4">
                <i class="fas fa-flag"></i>
              </div>
              <div>
                <p class="font-medium text-gray-800">${this.escapeHtml(f.nama_lapangan)}</p>
                <p class="text-gray-500 text-sm">ID: ${f.id}</p>
              </div>
            </div>
            </td>
          <td class="px-6 py-4">
            <span class="px-3 py-1.5 rounded-full text-xs font-medium ${jenisClass} inline-flex items-center">
              <i class="fas fa-${jenisIcon} mr-1.5"></i> ${f.jenis}
            </span>
          </td>
          <td class="px-6 py-4 font-medium text-gray-800">${harga}</td>
          <td class="px-6 py-4">
            <span class="px-3 py-1.5 rounded-full text-xs font-medium ${statusClass} inline-flex items-center">
              <i class="fas fa-${statusIcon} mr-1.5"></i> ${statusText}
            </span>
          </td>
          <td class="px-6 py-4 text-gray-600">${formattedDate}</td>
          <td class="px-6 py-4 text-right">
            <div class="flex justify-end space-x-2">
              <button onclick="fasilitasManagement.editFasilitas(${f.id})" 
                      class="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition">
                <i class="fas fa-edit"></i>
              </button>
              <button onclick="fasilitasManagement.confirmDelete(${f.id})" 
                      class="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    tbody.innerHTML = rows;
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  }

  showLoadingState() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('fasilitasTableContainer');
    if (loadingState) loadingState.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');
    if (tableContainer) tableContainer.classList.add('hidden');
  }

  showEmptyState() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('fasilitasTableContainer');
    if (loadingState) loadingState.classList.add('hidden');
    if (emptyState) emptyState.classList.remove('hidden');
    if (tableContainer) tableContainer.classList.add('hidden');
  }

  showAddFasilitasModal() {
    const modal = document.getElementById('addFasilitasModal');
    if (modal) {
      modal.classList.remove('hidden');
      document.getElementById('addFasilitasForm').reset();
    }
  }

  async editFasilitas(id) {
    try {
      const token = this.auth.getToken();
      const response = await fetch(`${this.apiBaseUrl}/fasilitas/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        const f = data.data;
        document.getElementById('editFasilitasId').value = f.id;
        document.getElementById('editNamaLapangan').value = f.nama_lapangan;
        document.getElementById('editJenis').value = f.jenis;
        document.getElementById('editHargaPerJam').value = f.harga_per_jam;
        document.getElementById('editDeskripsi').value = f.deskripsi || '';
        document.getElementById('editGambar').value = f.gambar || '';
        // Set status radio
        if (f.status === 'active') {
          document.getElementById('editStatusActive').checked = true;
        } else {
          document.getElementById('editStatusInactive').checked = true;
        }
        document.getElementById('editFasilitasModal').classList.remove('hidden');
      } else {
        this.showToast('error', 'Gagal memuat data', data.message);
      }
    } catch (error) {
      console.error(error);
      this.showToast('error', 'Koneksi gagal', 'Periksa koneksi internet Anda');
    }
  }

  async createFasilitas() {
    const form = document.getElementById('addFasilitasForm');
    const formData = new FormData(form);
    const data = {
      nama_lapangan: formData.get('nama_lapangan').trim(),
      jenis: formData.get('jenis'),
      harga_per_jam: parseFloat(formData.get('harga_per_jam')),
      deskripsi: (formData.get('deskripsi') || '').trim(),
      gambar: (formData.get('gambar') || '').trim(),
      status: formData.get('status')
    };

    if (!data.nama_lapangan || !data.jenis || isNaN(data.harga_per_jam) || data.harga_per_jam <= 0) {
      this.showToast('error', 'Validasi gagal', 'Nama, jenis, dan harga (positif) harus diisi');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const btnText = document.getElementById('addButtonText');
    const btnLoading = document.getElementById('addButtonLoading');
    if (btnText) btnText.textContent = 'Menyimpan...';
    if (btnLoading) btnLoading.classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const token = this.auth.getToken();
      const response = await fetch(`${this.apiBaseUrl}/fasilitas`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (result.success) {
        this.hideAllModals();
        this.showToast('success', 'Fasilitas berhasil dibuat', '');
        this.loadFasilitas();
        form.reset();
      } else {
        this.showToast('error', 'Gagal membuat', result.message);
      }
    } catch (error) {
      console.error(error);
      this.showToast('error', 'Koneksi gagal', 'Periksa koneksi internet Anda');
    } finally {
      if (btnText) btnText.textContent = 'Simpan Fasilitas';
      if (btnLoading) btnLoading.classList.add('hidden');
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async updateFasilitas() {
    const id = document.getElementById('editFasilitasId').value;
    const data = {
      nama_lapangan: document.getElementById('editNamaLapangan').value.trim(),
      jenis: document.getElementById('editJenis').value,
      harga_per_jam: parseFloat(document.getElementById('editHargaPerJam').value),
      deskripsi: (document.getElementById('editDeskripsi').value || '').trim(),
      gambar: (document.getElementById('editGambar').value || '').trim(),
      status: document.querySelector('input[name="status"]:checked')?.value || 'active'
    };

    if (!data.nama_lapangan || !data.jenis || isNaN(data.harga_per_jam) || data.harga_per_jam <= 0) {
      this.showToast('error', 'Validasi gagal', 'Nama, jenis, dan harga (positif) harus diisi');
      return;
    }

    const form = document.getElementById('editFasilitasForm');
    const submitBtn = form.querySelector('button[type="submit"]');
    const btnText = document.getElementById('editButtonText');
    const btnLoading = document.getElementById('editButtonLoading');
    if (btnText) btnText.textContent = 'Mengupdate...';
    if (btnLoading) btnLoading.classList.remove('hidden');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const token = this.auth.getToken();
      const response = await fetch(`${this.apiBaseUrl}/fasilitas/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (result.success) {
        this.hideAllModals();
        this.showToast('success', 'Fasilitas berhasil diupdate', '');
        this.loadFasilitas();
      } else {
        this.showToast('error', 'Gagal mengupdate', result.message);
      }
    } catch (error) {
      console.error(error);
      this.showToast('error', 'Koneksi gagal', 'Periksa koneksi internet Anda');
    } finally {
      if (btnText) btnText.textContent = 'Update Fasilitas';
      if (btnLoading) btnLoading.classList.add('hidden');
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  confirmDelete(id) {
    const fasilitas = this.fasilitas.find(f => f.id == id);
    if (!fasilitas) return;
    const modal = document.getElementById('deleteModal');
    const infoDiv = document.getElementById('deleteFasilitasInfo');
    const confirmBtn = document.getElementById('confirmDeleteBtn');
    if (modal && infoDiv && confirmBtn) {
      const harga = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(fasilitas.harga_per_jam);
      infoDiv.innerHTML = `
        <div class="flex items-center">
          <div class="w-12 h-12 bg-gradient-to-r from-red-400 to-red-600 rounded-xl flex items-center justify-center text-white font-bold mr-4">
            <i class="fas fa-flag"></i>
          </div>
          <div>
            <p class="font-medium text-gray-800">${this.escapeHtml(fasilitas.nama_lapangan)}</p>
            <p class="text-gray-500 text-sm">${fasilitas.jenis} • ${harga}</p>
            <p class="text-red-600 text-xs mt-1"><i class="fas fa-exclamation-circle mr-1"></i>Semua data booking terkait akan kehilangan referensi</p>
          </div>
        </div>
      `;
      confirmBtn.dataset.fasilitasId = id;
      modal.classList.remove('hidden');
    }
  }

  async deleteFasilitas(id) {
    const deleteBtn = document.getElementById('confirmDeleteBtn');
    const originalText = deleteBtn.innerHTML;
    deleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Menghapus...';
    deleteBtn.disabled = true;

    try {
      const token = this.auth.getToken();
      const response = await fetch(`${this.apiBaseUrl}/fasilitas/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        this.hideAllModals();
        this.showToast('success', 'Fasilitas berhasil dihapus', '');
        this.loadFasilitas();
      } else {
        this.showToast('error', 'Gagal menghapus', result.message);
      }
    } catch (error) {
      console.error(error);
      this.showToast('error', 'Koneksi gagal', 'Periksa koneksi internet Anda');
    } finally {
      deleteBtn.innerHTML = originalText;
      deleteBtn.disabled = false;
    }
  }

  hideAllModals() {
    document.querySelectorAll('[id$="Modal"]').forEach(modal => modal.classList.add('hidden'));
  }

  updateLastUpdated() {
    const el = document.getElementById('lastUpdated');
    if (el) el.textContent = new Date().toLocaleTimeString('id-ID');
  }

  showToast(type, title, message) {
    const toastId = type === 'success' ? 'successToast' : 'errorToast';
    const toast = document.getElementById(toastId);
    const titleEl = document.getElementById(type === 'success' ? 'successMessage' : 'errorMessage');
    const detailEl = document.getElementById(type === 'success' ? '' : 'errorDetail');
    if (toast && titleEl) {
      titleEl.textContent = title;
      if (detailEl && message) detailEl.textContent = message;
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 5000);
    }
  }
}

// Inisialisasi
let fasilitasManagement;
document.addEventListener('DOMContentLoaded', () => {
  fasilitasManagement = new FasilitasManagement();
  window.fasilitasManagement = fasilitasManagement;
});