const verifyPetugas = (req, res, next) => {
    if (req.user.role !== 'petugas') {
        return res.status(403).json({
            success: false,
            message: 'Akses ditolak. Hanya untuk petugas.'
        });
    }
    next();
};

module.exports = { verifyPetugas };