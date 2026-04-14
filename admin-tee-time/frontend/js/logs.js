// logs.js - untuk halaman log aktivitas admin
let currentPage = 1;
const limit = 20;
let totalPages = 1;

// DOM elements
const logTableBody = document.getElementById('logTableBody');
const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const logTableContainer = document.getElementById('logTableContainer');
const paginationContainer = document.getElementById('paginationContainer');
const showingStart = document.getElementById('showingStart');
const showingEnd = document.getElementById('showingEnd');
const totalItemsSpan = document.getElementById('totalItems');
const prevBtn = document.getElementById('prevPage');
const nextBtn = document.getElementById('nextPage');
const pageNumbersSpan = document.getElementById('pageNumbers');
const refreshBtn = document.getElementById('refreshBtn');
const searchBtn = document.getElementById('searchBtn');
const resetBtn = document.getElementById('resetBtn');

// Filter inputs
const filterRole = document.getElementById('filterRole');
const filterAction = document.getElementById('filterAction');
const filterStartDate = document.getElementById('filterStartDate');
const filterEndDate = document.getElementById('filterEndDate');

async function fetchLogs() {
    try {
        loadingState.classList.remove('hidden');
        emptyState.classList.add('hidden');
        logTableContainer.classList.add('hidden');
        paginationContainer.classList.add('hidden');

        const token = localStorage.getItem('admin_token');
        if (!token) {
            throw new Error('Token tidak ditemukan. Silakan login kembali.');
        }

        const params = new URLSearchParams();
        params.append('page', currentPage);
        params.append('limit', limit);
        if (filterRole.value && filterRole.value !== 'all') params.append('role', filterRole.value);
        if (filterAction.value.trim()) params.append('action', filterAction.value.trim());
        if (filterStartDate.value) params.append('start_date', filterStartDate.value);
        if (filterEndDate.value) params.append('end_date', filterEndDate.value);

        const response = await fetch(`/api/logs?${params.toString()}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            throw new Error('Akses ditolak. Silakan login ulang.');
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Gagal mengambil log');

        const logs = data.logs || [];
        const total = data.total || 0;
        totalPages = data.totalPages || 1;
        currentPage = data.page || 1;

        renderLogs(logs);
        updatePagination(total);

        loadingState.classList.add('hidden');
        if (logs.length === 0) {
            emptyState.classList.remove('hidden');
            logTableContainer.classList.add('hidden');
            paginationContainer.classList.add('hidden');
        } else {
            emptyState.classList.add('hidden');
            logTableContainer.classList.remove('hidden');
            paginationContainer.classList.remove('hidden');
        }
    } catch (error) {
        console.error('Fetch logs error:', error);
        loadingState.classList.add('hidden');
        logTableContainer.classList.add('hidden');
        emptyState.classList.remove('hidden');
        emptyState.innerHTML = `<div class="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <i class="fas fa-exclamation-triangle text-rose-500 text-xl"></i>
                                </div>
                                <h3 class="text-slate-700 font-medium mb-1">Gagal Memuat Log</h3>
                                <p class="text-slate-500 text-sm">${error.message}</p>
                                <button onclick="fetchLogs()" class="mt-4 btn-primary">Coba Lagi</button>`;
    }
}

function renderLogs(logs) {
    if (!logTableBody) return;
    logTableBody.innerHTML = '';
    logs.forEach(log => {
        const row = document.createElement('tr');
        row.className = 'log-table-row border-b border-slate-100 hover:bg-slate-50';
        
        const createdAt = new Date(log.created_at);
        const formattedDate = createdAt.toLocaleString('id-ID', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });

        let roleBadgeClass = '';
        let roleIcon = '';
        if (log.role === 'admin') {
            roleBadgeClass = 'badge-admin';
            roleIcon = '<i class="fas fa-crown text-xs mr-1"></i>';
        } else if (log.role === 'petugas') {
            roleBadgeClass = 'badge-petugas';
            roleIcon = '<i class="fas fa-user-shield text-xs mr-1"></i>';
        } else {
            roleBadgeClass = 'badge-user';
            roleIcon = '<i class="fas fa-user text-xs mr-1"></i>';
        }

        const actionText = log.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

        row.innerHTML = `
            <td class="px-6 py-3 text-sm text-slate-600 whitespace-nowrap">${escapeHtml(formattedDate)}</td>
            <td class="px-6 py-3 text-sm font-medium text-slate-800">${escapeHtml(log.user_name || 'Sistem')}</td>
            <td class="px-6 py-3"><span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${roleBadgeClass}">${roleIcon}${log.role}</span></td>
            <td class="px-6 py-3 text-sm text-slate-700">${escapeHtml(actionText)}</td>
            <td class="px-6 py-3 text-sm text-slate-500 max-w-md truncate" title="${escapeHtml(log.details || '')}">${escapeHtml(log.details || '-')}</td>
            <td class="px-6 py-3 text-sm font-mono text-slate-500">${escapeHtml(log.ip_address || '-')}</td>
        `;
        logTableBody.appendChild(row);
    });
}

function updatePagination(total) {
    const start = (currentPage - 1) * limit + 1;
    const end = Math.min(currentPage * limit, total);
    if (showingStart) showingStart.textContent = start;
    if (showingEnd) showingEnd.textContent = end;
    if (totalItemsSpan) totalItemsSpan.textContent = total;

    if (prevBtn) {
        prevBtn.disabled = currentPage <= 1;
        if (currentPage <= 1) prevBtn.classList.add('disabled');
        else prevBtn.classList.remove('disabled');
    }
    if (nextBtn) {
        nextBtn.disabled = currentPage >= totalPages;
        if (currentPage >= totalPages) nextBtn.classList.add('disabled');
        else nextBtn.classList.remove('disabled');
    }

    if (pageNumbersSpan) {
        pageNumbersSpan.innerHTML = '';
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) startPage = Math.max(1, endPage - 4);
        for (let i = startPage; i <= endPage; i++) {
            const btn = document.createElement('button');
            btn.textContent = i;
            btn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
            btn.onclick = () => {
                currentPage = i;
                fetchLogs();
            };
            pageNumbersSpan.appendChild(btn);
        }
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// Event listeners
if (searchBtn) searchBtn.addEventListener('click', () => { currentPage = 1; fetchLogs(); });
if (resetBtn) resetBtn.addEventListener('click', () => {
    filterRole.value = 'all';
    filterAction.value = '';
    filterStartDate.value = '';
    filterEndDate.value = '';
    currentPage = 1;
    fetchLogs();
});
if (refreshBtn) refreshBtn.addEventListener('click', fetchLogs);
if (prevBtn) prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; fetchLogs(); } });
if (nextBtn) nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; fetchLogs(); } });

// Start
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    fetchLogs();
});