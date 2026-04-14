const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const fasilitasRoutes = require('./routes/fasilitasRoutes');
const logRoutes = require('./routes/logRoutes');

// Initialize express app
const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static('C:/Users/Lenovo ideapad/Documents/tee-time-web/backend/uploads'));
console.log('📁 Static files diserve dari:', path.join(__dirname, 'uploads'));

// ==================== INI YANG PENTING ====================
// Serve static files (HTML, CSS, JS) dari folder frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Route untuk halaman-halaman frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/users', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/users.html'));
});

app.get('/bookings', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/bookings.html'));
});

app.get('/fasilitas', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/fasilitas.html'));
});

app.get('/logs', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/logs.html'));
});

app.get('/logs', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/logs.html'));
});
// =========================================================

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/fasilitas', fasilitasRoutes); 
app.use('/api/logs', logRoutes);


// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Admin Tee Time Backend',
    version: '1.0.0'
  });
});

// 404 handler untuk API
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint tidak ditemukan'
  });
});

// 404 handler untuk halaman - redirect ke login
app.use((req, res) => {
  res.redirect('/login');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan server',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
  🚀 CIHUYYYY!!
  📍 Port: ${PORT}
  🌐 URL: http://localhost:${PORT}
  📅 ${new Date().toLocaleString()}
  `);
});