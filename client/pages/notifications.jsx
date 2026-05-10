import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Notifications() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState({
    smsNotifications: true,
    emailNotifications: true,
    newListings: true,
    messages: true,
  });

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchNotifications = async () => {
      try {
        const response = await axios.get(`${API_URL}/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.success) {
          setNotifications(response.data.data);
          setUnreadCount(response.data.unreadCount);
        }
      } catch (error) {
        console.error('Error fetching notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [token, router]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      const response = await axios.post(
        `${API_URL}/notifications/${notificationId}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((notif) =>
            notif._id === notificationId
              ? { ...notif, isRead: true }
              : notif
          )
        );
        setUnreadCount((prev) => Math.max(prev - 1, 0));
      }
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/notifications/read-all`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, isRead: true }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      const response = await axios.delete(
        `${API_URL}/notifications/${notificationId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setNotifications((prev) =>
          prev.filter((notif) => notif._id !== notificationId)
        );
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      'listing-approved': '✅',
      'listing-rejected': '❌',
      'new-message': '💬',
      'payment-success': '✅',
      'payment-failed': '❌',
      'contact-unlocked': '📱',
      'new-review': '⭐',
      'scam-report': '⚠️',
      'account-blocked': '🔒',
      'featured-expiring': '⏰',
    };
    return icons[type] || '📢';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading notifications...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">🔔 Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>

          <div className="space-y-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="btn-secondary block w-full"
              >
                Mark All as Read
              </button>
            )}

            <button
              onClick={() => setShowPreferences(!showPreferences)}
              className="btn-outline block w-full"
            >
              ⚙️ Preferences
            </button>
          </div>
        </div>

        {/* Preferences Modal */}
        {showPreferences && (
          <div className="card-md mb-8 bg-blue-50 border border-primary">
            <h2 className="font-bold text-lg mb-4">📧 Notification Preferences</h2>

            <div className="space-y-3">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.smsNotifications}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      smsNotifications: e.target.checked,
                    }))
                  }
                  className="w-4 h-4"
                />
                <span>📱 SMS Notifications</span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.emailNotifications}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      emailNotifications: e.target.checked,
                    }))
                  }
                  className="w-4 h-4"
                />
                <span>📧 Email Notifications</span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.newListings}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      newListings: e.target.checked,
                    }))
                  }
                  className="w-4 h-4"
                />
                <span>🏠 New Listings in Your Area</span>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.messages}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      messages: e.target.checked,
                    }))
                  }
                  className="w-4 h-4"
                />
                <span>💬 New Messages</span>
              </label>
            </div>

            <button
              onClick={() => setShowPreferences(false)}
              className="btn-secondary w-full mt-4"
            >
              Save Preferences
            </button>
          </div>
        )}

        {/* Notifications List */}
        {notifications.length === 0 ? (
          <div className="card-md text-center py-12">
            <p className="text-2xl mb-4">📭 No notifications yet</p>
            <p className="text-gray-600">
              Stay tuned for updates about your listings and messages!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`card-md flex gap-4 ${
                  !notification.isRead ? 'bg-blue-50 border-l-4 border-primary' : ''
                }`}
              >
                <div className="text-3xl pt-2">
                  {getNotificationIcon(notification.type)}
                </div>

                <div className="flex-1">
                  <p className="font-bold text-lg">{notification.title}</p>
                  <p className="text-gray-700 mb-2">{notification.message}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-col justify-center gap-2">
                  {notification.actionUrl && (
                    <Link
                      href={notification.actionUrl}
                      className="btn-secondary text-center py-2 text-sm"
                    >
                      View
                    </Link>
                  )}

                  {!notification.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(notification._id)}
                      className="btn-ghost text-sm py-2"
                    >
                      ✓ Read
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteNotification(notification._id)}
                    className="btn-ghost text-sm py-2 text-danger"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}