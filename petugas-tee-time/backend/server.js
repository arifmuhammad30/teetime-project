const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();

// Pastikan folder uploads/bukti ada
const uploadDir = path.join(__dirname, 'uploads', 'bukti');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('✅ Folder uploads/bukti dibuat');
}

// Middleware
app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500'],
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files untuk uploads (HARUS SEBELUM ROUTE API)
app.use('/uploads', express.static('C:/Users/Lenovo ideapad/Documents/tee-time-web/backend/uploads'));
console.log('📁 Static files diserve dari:', path.join(__dirname, 'uploads'));

// Test endpoint untuk cek file di folder uploads
app.get('/test-uploads', (req, res) => {
    const buktiDir = path.join(__dirname, 'uploads', 'bukti');
    let files = [];
    if (fs.existsSync(buktiDir)) {
        files = fs.readdirSync(buktiDir).map(f => ({
            name: f,
            url: `http://localhost:${process.env.PORT || 5002}/uploads/bukti/${f}`
        }));
    }
    res.json({
        uploadDir: path.join(__dirname, 'uploads'),
        buktiDir: buktiDir,
        files: files
    });
});

// Routes
const authRoutes = require('./routes/authRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

app.use('/api/petugas/auth', authRoutes);
app.use('/api/petugas', bookingRoutes);

// Frontend statis (jika ada)
app.use(express.static(path.join(__dirname, '../frontend')));

// Root
app.get('/', (req, res) => {
    res.json({ message: 'API TeeTime Petugas', status: 'running' });
});

// 404 handler (paling bawah)
app.use('*', (req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan server' });
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => {
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
});