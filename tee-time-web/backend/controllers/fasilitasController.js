// Controller untuk fasilitas (lapangan golf)
const Fasilitas = require('../models/fasilitasModel');

const fasilitasController = {
    // GET /api/fasilitas - Ambil semua fasilitas
    getAllFasilitas: async (req, res) => {
        try {
            const fasilitas = await Fasilitas.getAll();
            
            return res.json({
                success: true,
                data: fasilitas
            });
        } catch (error) {
            console.error('Error getting fasilitas:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },

    // GET /api/fasilitas/:id - Ambil fasilitas by ID
    getFasilitasById: async (req, res) => {
        try {
            const { id } = req.params;
            
            const fasilitas = await Fasilitas.getById(id);
            
            if (!fasilitas) {
                return res.status(404).json({
                    success: false,
                    message: 'Fasilitas tidak ditemukan'
                });
            }
            
            return res.json({
                success: true,
                data: fasilitas
            });
        } catch (error) {
            console.error('Error getting fasilitas by id:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    },

    // POST /api/fasilitas/check-availability - Cek ketersediaan
    checkAvailability: async (req, res) => {
        try {
            const { id_fasilitas, tanggal, jam_mulai, jam_selesai } = req.body;
            
            // Validasi input
            if (!id_fasilitas || !tanggal || !jam_mulai || !jam_selesai) {
                return res.status(400).json({
                    success: false,
                    message: 'Semua field harus diisi'
                });
            }
            
            // Cek ketersediaan
            const isAvailable = await Fasilitas.checkAvailability(
                id_fasilitas, 
                tanggal, 
                jam_mulai, 
                jam_selesai
            );
            
            return res.json({
                success: true,
                available: isAvailable,
                message: isAvailable ? 'Lapangan tersedia' : 'Lapangan tidak tersedia pada jam tersebut'
            });
        } catch (error) {
            console.error('Error checking availability:', error);
            return res.status(500).json({
                success: false,
                message: 'Terjadi kesalahan server'
            });
        }
    }
};

module.exports = fasilitasController;