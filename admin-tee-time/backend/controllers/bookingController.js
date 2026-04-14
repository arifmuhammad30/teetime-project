const BookingModel = require('../models/bookingModel');

const bookingController = {
  async getAllBookings(req, res) {
    try {
      const bookings = await BookingModel.findAll();
      res.json({ success: true, data: bookings, count: bookings.length });
    } catch (error) {
      console.error('Get bookings error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data bookings' });
    }
  },

  async getBookingById(req, res) {
    try {
      const { id } = req.params;
      const booking = await BookingModel.findById(id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
      }
      res.json({ success: true, data: booking });
    } catch (error) {
      console.error('Get booking error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data booking' });
    }
  },

  async getBookingStats(req, res) {
    try {
      const stats = await BookingModel.getStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Get booking stats error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil statistik booking' });
    }
  },

  async getTodayBookings(req, res) {
    try {
      const bookings = await BookingModel.getTodayBookings();
      res.json({ success: true, data: bookings, count: bookings.length });
    } catch (error) {
      console.error('Get today bookings error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data booking hari ini' });
    }
  },

  async getBookingsByStatus(req, res) {
    try {
      const { status } = req.params;
      const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: 'Status booking tidak valid' });
      }
      const bookings = await BookingModel.findByStatus(status);
      res.json({ success: true, data: bookings, count: bookings.length });
    } catch (error) {
      console.error('Get bookings by status error:', error);
      res.status(500).json({ success: false, message: 'Gagal mengambil data booking berdasarkan status' });
    }
  },

  async getActiveBookings(req, res) {
  try {
    const count = await BookingModel.getActiveBookingsCount();
    res.json({ success: true, data: { active: count } });
  } catch (error) {
    console.error('Get active bookings error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
},

async getMonthlyRevenue(req, res) {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const monthly = await BookingModel.getMonthlyRevenue(year);
    res.json({ success: true, data: { year, monthly } });
  } catch (error) {
    console.error('Get monthly revenue error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}
};

module.exports = bookingController;