import { Server } from 'socket.io';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';

// Store active users
const activeUsers = new Map();

export const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
  });

  // Middleware: Authenticate socket connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return next(new Error('Invalid token'));
      }

      const user = await User.findById(decoded.userId);
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id;
      socket.user = user;
      next();
    } catch (error) {
      console.error('Socket auth error:', error);
      next(new Error('Authentication failed'));
    }
  });

  // Connection event
  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.userId}`);

    // Track active user
    activeUsers.set(socket.userId.toString(), {
      socketId: socket.id,
      userId: socket.userId,
      connectedAt: new Date(),
    });

    // Emit active users count
    io.emit('active-users', activeUsers.size);

    // ============================================
    // CHAT EVENTS
    // ============================================

    // Join chat room
    socket.on('join-chat', async (data) => {
      try {
        const { chatId } = data;
        socket.join(`chat-${chatId}`);
        console.log(`👤 User joined chat: ${chatId}`);

        // Notify other user
        socket.to(`chat-${chatId}`).emit('user-joined', {
          userId: socket.userId,
          message: `User joined the chat`,
        });
      } catch (error) {
        console.error('Join chat error:', error);
        socket.emit('error', { message: 'Error joining chat' });
      }
    });

    // Leave chat room
    socket.on('leave-chat', (data) => {
      try {
        const { chatId } = data;
        socket.leave(`chat-${chatId}`);
        console.log(`👤 User left chat: ${chatId}`);

        socket.to(`chat-${chatId}`).emit('user-left', {
          userId: socket.userId,
          message: 'User left the chat',
        });
      } catch (error) {
        console.error('Leave chat error:', error);
      }
    });

    // Receive and broadcast message
    socket.on('send-message', async (data) => {
      try {
        const { chatId, content, messageType = 'text' } = data;

        // Create message in DB
        const message = new Message({
          chat: chatId,
          sender: socket.userId,
          content,
          messageType,
        });

        await message.save();
        await message.populate('sender', 'name profileImage phone');

        // Update chat
        await Chat.findByIdAndUpdate(chatId, {
          lastMessage: content,
          lastMessageTime: new Date(),
          lastMessageSender: socket.userId,
        });

        // Broadcast to all in chat room
        io.to(`chat-${chatId}`).emit('new-message', {
          _id: message._id,
          chat: chatId,
          sender: message.sender,
          content,
          messageType,
          createdAt: message.createdAt,
        });

        console.log(`💬 Message sent in chat: ${chatId}`);
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Error sending message' });
      }
    });

    // Typing indicator
    socket.on('typing', (data) => {
      try {
        const { chatId } = data;
        socket.to(`chat-${chatId}`).emit('user-typing', {
          userId: socket.userId,
          userName: socket.user.name,
        });
      } catch (error) {
        console.error('Typing error:', error);
      }
    });

    // Stop typing
    socket.on('stop-typing', (data) => {
      try {
        const { chatId } = data;
        socket.to(`chat-${chatId}`).emit('user-stop-typing', {
          userId: socket.userId,
        });
      } catch (error) {
        console.error('Stop typing error:', error);
      }
    });

    // Edit message
    socket.on('edit-message', async (data) => {
      try {
        const { messageId, chatId, newContent } = data;

        const message = await Message.findByIdAndUpdate(
          messageId,
          {
            content: newContent,
            isEdited: true,
            editedAt: new Date(),
          },
          { new: true }
        );

        io.to(`chat-${chatId}`).emit('message-edited', {
          messageId,
          newContent,
          editedAt: message.editedAt,
        });
      } catch (error) {
        console.error('Edit message error:', error);
        socket.emit('error', { message: 'Error editing message' });
      }
    });

    // Delete message
    socket.on('delete-message', async (data) => {
      try {
        const { messageId, chatId } = data;

        await Message.findByIdAndUpdate(messageId, {
          isDeleted: true,
          content: 'This message was deleted',
        });

        io.to(`chat-${chatId}`).emit('message-deleted', {
          messageId,
        });
      } catch (error) {
        console.error('Delete message error:', error);
        socket.emit('error', { message: 'Error deleting message' });
      }
    });

    // ============================================
    // NOTIFICATION EVENTS
    // ============================================

    // Send notification
    socket.on('send-notification', async (data) => {
      try {
        const { recipientId, notification } = data;
        const recipientSocket = activeUsers.get(recipientId.toString());

        if (recipientSocket) {
          io.to(recipientSocket.socketId).emit('notification', {
            ...notification,
            timestamp: new Date(),
          });
        }
      } catch (error) {
        console.error('Notification error:', error);
      }
    });

    // ============================================
    // DISCONNECT EVENT
    // ============================================

    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.userId}`);
      activeUsers.delete(socket.userId.toString());
      io.emit('active-users', activeUsers.size);
    });
  });

  return io;
};

export default initializeSocket;