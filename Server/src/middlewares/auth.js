const jwt = require('jsonwebtoken');

module.exports = async function(req, res, next) {
    const {refreshToken} = req.cookies;
    if (!refreshToken) return res.status(401).json({ message: 'Not Authorised, Login Again' });

    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        if(decoded.id) {
            req.user = decoded.id;
        } else {
            return res.status(401).json({
                success: false,
                message: "Not Authorised, Login Again",
            });
        }
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
    }
};