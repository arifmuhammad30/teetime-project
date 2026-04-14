const isAdmin = (req, res, next) => {
  // Pastikan user memiliki role admin
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Admin access required'
    });
  }
  
  next();
};

module.exports = isAdmin;