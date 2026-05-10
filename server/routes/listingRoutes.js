import express from 'express';
import {
  createListing,
  getAllListings,
  getListingById,
  updateListing,
  deleteListing,
  getUserListings,
  addListingImages,
  getFeaturedListings,
  getSimilarListings,
  toggleFavorite,
  getFavorites,
  isContactUnlocked,
  getOwnerDetails,
} from '../controllers/listingController.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/all', optionalAuth, getAllListings);
router.get('/featured', getFeaturedListings);
router.get('/:id', optionalAuth, getListingById);
router.get('/:id/similar', getSimilarListings);

// Protected routes
router.post('/create', protect, authorize('owner', 'admin'), createListing);
router.put('/:id', protect, updateListing);
router.delete('/:id', protect, deleteListing);
router.get('/user/my-listings', protect, getUserListings);
router.post('/:id/images', protect, addListingImages);
router.post('/:id/favorite', protect, toggleFavorite);
router.get('/user/favorites', protect, getFavorites);

// Monetization routes (Contact Unlock)
router.get('/:listingId/contact/check', protect, isContactUnlocked);
router.get('/:listingId/owner-details', protect, getOwnerDetails);

export default router;