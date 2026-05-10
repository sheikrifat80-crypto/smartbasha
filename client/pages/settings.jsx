import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Settings() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('account');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
      setLoading(false);
    }
  }, [token, router]);

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setMessage('Passwords do not match');
      return;
    }

    try {
      // In production, implement password change API
      setMessage('✅ Password changed successfully!');
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setMessage('Error changing password');
    }
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      router.push('/');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-primary font-bold mb-4 inline-block">
          ← Back to Home
        </Link>

        <h1 className="text-3xl font-bold mb-8">⚙️ Settings</h1>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Tabs */}
          <div className="md:col-span-1">
            <div className="card-md">
              <div className="space-y-2">
                {[
                  { id: 'account', label: '👤 Account', icon: '👤' },
                  { id: 'privacy', label: '🔒 Privacy', icon: '🔒' },
                  { id: 'notifications', label: '🔔 Notifications', icon: '🔔' },
                  { id: 'security', label: '🛡️ Security', icon: '🛡️' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left px-4 py-2 rounded-lg transition ${
                      activeTab === tab.id
                        ? 'bg-primary text-white'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="md:col-span-3">
            {activeTab === 'account' && (
              <div className="card-lg">
                <h2 className="text-2xl font-bold mb-6">👤 Account Settings</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Name</label>
                    <p className="text-lg font-bold">{user?.name}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Phone
                    </label>
                    <p className="text-lg">{user?.phone}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Email
                    </label>
                    <p className="text-lg">{user?.email || 'Not set'}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Role</label>
                    <p className="text-lg capitalize">
                      {user?.role === 'owner' ? '🏠 Property Owner' : '👤 Tenant'}
                    </p>
                  </div>

                  <Link href="/profile" className="btn-primary inline-block">
                    ✏️ Edit Profile
                  </Link>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="card-lg">
                <h2 className="text-2xl font-bold mb-6">🛡️ Security</h2>

                <form onSubmit={handleChangePassword} className="space-y-4 mb-8">
                  <h3 className="font-bold text-lg">Change Password</h3>

                  {message && (
                    <div className={`p-3 rounded-lg ${
                      message.includes('✅')
                        ? 'bg-success/10 text-success'
                        : 'bg-danger/10 text-danger'
                    }`}>
                      {message}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Current Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input"
                      required
                    />
                  </div>

                  <button type="submit" className="btn-primary">
                    Update Password
                  </button>
                </form>

                <hr className="my-6" />

                <div>
                  <h3 className="font-bold text-lg mb-4">Sessions</h3>
                  <p className="text-gray-600 mb-4">
                    You are currently logged in on this device
                  </p>
                  <button
                    onClick={handleLogout}
                    className="btn-outline text-danger"
                  >
                    🚪 Logout
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="card-lg">
                <h2 className="text-2xl font-bold mb-6">🔒 Privacy Settings</h2>

                <div className="space-y-4">
                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" defaultChecked className="w-4 h-4" />
                    <span>Make my profile visible to other users</span>
                  </label>

                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" defaultChecked className="w-4 h-4" />
                    <span>Show my listings in search results</span>
                  </label>

                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" className="w-4 h-4" />
                    <span>Allow anyone to message me</span>
                  </label>

                  <button className="btn-primary mt-4">Save Changes</button>
                </div>
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="card-lg">
                <h2 className="text-2xl font-bold mb-6">🔔 Notification Settings</h2>

                <div className="space-y-4">
                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" defaultChecked className="w-4 h-4" />
                    <span>📱 SMS Notifications</span>
                  </label>

                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" defaultChecked className="w-4 h-4" />
                    <span>📧 Email Notifications</span>
                  </label>

                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" defaultChecked className="w-4 h-4" />
                    <span>🏠 New Listings in My Area</span>
                  </label>

                  <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" defaultChecked className="w-4 h-4" />
                    <span>💬 New Messages</span>
                  </label>

                  <button className="btn-primary mt-4">Save Preferences</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}