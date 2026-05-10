import Notification from '../models/Notification.js';
import User from '../models/User.js';

// Send notification
export const createNotification = async (data) => {
  try {
    const {
      userId,
      type,
      title,
      message,
      relatedListing,
      relatedUser,
      relatedPayment,
      actionUrl,
      sendEmail = false,
      sendSMS = false,
    } = data;

    const notification = new Notification({
      user: userId,
      type,
      title,
      message,
      relatedListing,
      relatedUser,
      relatedPayment,
      actionUrl,
      sentVia: {
        email: sendEmail,
        sms: sendSMS,
        inApp: true,
      },
    });

    await notification.save();

    // Send email if enabled
    if (sendEmail) {
      await sendEmailNotification(userId, title, message);
    }

    // Send SMS if enabled
    if (sendSMS) {
      await sendSMSNotification(userId, message);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

// Send email notification
const sendEmailNotification = async (userId, subject, message) => {
  try {
    const user = await User.findById(userId);
    if (!user || !user.email || !user.notificationPreferences?.emailNotifications) {
      return;
    }

    console.log(`📧 Email sent to ${user.email}: ${subject}`);
    // In production, integrate with email service (SendGrid, AWS SES, etc.)
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

// Send SMS notification
const sendSMSNotification = async (userId, message) => {
  try {
    const user = await User.findById(userId);
    if (!user || !user.notificationPreferences?.smsNotifications) {
      return;
    }

    console.log(`📱 SMS sent to ${user.phone}: ${message}`);
    // In production, integrate with SMS service (Twilio, local provider, etc.)
  } catch (error) {
    console.error('Error sending SMS:', error);
  }
};

// Notification templates
export const notificationTemplates = {
  listingApproved: (listingTitle) => ({
    title: '✅ Your Listing is Live!',
    message: `"${listingTitle}" has been approved and is now visible to everyone.`,
  }),

  listingRejected: (listingTitle, reason) => ({
    title: '❌ Listing Rejected',
    message: `"${listingTitle}" was rejected. Reason: ${reason}`,
  }),

  newMessage: (userName) => ({
    title: '💬 New Message',
    message: `You have a new message from ${userName}`,
  }),

  paymentSuccess: (amount) => ({
    title: '✅ Payment Successful',
    message: `Payment of ৳${amount} received successfully`,
  }),

  contactUnlocked: (userName) => ({
    title: '📱 Contact Unlocked',
    message: `${userName} has unlocked your contact information!`,
  }),

  newReview: (userName, rating) => ({
    title: '⭐ New Review',
    message: `${userName} left you a ${rating} star review`,
  }),

  featuredExpiring: (daysLeft) => ({
    title: '⏰ Featured Listing Expiring',
    message: `Your featured listing expires in ${daysLeft} days. Renew now to stay visible!`,
  }),
};