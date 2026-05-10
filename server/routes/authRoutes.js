import express from 'express';
import {
  sendOTP,
  verifyOTP,
  getCurrentUser,
  logout,
  refreshToken,
  updateProfile,
  changeRole,
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateRequest, sendOTPSchema, verifyOTPSchema } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.post('/send-otp', validateRequest(sendOTPSchema), sendOTP);
router.post('/verify-otp', validateRequest(verifyOTPSchema), verifyOTP);

// Protected routes
router.get('/me', protect, getCurrentUser);
router.post('/logout', protect, logout);
router.post('/refresh-token', protect, refreshToken);
router.put('/profile', protect, updateProfile);

// Admin routes
router.post('/change-role', protect, authorize('admin'), changeRole);

export default router;