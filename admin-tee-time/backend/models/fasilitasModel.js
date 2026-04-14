const db = require('../config/db');

const FasilitasModel = {
  // Ambil semua fasilitas dengan status aktif
  async findAll(includeInactive = false) {
    try {
      let query = 'SELECT * FROM fasilitas';
      
      if (!includeInactive) {
        query += ' WHERE status = "active"';
      }
      
      query += ' ORDER BY created_at DESC';
      
      const [rows] = await db.execute(query);
      return rows;
    } catch (error) {
      console.error('Error in findAll fasilitas:', error);
      throw error;
    }
  },

  // Ambil fasilitas berdasarkan ID
  async findById(id) {
    try {
      const [rows] = await db.execute(
        'SELECT * FROM fasilitas WHERE id = ?',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('Error in findById fasilitas:', error);
      throw error;
    }
  },

  // Cek apakah nama fasilitas sudah ada
  async nameExists(name, excludeId = null) {
    try {
      let query = 'SELECT COUNT(*) as count FROM fasilitas WHERE nama_lapangan = ?';
      const params = [name];
      
      if (excludeId) {
        query += ' AND id != ?';
        params.push(excludeId);
      }
      
      const [rows] = await db.execute(query, params);
      return rows[0].count > 0;
    } catch (error) {
      console.error('Error in nameExists fasilitas:', error);
      throw error;
    }
  },

  // Tambah fasilitas baru
  async create(fasilitasData) {
    try {
      const { nama_lapangan, jenis, harga_per_jam, deskripsi, gambar, status } = fasilitasData;
      
      const [result] = await db.execute(
        `INSERT INTO fasilitas 
         (nama_lapangan, jenis, harga_per_jam, deskripsi, gambar, status) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [nama_lapangan, jenis, harga_per_jam, deskripsi || '', gambar || '', status || 'active']
      );
      return result.insertId;
    } catch (error) {
      console.error('Error in create fasilitas:', error);
      throw error;
    }
  },

  // Update fasilitas
  async update(id, fasilitasData) {
    try {
      const { nama_lapangan, jenis, harga_per_jam, deskripsi, gambar, status } = fasilitasData;
      
      const [result] = await db.execute(
        `UPDATE fasilitas 
         SET nama_lapangan = ?, jenis = ?, harga_per_jam = ?, deskripsi = ?, 
             gambar = ?, status = ?, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [nama_lapangan, jenis, harga_per_jam, deskripsi || '', gambar || '', status || 'active', id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error in update fasilitas:', error);
      throw error;
    }
  },

  // Hapus fasilitas
  async delete(id) {
    try {
      const [result] = await db.execute(
        'DELETE FROM fasilitas WHERE id = ?',
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error in delete fasilitas:', error);
      throw error;
    }
  },

  // Update status fasilitas (aktif/nonaktif)
  async updateStatus(id, status) {
    try {
      const [result] = await db.execute(
        'UPDATE fasilitas SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [status, id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error in updateStatus fasilitas:', error);
      throw error;
    }
  },

  // Ambil statistik fasilitas
  async getStats() {
    try {
      const [rows] = await db.execute(`
        SELECT 
          COUNT(*) as total_fasilitas,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
          SUM(CASE WHEN jenis = '18 hole' THEN 1 ELSE 0 END) as hole_18,
          SUM(CASE WHEN jenis = '9 hole' THEN 1 ELSE 0 END) as hole_9,
          SUM(CASE WHEN jenis = 'driving range' THEN 1 ELSE 0 END) as driving_range,
          AVG(harga_per_jam) as avg_harga
        FROM fasilitas
      `);
      return rows[0];
    } catch (error) {
      console.error('Error in getStats fasilitas:', error);
      throw error;
    }
  }
};

module.exports = FasilitasModel;