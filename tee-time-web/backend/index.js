const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import koneksi database
const { testConnection } = require('./config/db');

// Import routes
const authRoutes = require('./routes/authRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const fasilitasRoutes = require('./routes/fasilitasRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// Inisialisasi Express
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware CORS
app.use(cors({
    origin: ['http://localhost:5500', 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true
}));

// Middleware untuk parsing JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ========== STATIC FILE UNTUK UPLOADS (PINDAHKAN KE SINI) ==========
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// SET PATH YANG BENAR
const projectRoot = path.join(__dirname, '..');
const frontendPath = path.join(projectRoot, 'frontend');

console.log('📂 Frontend path:', frontendPath);
console.log('📁 Static uploads path:', path.join(__dirname, 'uploads'));

// SERVE SEMUA FILE STATIS DENGAN BENAR
app.use(express.static(frontendPath));
app.use('/pages', express.static(path.join(frontendPath, 'pages')));
app.use('/js', express.static(path.join(frontendPath, 'js')));
app.use('/components', express.static(path.join(frontendPath, 'components')));
app.use('/assets', express.static(path.join(frontendPath, 'assets')));

// ROUTE UNTUK HTML PAGES
app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'home.html'));
});

app.get('/home-two', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'home-two.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'register.html'));
});

app.get('/booking', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'booking.html'));
});

app.get('/my-bookings', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'my-bookings.html'));
});

app.get('/payment-instruction', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'payment-instruction.html'));
});

app.get('/galeri', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'galeri.html'));
});

app.get('/tentang', (req, res) => {
    res.sendFile(path.join(frontendPath, 'pages', 'tentang.html'));
});

const { pool } = require('./config/db');

app.get('/api/lapang/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM fasilitas WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lapangan tidak ditemukan' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('❌ Error fetching lapangan:', error);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
  }
});

// Test koneksi database
testConnection();

// API Routes
app.use('/api', authRoutes);
app.use('/api/fasilitas', fasilitasRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/notifications', notificationRoutes);

// API Test Endpoint
app.get('/api/test', (req, res) => {
    res.json({ 
        success: true, 
        message: 'TeeTime API is running!',
        timestamp: new Date().toISOString(),
        endpoints: {
            auth: ['POST /api/login', 'POST /api/register', 'GET /api/profile'],
            fasilitas: ['GET /api/fasilitas', 'GET /api/fasilitas/:id', 'POST /api/fasilitas/check-availability'],
            bookings: ['GET /api/bookings', 'POST /api/bookings', 'GET /api/bookings/:id', 'GET /api/bookings/kode/:kode', 'PUT /api/bookings/:id/confirm-payment', 'DELETE /api/bookings/:id']
        }
    });
});

// Debug endpoint untuk testing
app.get('/api/debug/booking/:kode', async (req, res) => {
    // ... kode debug tetap sama ...
    try {
        const { kode } = req.params;
        console.log('🔍 DEBUG: Searching for booking with kode:', kode);
        
        const { pool } = require('./config/db');
        
        const [bookings] = await pool.query(
            `SELECT b.*, f.nama_lapangan, f.jenis, f.harga_per_jam 
            FROM bookings b 
            LEFT JOIN fasilitas f ON b.id_fasilitas = f.id 
            WHERE b.kode_booking = ?`,
            [kode]
        );
        
        if (bookings.length === 0) {
            const [allBookings] = await pool.query(
                'SELECT kode_booking, id_user, tanggal FROM bookings ORDER BY id DESC LIMIT 10'
            );
            return res.json({
                success: false,
                message: 'Booking tidak ditemukan',
                searched_kode: kode,
                recent_bookings: allBookings
            });
        }
        
        const booking = bookings[0];
        let total_harga = 0;
        let durasi = 0;
        try {
            if (booking.jam_mulai && booking.jam_selesai && booking.harga_per_jam) {
                const start = new Date(`1970-01-01T${booking.jam_mulai}:00`);
                const end = new Date(`1970-01-01T${booking.jam_selesai}:00`);
                durasi = (end - start) / (1000 * 60 * 60);
                total_harga = booking.harga_per_jam * durasi;
            }
        } catch (calcError) {
            console.warn('DEBUG: Error calculating total:', calcError);
        }
        
        return res.json({
            success: true,
            message: 'Booking ditemukan (DEBUG MODE)',
            count: bookings.length,
            data: {
                ...booking,
                durasi: durasi,
                total_harga: total_harga
            }
        });
    } catch (error) {
        console.error('❌ DEBUG endpoint error:', error);
        return res.status(500).json({
            success: false,
            message: 'Debug error: ' + error.message
        });
    }
});

// Test endpoint untuk cek harga
app.get('/api/test-price/:kode', async (req, res) => {
    // ... kode tetap sama ...
    try {
        const { kode } = req.params;
        const { pool } = require('./config/db');
        
        const [bookings] = await pool.query(`
            SELECT 
                b.id,
                b.kode_booking,
                b.id_fasilitas,
                b.jam_mulai,
                b.jam_selesai,
                f.nama_lapangan,
                f.harga_per_jam,
                TIMEDIFF(b.jam_selesai, b.jam_mulai) as durasi_db,
                TIME_TO_SEC(TIMEDIFF(b.jam_selesai, b.jam_mulai)) / 3600 as durasi_jam,
                f.harga_per_jam * TIME_TO_SEC(TIMEDIFF(b.jam_selesai, b.jam_mulai)) / 3600 as total_db
            FROM bookings b
            INNER JOIN fasilitas f ON b.id_fasilitas = f.id
            WHERE b.kode_booking = ?
        `, [kode]);
        
        if (bookings.length === 0) {
            return res.json({ success: false, message: 'Booking not found' });
        }
        
        const booking = bookings[0];
        const start = new Date(`1970-01-01T${booking.jam_mulai}:00`);
        const end = new Date(`1970-01-01T${booking.jam_selesai}:00`);
        const durasi_js = (end - start) / (1000 * 60 * 60);
        const total_js = booking.harga_per_jam * durasi_js;
        
        return res.json({
            success: true,
            booking: {
                kode: booking.kode_booking,
                lapangan: booking.nama_lapangan,
                harga_per_jam: booking.harga_per_jam,
                jam_mulai: booking.jam_mulai,
                jam_selesai: booking.jam_selesai
            },
            calculations: {
                durasi_database: booking.durasi_db,
                durasi_jam: booking.durasi_jam,
                durasi_javascript: durasi_js,
                total_database: booking.total_db,
                total_javascript: total_js
            },
            result: {
                harga_per_jam: `Rp ${booking.harga_per_jam.toLocaleString()}`,
                durasi: `${durasi_js.toFixed(1)} jam`,
                total_harga: `Rp ${total_js.toLocaleString()}`
            }
        });
    } catch (error) {
        console.error('❌ Test price error:', error);
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ==================== MIDDLEWARE AUTHENTICATION ====================
const jwt = require('jsonwebtoken');
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ success: false, message: 'Token tidak valid' });
        req.user = user;
        next();
    });
}

