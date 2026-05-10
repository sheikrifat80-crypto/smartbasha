import express from 'express';
import {
  getFilterOptions,
  getAreasByDistrict,
  advancedSearch,
  saveSearch,
  getSavedSearches,
  deleteSavedSearch,
  executeSavedSearch,
  getSearchHistory,
  trackListingView,
  getRecentlyViewed,
  getTrendingSearches,
  getSmartRecommendations,
} from '../controllers/filterController.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/options', getFilterOptions);
router.get('/areas/:district', getAreasByDistrict);
router.get('/search', optionalAuth, advancedSearch);
router.get('/trending', getTrendingSearches);

// Protected routes
router.post('/saved-search', protect, saveSearch);
router.get('/saved-searches', protect, getSavedSearches);
router.delete('/saved-search/:id', protect, deleteSavedSearch);
router.get('/saved-search/:id/execute', protect, executeSavedSearch);
router.get('/history', protect, getSearchHistory);
router.post('/track-view/:listingId', protect, trackListingView);
router.get('/recently-viewed', protect, getRecentlyViewed);
router.get('/recommendations', protect, getSmartRecommendations);

export default router;