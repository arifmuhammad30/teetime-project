const db = require('../config/db');

const BookingModel = {
  // Ambil semua booking dengan JOIN ke tabel users
  async findAll() {
    try {
      const [rows] = await db.execute(`
        SELECT 
          b.*,
          u.name as user_name,
          u.email as user_email
        FROM bookings b
        LEFT JOIN users u ON b.id_user = u.id
        ORDER BY b.created_at DESC
      `);
      return rows;
    } catch (error) {
      console.error('Error in findAll bookings:', error);
      throw error;
    }
  },

  // Ambil booking berdasarkan ID
  async findById(id) {
    try {
      const [rows] = await db.execute(`
        SELECT 
          b.*,
          u.name as user_name,
          u.email as user_email
        FROM bookings b
        LEFT JOIN users u ON b.id_user = u.id
        WHERE b.id = ?
      `, [id]);
      return rows[0] || null;
    } catch (error) {
      console.error('Error in findById booking:', error);
      throw error;
    }
  },

  // Ambil booking berdasarkan user ID
  async findByUserId(userId) {
    try {
      const [rows] = await db.execute(`
        SELECT * FROM bookings 
        WHERE id_user = ? 
        ORDER BY created_at DESC
      `, [userId]);
      return rows;
    } catch (error) {
      console.error('Error in findByUserId booking:', error);
      throw error;
    }
  },

  // Ambil booking berdasarkan status
  async findByStatus(status) {
    try {
      const [rows] = await db.execute(`
        SELECT 
          b.*,
          u.name as user_name,
          u.email as user_email
        FROM bookings b
        LEFT JOIN users u ON b.id_user = u.id
        WHERE b.status_booking = ?
        ORDER BY b.created_at DESC
      `, [status]);
      return rows;
    } catch (error) {
      console.error('Error in findByStatus booking:', error);
      throw error;
    }
  },

  // Hitung statistik booking
  async getStats() {
    try {
      const [rows] = await db.execute(`
        SELECT 
          COUNT(*) as total_bookings,
          SUM(CASE WHEN status_booking = 'pending' THEN 1 ELSE 0 END) as pending,
          SUM(CASE WHEN status_booking = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
          SUM(CASE WHEN status_booking = 'completed' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status_booking = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
          SUM(CASE WHEN status_pembayaran = 'paid' THEN 1 ELSE 0 END) as paid,
          SUM(CASE WHEN status_pembayaran = 'pending' THEN 1 ELSE 0 END) as unpaid
        FROM bookings
      `);
      return rows[0];
    } catch (error) {
      console.error('Error in getStats booking:', error);
      throw error;
    }
  },

  // Ambil booking untuk hari ini
  async getTodayBookings() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const [rows] = await db.execute(`
        SELECT 
          b.*,
          u.name as user_name,
          u.email as user_email
        FROM bookings b
        LEFT JOIN users u ON b.id_user = u.id
        WHERE DATE(b.tanggal) = ?
        ORDER BY b.jam_mulai ASC
      `, [today]);
      return rows;
    } catch (error) {
      console.error('Error in getTodayBookings:', error);
      throw error;
    }
  },

  // Di dalam bookingModel.js
async create(bookingData) {
  const { id_user, id_fasilitas, tanggal, jam_mulai, jam_selesai, kode_booking, status_booking, status_pembayaran } = bookingData;
  const [result] = await db.execute(
    `INSERT INTO bookings (id_user, id_fasilitas, tanggal, jam_mulai, jam_selesai, kode_booking, status_booking, status_pembayaran)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id_user, id_fasilitas, tanggal, jam_mulai, jam_selesai, kode_booking, status_booking, status_pembayaran]
  );
  return result.insertId;
},

async updateStatus(id, status_booking, status_pembayaran = null) {
  let query = 'UPDATE bookings SET status_booking = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
  let params = [status_booking, id];
  if (status_pembayaran) {
    query = 'UPDATE bookings SET status_booking = ?, status_pembayaran = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?';
    params = [status_booking, status_pembayaran, id];
  }
  const [result] = await db.execute(query, params);
  return result.affectedRows > 0;
},

// Get active bookings count (today, current time within booking time)
async getActiveBookingsCount() {
  try {
    const [rows] = await db.execute(`
      SELECT COUNT(*) as count 
      FROM bookings 
      WHERE tanggal = CURDATE() 
        AND jam_mulai <= CURTIME() 
        AND jam_selesai > CURTIME()
        AND status_booking = 'disetujui'
    `);
    return rows[0].count;
  } catch (error) {
    console.error('Error getActiveBookingsCount:', error);
    return 0;
  }
},

// Get monthly revenue for a given year (hitung dari harga_per_jam di fasilitas)
async getMonthlyRevenue(year) {
  try {
    const [rows] = await db.execute(`
      SELECT 
        MONTH(b.tanggal) as month,
        SUM(f.harga_per_jam * TIMESTAMPDIFF(HOUR, b.jam_mulai, b.jam_selesai)) as total
      FROM bookings b
      JOIN fasilitas f ON b.id_fasilitas = f.id
      WHERE YEAR(b.tanggal) = ? 
        AND b.status_booking = 'disetujui' 
        AND b.status_pembayaran = 'lunas'
      GROUP BY MONTH(b.tanggal)
      ORDER BY month
    `, [year]);
    
    const monthlyData = Array(12).fill(0);
    rows.forEach(row => {
      monthlyData[row.month - 1] = parseInt(row.total) || 0;
    });
    return monthlyData;
  } catch (error) {
    console.error('Error getMonthlyRevenue:', error);
    return Array(12).fill(0);
  }
}
};

module.exports = BookingModel;