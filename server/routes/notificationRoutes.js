import express from 'express';
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Protected routes
router.get('/', protect, getUserNotifications);
router.post('/:notificationId/read', protect, markNotificationAsRead);
router.post('/read-all', protect, markAllNotificationsAsRead);
router.delete('/:notificationId', protect, deleteNotification);

// Preferences
router.get('/preferences', protect, getNotificationPreferences);
router.put('/preferences', protect, updateNotificationPreferences);

export default router;