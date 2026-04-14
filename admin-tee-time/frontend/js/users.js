class UserManagement {
  constructor() {
    this.auth = window.Auth;
    this.apiBaseUrl = '/api';
    this.users = [];
    this.filteredUsers = [];
    this.currentPage = 1;
    this.itemsPerPage = 10;
    this.searchTerm = '';
    this.selectedRole = '';
    this.init();
  }

  init() {
    console.log('UserManagement init');
    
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
    
    // Load data users
    this.loadUsers();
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

    // Add user button
    const addUserBtn = document.getElementById('addUserBtn');
    if (addUserBtn) {
      addUserBtn.addEventListener('click', () => {
        this.showAddUserModal();
      });
    }

    // Add first user button
    const addFirstUserBtn = document.getElementById('addFirstUserBtn');
    if (addFirstUserBtn) {
      addFirstUserBtn.addEventListener('click', () => {
        this.showAddUserModal();
      });
    }

    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.loadUsers();
      });
    }

    // Modal close buttons
    const modalCloseBtns = document.querySelectorAll('.modal-close, .cancel-btn');
    modalCloseBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.hideAllModals();
      });
    });

    // Overlay click to close modal
    const modalOverlays = document.querySelectorAll('.modal-overlay');
    modalOverlays.forEach(overlay => {
      overlay.addEventListener('click', () => {
        this.hideAllModals();
      });
    });

    // Add user form submit
    const addUserForm = document.getElementById('addUserForm');
    if (addUserForm) {
      addUserForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.createUser();
      });
    }

    // Edit user form submit
    const editUserForm = document.getElementById('editUserForm');
    if (editUserForm) {
      editUserForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.updateUser();
      });
    }

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value;
        this.filterUsers();
      });
    }

    // Role filter
    const roleFilter = document.getElementById('roleFilter');
    if (roleFilter) {
      roleFilter.addEventListener('change', (e) => {
        this.selectedRole = e.target.value;
        this.filterUsers();
      });
    }

    // Pagination buttons
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (prevPageBtn) {
      prevPageBtn.addEventListener('click', () => {
        if (this.currentPage > 1) {
          this.currentPage--;
          this.renderUsers();
        }
      });
    }
    
    if (nextPageBtn) {
      nextPageBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(this.filteredUsers.length / this.itemsPerPage);
        if (this.currentPage < totalPages) {
          this.currentPage++;
          this.renderUsers();
        }
      });
    }

    // Confirm delete button
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    if (confirmDeleteBtn) {
      confirmDeleteBtn.addEventListener('click', () => {
        const userId = confirmDeleteBtn.dataset.userId;
        if (userId) {
          this.deleteUser(userId);
        }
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

  // Load semua users
  async loadUsers() {
    try {
      // Tampilkan loading state
      this.showLoadingState();
      
      const response = await fetch(`${this.apiBaseUrl}/users`, {
        headers: this.auth.getAuthHeader()
      });

      const data = await response.json();
      
      if (data.success) {
        this.users = data.data;
        this.updateUserStats(this.users);
        this.filterUsers();
        this.showToast('success', 'Data users berhasil dimuat', '');
      } else {
        this.showToast('error', 'Gagal memuat data users', data.message);
        this.showEmptyState();
      }
      
      // Update last updated time
      this.updateLastUpdated();
      
    } catch (error) {
      console.error('Error loading users:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
      this.showEmptyState();
    }
  }

  // Update user statistics
  updateUserStats(users) {
    if (!users) return;
    
    const totalUsers = users.length;
    const adminCount = users.filter(u => u.role === 'admin').length;
    const petugasCount = users.filter(u => u.role === 'petugas').length;
    const regularCount = users.filter(u => u.role === 'user').length;
    
    // Update counter elements
    const elements = {
      'totalUsers': totalUsers,
      'sidebarTotalUsers': totalUsers,
      'adminCount': adminCount,
      'sidebarAdminCount': adminCount,
      'petugasCount': petugasCount,
      'regularCount': regularCount
    };
    
    Object.keys(elements).forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = elements[id];
      }
    });
    
    // Update badge in sidebar
    const userCountBadge = document.getElementById('userCountBadge');
    if (userCountBadge) {
      userCountBadge.textContent = totalUsers;
    }
  }

  // Filter users berdasarkan search dan role
  filterUsers() {
    this.currentPage = 1;
    
    if (!this.users || this.users.length === 0) {
      this.filteredUsers = [];
      this.renderUsers();
      return;
    }

    this.filteredUsers = this.users.filter(user => {
      // Filter by search term
      const matchesSearch = this.searchTerm === '' || 
        user.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      // Filter by role
      const matchesRole = this.selectedRole === '' || user.role === this.selectedRole;
      
      return matchesSearch && matchesRole;
    });
    
    // Update search count
    const searchCount = document.getElementById('searchCount');
    if (searchCount) {
      searchCount.textContent = `${this.filteredUsers.length} users`;
    }
    
    this.renderUsers();
  }

  // Render users ke table
  renderUsers() {
    const tbody = document.getElementById('usersTableBody');
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const tableContainer = document.getElementById('usersTableContainer');
    const tableFooter = document.getElementById('tableFooter');
    const tableSummary = document.getElementById('tableSummary');
    
    if (!tbody) return;

    // Hide loading state
    if (loadingState) {
      loadingState.classList.add('hidden');
    }

    if (!this.filteredUsers || this.filteredUsers.length === 0) {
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
        tableSummary.textContent = 'Tidak ada data users';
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
    const paginatedUsers = this.filteredUsers.slice(startIndex, endIndex);
    
    // Update table summary
    if (tableSummary) {
      tableSummary.textContent = `Menampilkan ${this.filteredUsers.length} user${this.filteredUsers.length > 1 ? 's' : ''}`;
    }
    
    // Update pagination controls
    this.updatePaginationControls();

    // Render table rows
    const rows = paginatedUsers.map(user => {
      const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'U';
      const joinDate = new Date(user.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      
      // Role badge styling
      let roleClass, roleIcon;
      switch(user.role) {
        case 'admin':
          roleClass = 'badge-admin';
          roleIcon = 'crown';
          break;
        case 'petugas':
          roleClass = 'badge-petugas';
          roleIcon = 'user-shield';
          break;
        default:
          roleClass = 'badge-user';
          roleIcon = 'user';
      }
      
      return `
        <tr class="table-row-hover">
          <td class="px-6 py-4">
            <div class="flex items-center">
              <div class="user-avatar rounded-xl flex items-center justify-center text-white font-bold mr-4">
                ${initials}
              </div>
              <div>
                <p class="font-medium text-gray-800">${user.name || 'Unknown User'}</p>
                <p class="text-gray-500 text-sm">ID: ${user.id}</p>
              </div>
            </div>
          </td>
          <td class="px-6 py-4">
            <span class="px-3 py-1.5 rounded-full text-xs font-medium ${roleClass} inline-flex items-center">
              <i class="fas fa-${roleIcon} mr-1.5"></i>
              ${user.role}
            </span>
          </td>
          <td class="px-6 py-4 text-gray-700">${user.email || 'No email'}</td>
          <td class="px-6 py-4 text-gray-600">${joinDate}</td>
          <td class="px-6 py-4">
            <span class="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
              <i class="fas fa-circle text-[8px] mr-1.5"></i>
              Active
            </span>
          </td>
          <td class="px-6 py-4 text-right">
            <div class="flex justify-end space-x-2">
              <button onclick="userManagement.editUser(${user.id})" 
                      class="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition">
                <i class="fas fa-edit"></i>
              </button>
              <button onclick="userManagement.confirmDelete(${user.id})" 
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

  // Update pagination controls
  updatePaginationControls() {
    const totalPages = Math.ceil(this.filteredUsers.length / this.itemsPerPage);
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
      const endIndex = Math.min(startIndex + this.itemsPerPage - 1, this.filteredUsers.length);
      showingCountEl.textContent = `${startIndex}-${endIndex}`;
      totalCountEl.textContent = this.filteredUsers.length;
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
    const tableContainer = document.getElementById('usersTableContainer');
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
    const tableContainer = document.getElementById('usersTableContainer');
    const tableFooter = document.getElementById('tableFooter');
    
    if (loadingState) loadingState.classList.add('hidden');
    if (emptyState) emptyState.classList.remove('hidden');
    if (tableContainer) tableContainer.classList.add('hidden');
    if (tableFooter) tableFooter.classList.add('hidden');
  }

  // Show add user modal
  showAddUserModal() {
    const modal = document.getElementById('addUserModal');
    if (modal) {
      modal.classList.remove('hidden');
      
      // Reset form
      const form = document.getElementById('addUserForm');
      if (form) {
        form.reset();
        // Set default role to user
        const userRoleRadio = form.querySelector('input[value="user"]');
        if (userRoleRadio) {
          userRoleRadio.checked = true;
        }
      }
    }
  }

  // Show edit user modal
  async editUser(userId) {
    try {
      // Ambil data user
      const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
        headers: this.auth.getAuthHeader()
      });

      const data = await response.json();
      
      if (data.success) {
        const user = data.data;
        const modal = document.getElementById('editUserModal');
        const form = document.getElementById('editUserForm');
        
        if (modal && form) {
          // Isi form dengan data user
          document.getElementById('editUserId').value = user.id;
          document.getElementById('editUserName').value = user.name;
          document.getElementById('editUserEmail').value = user.email;
          
          // Set radio button sesuai role
          const roleRadio = form.querySelector(`input[value="${user.role}"]`);
          if (roleRadio) {
            roleRadio.checked = true;
          }
          
          // Tampilkan modal
          modal.classList.remove('hidden');
        }
      } else {
        this.showToast('error', 'Gagal memuat data user', data.message);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
    }
  }

  // Confirm delete user
  confirmDelete(userId) {
    const user = this.users.find(u => u.id == userId);
    if (!user) return;
    
    const modal = document.getElementById('deleteModal');
    const deleteUserInfo = document.getElementById('deleteUserInfo');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    
    if (modal && deleteUserInfo && confirmDeleteBtn) {
      const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'U';
      
      deleteUserInfo.innerHTML = `
        <div class="flex items-center">
          <div class="w-12 h-12 bg-gradient-to-r from-red-400 to-red-600 rounded-xl flex items-center justify-center text-white font-bold mr-4">
            ${initials}
          </div>
          <div>
            <p class="font-medium text-gray-800">${user.name}</p>
            <p class="text-gray-500 text-sm">${user.email} • ${user.role}</p>
          </div>
        </div>
      `;
      
      confirmDeleteBtn.dataset.userId = userId;
      modal.classList.remove('hidden');
    }
  }

  // Create new user
  async createUser() {
    try {
      const form = document.getElementById('addUserForm');
      const formData = new FormData(form);
      
      const userData = {
        name: formData.get('name'),
        email: formData.get('email'),
        password: formData.get('password'),
        role: formData.get('role')
      };

      // Validasi
      if (!userData.name || !userData.email || !userData.password) {
        this.showToast('error', 'Validasi gagal', 'Semua field harus diisi');
        return;
      }

      if (userData.password.length < 6) {
        this.showToast('error', 'Validasi gagal', 'Password minimal 6 karakter');
        return;
      }

      // Tampilkan loading
      const submitBtn = form.querySelector('button[type="submit"]');
      const buttonText = document.getElementById('addButtonText');
      const buttonLoading = document.getElementById('addButtonLoading');
      
      if (buttonText) buttonText.textContent = 'Menyimpan...';
      if (buttonLoading) buttonLoading.classList.remove('hidden');
      if (submitBtn) submitBtn.disabled = true;

      const response = await fetch(`${this.apiBaseUrl}/users`, {
        method: 'POST',
        headers: this.auth.getAuthHeader(),
        body: JSON.stringify(userData)
      });

      const data = await response.json();

      // Reset button
      if (buttonText) buttonText.textContent = 'Simpan User';
      if (buttonLoading) buttonLoading.classList.add('hidden');
      if (submitBtn) submitBtn.disabled = false;

      if (data.success) {
        // Tutup modal
        this.hideAllModals();
        
        // Tampilkan pesan sukses
        this.showToast('success', 'User berhasil dibuat', 'Data user telah disimpan');
        
        // Reload data users
        this.loadUsers();
        
        // Reset form
        form.reset();
      } else {
        this.showToast('error', 'Gagal membuat user', data.message);
      }
    } catch (error) {
      console.error('Error creating user:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
    }
  }

  // Update user
  async updateUser() {
    try {
      const form = document.getElementById('editUserForm');
      const userId = document.getElementById('editUserId').value;
      
      const userData = {
        name: document.getElementById('editUserName').value,
        email: document.getElementById('editUserEmail').value,
        role: form.querySelector('input[name="role"]:checked')?.value || 'user'
      };

      // Validasi
      if (!userData.name || !userData.email || !userData.role) {
        this.showToast('error', 'Validasi gagal', 'Semua field harus diisi');
        return;
      }

      // Tampilkan loading
      const submitBtn = form.querySelector('button[type="submit"]');
      const buttonText = document.getElementById('editButtonText');
      const buttonLoading = document.getElementById('editButtonLoading');
      
      if (buttonText) buttonText.textContent = 'Mengupdate...';
      if (buttonLoading) buttonLoading.classList.remove('hidden');
      if (submitBtn) submitBtn.disabled = true;

      const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
        method: 'PUT',
        headers: this.auth.getAuthHeader(),
        body: JSON.stringify(userData)
      });

      const data = await response.json();

      // Reset button
      if (buttonText) buttonText.textContent = 'Update User';
      if (buttonLoading) buttonLoading.classList.add('hidden');
      if (submitBtn) submitBtn.disabled = false;

      if (data.success) {
        // Tutup modal
        this.hideAllModals();
        
        // Tampilkan pesan sukses
        this.showToast('success', 'User berhasil diupdate', 'Perubahan telah disimpan');
        
        // Reload data users
        this.loadUsers();
      } else {
        this.showToast('error', 'Gagal mengupdate user', data.message);
      }
    } catch (error) {
      console.error('Error updating user:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
    }
  }

  // Delete user
  async deleteUser(userId) {
    try {
      // Tampilkan loading di delete button
      const deleteBtn = document.getElementById('confirmDeleteBtn');
      const originalText = deleteBtn.innerHTML;
      deleteBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Menghapus...';
      deleteBtn.disabled = true;

      const response = await fetch(`${this.apiBaseUrl}/users/${userId}`, {
        method: 'DELETE',
        headers: this.auth.getAuthHeader()
      });

      const data = await response.json();

      // Reset button
      deleteBtn.innerHTML = originalText;
      deleteBtn.disabled = false;

      if (data.success) {
        // Tutup modal
        this.hideAllModals();
        
        // Tampilkan pesan sukses
        this.showToast('success', 'User berhasil dihapus', 'User telah dihapus dari sistem');
        
        // Reload data users
        this.loadUsers();
      } else {
        this.showToast('error', 'Gagal menghapus user', data.message);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      this.showToast('error', 'Koneksi ke server gagal', 'Periksa koneksi internet Anda');
    }
  }

  // Hide all modals
  hideAllModals() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
      modal.classList.add('hidden');
    });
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

// Inisialisasi user management
let userManagement;

document.addEventListener('DOMContentLoaded', () => {
  userManagement = new UserManagement();
  window.userManagement = userManagement; // Export ke global scope
});