// ==================== ENDPOINT ULASAN ====================
// POST /api/ulasan – menyimpan ulasan
app.post('/api/ulasan', authenticateToken, async (req, res) => {
    try {
        const { lapang_id, rating, komentar } = req.body;
        const user_id = req.user.id;
        if (!lapang_id || !rating || rating < 1 || rating > 5) {
            return res.status(400).json({ success: false, message: 'Data tidak lengkap atau rating tidak valid' });
        }
        // Cek apakah user sudah pernah mengulas lapangan ini (opsional)
        const [existing] = await pool.query('SELECT id FROM ulasan WHERE user_id = ? AND lapang_id = ?', [user_id, lapang_id]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Anda sudah pernah mengulas lapangan ini' });
        }
        const [result] = await pool.query(
            'INSERT INTO ulasan (user_id, lapang_id, rating, komentar) VALUES (?, ?, ?, ?)',
            [user_id, lapang_id, rating, komentar]
        );
        res.json({ success: true, message: 'Ulasan berhasil ditambahkan', id: result.insertId });
    } catch (error) {
        console.error('Error saving review:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
    }
});

// GET /api/ulasan/lapang/:lapang_id – mengambil semua ulasan untuk suatu lapangan
app.get('/api/ulasan/lapang/:lapang_id', async (req, res) => {
    try {
        const { lapang_id } = req.params;
        const [rows] = await pool.query(
            `SELECT u.*, users.name as user_name 
             FROM ulasan u 
             JOIN users ON u.user_id = users.id 
             WHERE u.lapang_id = ? 
             ORDER BY u.created_at DESC`,
            [lapang_id]
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ success: false, message: 'Gagal mengambil ulasan' });
    }
});

// 404 Handler (paling bawah)
const fs = require('fs');
app.use('*', (req, res) => {
    if (req.accepts('html')) {
        const page404 = path.join(frontendPath, 'pages', '404.html');
        if (fs.existsSync(page404)) {
            return res.sendFile(page404);
        }
        return res.status(404).json({ 
            success: false, 
            error: 'Page not found',
            requested_url: req.originalUrl,
            message: 'Halaman yang Anda cari tidak ditemukan.'
        });
    }
    return res.status(404).json({ 
        success: false, 
        error: 'Not Found',
        message: 'Endpoint tidak ditemukan'
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error('❌ Server Error:', err.stack);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Start server
app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚀 MANTAPP TEE TIME BACKEND & BOOKING SYSTEM');
    console.log(`🌐 URL: http://localhost:${PORT}`);
    console.log(`📂 Frontend: ${frontendPath}`);
    console.log('='.repeat(50));
});