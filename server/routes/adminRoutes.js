import express from 'express';
import {
  approveListing,
  rejectListing,
  getPendingListings,
  flagListingAsScam,
  blockUser,
  unblockUser,
  getFraudReports,
  resolveFraudReport,
  getDashboardStats,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(protect, authorize('admin'));

// Listing management
router.post('/listing/:id/approve', approveListing);
router.post('/listing/:id/reject', rejectListing);
router.get('/listings/pending', getPendingListings);
router.post('/listing/:id/flag-scam', flagListingAsScam);

// User management
router.post('/user/:userId/block', blockUser);
router.post('/user/:userId/unblock', unblockUser);

// Fraud reports
router.get('/fraud-reports', getFraudReports);
router.put('/fraud-report/:id/resolve', resolveFraudReport);

// Dashboard
router.get('/dashboard/stats', getDashboardStats);

export default router;