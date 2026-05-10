import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema(
  {
    // Participants
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },

    // Chat Metadata
    lastMessage: String,
    lastMessageTime: Date,
    lastMessageSender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // Unread Status
    unreadCount: {
      sender1: {
        type: Number,
        default: 0,
      },
      sender2: {
        type: Number,
        default: 0,
      },
    },

    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
    isBanned: {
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
chatSchema.index({ participants: 1 });
chatSchema.index({ listing: 1 });
chatSchema.index({ lastMessageTime: -1 });

export default mongoose.model('Chat', chatSchema);