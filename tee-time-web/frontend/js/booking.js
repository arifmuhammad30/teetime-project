// booking.js - UPDATE VERSION
const API_BASE_URL = 'http://localhost:3000/api';

function initBookingForm() {
    const form = document.getElementById('bookingForm');
    if (!form) return;
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Cek apakah user sudah login
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Silakan login terlebih dahulu!');
            window.location.href = '/login';
            return;
        }
        
        const bookingDate = document.getElementById('bookingDate').value;
        const bookingTime = document.getElementById('bookingTime').value;
        const bookingCourse = document.getElementById('bookingCourse').value;
        
        if (!bookingTime || !bookingCourse) {
            alert('Harap pilih waktu dan lapangan');
            return;
        }
        
        // Validasi: waktu tidak boleh di masa lalu jika tanggal hari ini
        const today = new Date().toISOString().split('T')[0];
        const selectedTime = bookingTime.split(':')[0];
        const nowHour = new Date().getHours();
        
        if (bookingDate === today && parseInt(selectedTime) <= nowHour) {
            alert('Tidak bisa booking untuk waktu yang sudah lewat!');
            return;
        }
        
        const button = document.getElementById('submitBooking');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Memproses...';
        button.disabled = true;
        
        try {
            const response = await fetch(`${API_BASE_URL}/bookings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    booking_date: bookingDate,
                    booking_time: bookingTime,
                    course: bookingCourse,
                    players: 1
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Redirect ke halaman pembayaran
                window.location.href = `/payment.html?booking_id=${data.booking.id}`;
            } else {
                alert('Error: ' + data.message);
            }
        } catch (error) {
            alert('Terjadi kesalahan: ' + error.message);
        } finally {
            button.innerHTML = originalText;
            button.disabled = false;
        }
    });
}


// Fungsi untuk menampilkan modal konfirmasi booking
function showBookingSuccessModal(booking) {
    // Buat modal element
    const modalHTML = `
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div class="bg-white rounded-xl p-8 max-w-md w-full mx-4">
                <div class="text-center mb-6">
                    <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i class="fas fa-check text-3xl text-green-600"></i>
                    </div>
                    <h3 class="text-2xl font-bold text-gray-800 mb-2">Booking Berhasil!</h3>
                    <p class="text-gray-600">Booking Anda telah berhasil dibuat.</p>
                </div>
                
                <div class="bg-green-50 p-6 rounded-lg mb-6">
                    <h4 class="font-bold text-gray-800 mb-3">Detail Booking</h4>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span class="text-gray-600">Booking ID:</span>
                            <span class="font-semibold">#${booking.id}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-gray-600">Tanggal:</span>
                            <span class="font-semibold">${formatDate(booking.booking_date)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-gray-600">Jam:</span>
                            <span class="font-semibold">${booking.booking_time}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-gray-600">Lapangan:</span>
                            <span class="font-semibold">${getCourseName(booking.course)}</span>
                        </div>
                        <div class="flex justify-between text-lg font-bold pt-2 border-t">
                            <span>Total:</span>
                            <span class="text-green-700">Rp ${formatCurrency(booking.total_price)}</span>
                        </div>
                    </div>
                </div>
                
                <div class="flex space-x-4">
                    <button onclick="window.location.href='/booking'" 
                            class="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-3 rounded-lg font-medium transition-colors">
                        Booking Lagi
                    </button>
                    <button onclick="window.location.href='/my-bookings'" 
                            class="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium transition-colors">
                        Lihat Booking Saya
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Tambahkan modal ke body
    const modalDiv = document.createElement('div');
    modalDiv.innerHTML = modalHTML;
    document.body.appendChild(modalDiv);
    
    // Tambahkan style untuk modal
    const style = document.createElement('style');
    style.textContent = `
        .modal-enter { animation: fadeIn 0.3s; }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-20px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
}

// Fungsi helper
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

function formatCurrency(amount) {
    return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getCourseName(courseCode) {
    const courses = {
        'green_valley': 'Green Valley Course',
        'mountain_view': 'Mountain View Course',
        'lakeside': 'Lakeside Course'
    };
    return courses[courseCode] || courseCode;
}

window.initBookingForm = initBookingForm;