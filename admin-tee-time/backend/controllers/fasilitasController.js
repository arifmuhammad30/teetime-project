const FasilitasModel = require('../models/fasilitasModel');
const logActivity = require('../utils/logger');

const fasilitasController = {
  async getAllFasilitas(req, res) {
    try {
      const includeInactive = req.query.includeInactive === 'true';
      const fasilitas = await FasilitasModel.findAll(includeInactive);
      res.json({ success: true, data: fasilitas, count: fasilitas.length });
    } catch (error) {
      console.error('Get fasilitas error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data fasilitas' });
    }
  },

  async getFasilitasById(req, res) {
    try {
      const { id } = req.params;
      const fasilitas = await FasilitasModel.findById(id);
      if (!fasilitas) {
        return res.status(404).json({ success: false, message: 'Fasilitas tidak ditemukan' });
      }
      res.json({ success: true, data: fasilitas });
    } catch (error) {
      console.error('Get fasilitas error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data fasilitas' });
    }
  },

  async createFasilitas(req, res) {
    try {
      const { nama_lapangan, jenis, harga_per_jam, deskripsi, gambar, status } = req.body;

      if (!nama_lapangan || !jenis || !harga_per_jam) {
        return res.status(400).json({ success: false, message: 'Nama lapangan, jenis, dan harga per jam harus diisi' });
      }
      if (isNaN(harga_per_jam) || harga_per_jam <= 0) {
        return res.status(400).json({ success: false, message: 'Harga per jam harus angka positif' });
      }
      const validJenis = ['18 hole', '9 hole', 'driving range'];
      if (!validJenis.includes(jenis)) {
        return res.status(400).json({ success: false, message: 'Jenis lapangan tidak valid. Pilih: 18 hole, 9 hole, atau driving range' });
      }

      const nameExists = await FasilitasModel.nameExists(nama_lapangan);
      if (nameExists) {
        return res.status(400).json({ success: false, message: 'Nama lapangan sudah terdaftar' });
      }

      const fasilitasId = await FasilitasModel.create({
        nama_lapangan,
        jenis,
        harga_per_jam,
        deskripsi: deskripsi || '',
        gambar: gambar || '',
        status: status || 'active'
      });

      const newFasilitas = await FasilitasModel.findById(fasilitasId);

      // ✅ LOG CREATE FASILITAS
      try {
        await logActivity(req, req.user.id, 'admin', 'create_fasilitas', `Tambah lapangan: ${nama_lapangan} (${jenis}) - Rp ${harga_per_jam}`);
      } catch (err) {
        console.error('Gagal simpan log create_fasilitas:', err.message);
      }

      res.status(201).json({
        success: true,
        message: 'Fasilitas berhasil dibuat',
        data: newFasilitas
      });

    } catch (error) {
      console.error('Create fasilitas error:', error);
      res.status(500).json({ success: false, message: 'Gagal membuat fasilitas' });
    }
  },

  async updateFasilitas(req, res) {
    try {
      const { id } = req.params;
      const { nama_lapangan, jenis, harga_per_jam, deskripsi, gambar, status } = req.body;

      if (!nama_lapangan || !jenis || !harga_per_jam) {
        return res.status(400).json({ success: false, message: 'Nama lapangan, jenis, dan harga per jam harus diisi' });
      }
      if (isNaN(harga_per_jam) || harga_per_jam <= 0) {
        return res.status(400).json({ success: false, message: 'Harga per jam harus angka positif' });
      }
      const validJenis = ['18 hole', '9 hole', 'driving range'];
      if (!validJenis.includes(jenis)) {
        return res.status(400).json({ success: false, message: 'Jenis lapangan tidak valid. Pilih: 18 hole, 9 hole, atau driving range' });
      }

      const nameExists = await FasilitasModel.nameExists(nama_lapangan, id);
      if (nameExists) {
        return res.status(400).json({ success: false, message: 'Nama lapangan sudah digunakan oleh fasilitas lain' });
      }

      const updated = await FasilitasModel.update(id, {
        nama_lapangan,
        jenis,
        harga_per_jam,
        deskripsi: deskripsi || '',
        gambar: gambar || '',
        status: status || 'active'
      });

      if (!updated) {
        return res.status(404).json({ success: false, message: 'Fasilitas tidak ditemukan' });
      }

      const updatedFasilitas = await FasilitasModel.findById(id);

      // ✅ LOG UPDATE FASILITAS
      try {
        await logActivity(req, req.user.id, 'admin', 'update_fasilitas', `Update lapangan ID ${id} - ${nama_lapangan}`);
      } catch (err) {
        console.error('Gagal simpan log update_fasilitas:', err.message);
      }

      res.json({
        success: true,
        message: 'Fasilitas berhasil diupdate',
        data: updatedFasilitas
      });

    } catch (error) {
      console.error('Update fasilitas error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengupdate fasilitas' });
    }
  },

  async deleteFasilitas(req, res) {
    try {
      const { id } = req.params;

      const fasilitasToDelete = await FasilitasModel.findById(id);
      if (!fasilitasToDelete) {
        return res.status(404).json({ success: false, message: 'Fasilitas tidak ditemukan' });
      }

      const deleted = await FasilitasModel.delete(id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Fasilitas tidak ditemukan' });
      }

      // ✅ LOG DELETE FASILITAS
      try {
        await logActivity(req, req.user.id, 'admin', 'delete_fasilitas', `Hapus lapangan ID ${id} - ${fasilitasToDelete.nama_lapangan}`);
      } catch (err) {
        console.error('Gagal simpan log delete_fasilitas:', err.message);
      }

      res.json({ success: true, message: 'Fasilitas berhasil dihapus' });

    } catch (error) {
      console.error('Delete fasilitas error:', error);
      res.status(500).json({ success: false, message: 'Gagal menghapus fasilitas' });
    }
  },

  async updateStatusFasilitas(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!status || !['active', 'inactive'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Status tidak valid. Gunakan: active atau inactive' });
      }

      const fasilitas = await FasilitasModel.findById(id);
      if (!fasilitas) {
        return res.status(404).json({ success: false, message: 'Fasilitas tidak ditemukan' });
      }

      const updated = await FasilitasModel.updateStatus(id, status);
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Fasilitas tidak ditemukan' });
      }

      const updatedFasilitas = await FasilitasModel.findById(id);

      // ✅ LOG UPDATE STATUS FASILITAS
      try {
        await logActivity(req, req.user.id, 'admin', 'update_fasilitas', `${status === 'active' ? 'Mengaktifkan' : 'Menonaktifkan'} lapangan ID ${id} - ${fasilitas.nama_lapangan}`);
      } catch (err) {
        console.error('Gagal simpan log update_status_fasilitas:', err.message);
      }

      res.json({
        success: true,
        message: `Fasilitas berhasil di${status === 'active' ? 'aktifkan' : 'nonaktifkan'}`,
        data: updatedFasilitas
      });

    } catch (error) {
      console.error('Update status fasilitas error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengupdate status fasilitas' });
    }
  },

  async getFasilitasStats(req, res) {
    try {
      const stats = await FasilitasModel.getStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Get fasilitas stats error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil statistik fasilitas' });
    }
  },

    async getTotalLapang(req, res) {
    try {
      const stats = await FasilitasModel.getStats();
      res.json({ success: true, data: { total: stats.total_fasilitas } });
    } catch (error) {
      console.error('Get total lapang error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = fasilitasController;