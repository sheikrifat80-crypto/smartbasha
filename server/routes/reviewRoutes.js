import express from 'express';
import {
  createReview,
  getUserReviews,
  getListingReviews,
  markReviewHelpful,
  flagReviewInappropriate,
  approveReview,
  rejectReview,
  getPendingReviews,
  getUserTrustScore,
  getTopRatedUsers,
  getTopRatedListings,
} from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/user/:userId', getUserReviews);
router.get('/listing/:listingId', getListingReviews);
router.get('/trust-score/:userId', getUserTrustScore);
router.get('/top-users', getTopRatedUsers);
router.get('/top-listings', getTopRatedListings);

// Protected routes
router.post('/create', protect, createReview);
router.post('/:reviewId/helpful', protect, markReviewHelpful);
router.post('/:reviewId/flag', protect, flagReviewInappropriate);

// Admin routes
router.post('/:reviewId/approve', protect, authorize('admin'), approveReview);
router.delete('/:reviewId/reject', protect, authorize('admin'), rejectReview);
router.get('/admin/pending', protect, authorize('admin'), getPendingReviews);

export default router;