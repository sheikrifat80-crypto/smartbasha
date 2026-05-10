import express from 'express';
import {
  initiateContactUnlockPayment,
  verifyContactUnlockPayment,
  initiateBookingTokenPayment,
  verifyBookingTokenPayment,
  initiateFeaturedListingPayment,
  verifyFeaturedListingPayment,
  getPaymentHistory,
  getWalletBalance,
  getPricing,
  refundPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Protected routes
router.post('/contact-unlock/initiate', protect, initiateContactUnlockPayment);
router.post('/contact-unlock/verify', protect, verifyContactUnlockPayment);

router.post('/booking-token/initiate', protect, initiateBookingTokenPayment);
router.post('/booking-token/verify', protect, verifyBookingTokenPayment);

router.post('/featured-listing/initiate', protect, initiateFeaturedListingPayment);
router.post('/featured-listing/verify', protect, verifyFeaturedListingPayment);

router.get('/history', protect, getPaymentHistory);
router.get('/wallet', protect, getWalletBalance);
router.get('/pricing', getPricing);

router.post('/refund', protect, refundPayment);

export default router;