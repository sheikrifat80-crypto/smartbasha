import express from 'express';
import {
  getOrCreateChat,
  getUserChats,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  blockUserInChat,
  getUnreadCount,
  markChatAsRead,
  searchMessages,
} from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// Chat management
router.post('/create', getOrCreateChat);
router.get('/my-chats', getUserChats);
router.post('/:chatId/mark-read', markChatAsRead);

// Messages
router.get('/:chatId/messages', getMessages);
router.post('/:chatId/send', sendMessage);
router.put('/message/:messageId', editMessage);
router.delete('/message/:messageId', deleteMessage);
router.get('/:chatId/search', searchMessages);

// Moderation
router.post('/:chatId/block', blockUserInChat);

// Unread count
router.get('/unread/count', getUnreadCount);

export default router;