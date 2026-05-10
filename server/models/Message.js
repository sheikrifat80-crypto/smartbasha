import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    // Chat & Sender
    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chat',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Content
    messageType: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },
    content: {
      type: String,
      required: true,
    },

    // Media
    mediaUrl: String,
    mediaType: String,

    // Read Status
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,

    // Flags
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: Date,
    isDeleted: {
      type: Boolean,
      default: false,
    },

    // Timestamps
  },
  {
    timestamps: true,
  }
);

// Indexes
messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

export default mongoose.model('Message', messageSchema);