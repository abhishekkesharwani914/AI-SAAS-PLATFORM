const express = require('express');
const router = express.Router();
const authController = require('../controllers/authcontrollers');
const authMiddleware = require('../middlewares/auth');
const validateUser = require('../middlewares/validate');
const asyncHandler = require('../utils/asyncHandler');

router.post('/register', validateUser, asyncHandler(authController.register));
router.post('/login', validateUser, asyncHandler(authController.login));
router.post('/logout', authMiddleware, asyncHandler(authController.logout));
router.post('/refresh', authMiddleware, asyncHandler(authController.refreshToken));
router.post("/send-reset-password-link", validateUser, asyncHandler(authController.sendResetPasswordLink)); 
router.post("/reset-password", asyncHandler(authController.resetPassword));
router.post('/request-email-verification', validateUser, asyncHandler(authController.requestEmailVerification));
router.post('/verify-email', asyncHandler(authController.verifyEmail));
router.get('/me', authMiddleware, asyncHandler(authController.getProfile));
router.post('/google', asyncHandler(authController.googleAuth));
router.get("/oauth2callback", asyncHandler(authController.googleCallback));

module.exports = router;
