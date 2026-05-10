import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminUsers() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.role !== 'admin') {
      router.push('/');
      return;
    }

    // Mock users data - in production, fetch from API
    const mockUsers = [
      {
        _id: '1',
        name: 'Ahmed Ali',
        phone: '+8801700000001',
        email: 'ahmed@example.com',
        role: 'owner',
        trustScore: 85,
        averageRating: 4.8,
        totalReviews: 12,
        isBlocked: false,
        isPhoneVerified: true,
        isEmailVerified: true,
        isNidVerified: false,
        createdAt: '2025-01-10',
      },
      {
        _id: '2',
        name: 'Fatima Khan',
        phone: '+8801700000002',
        email: 'fatima@example.com',
        role: 'tenant',
        trustScore: 72,
        averageRating: 4.2,
        totalReviews: 8,
        isBlocked: false,
        isPhoneVerified: true,
        isEmailVerified: false,
        isNidVerified: true,
        createdAt: '2025-01-15',
      },
    ];

    setUsers(mockUsers);
    setLoading(false);
  }, [token, router]);

  const handleBlockUser = async () => {
    if (!selectedUser) return;

    try {
      // In production, make API call
      // await axios.post(`${API_URL}/admin/user/${selectedUser._id}/block`, ...)
      
      setUsers((prev) =>
        prev.map((user) =>
          user._id === selectedUser._id
            ? { ...user, isBlocked: true, blockReason }
            : user
        )
      );

      setShowBlockModal(false);
      setSelectedUser(null);
      setBlockReason('');
      alert('✅ User blocked successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Error blocking user');
    }
  };

  const handleUnblockUser = async (userId) => {
    try {
      // In production, make API call
      setUsers((prev) =>
        prev.map((user) =>
          user._id === userId
            ? { ...user, isBlocked: false, blockReason: '' }
            : user
        )
      );
      alert('✅ User unblocked successfully!');
    } catch (error) {
      alert(error.response?.data?.message || 'Error unblocking user');
    }
  };

  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.phone.includes(searchQuery) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading users...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/admin/dashboard" className="text-primary font-bold mb-4 inline-block">
          ← Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold mb-8">👥 User Management</h1>

        {/* Search */}
        <div className="mb-8">
          <input
            type="text"
            placeholder="Search by name, phone, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input w-full"
          />
        </div>

        {/* Users Table */}
        <div className="card-md overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4">User</th>
                <th className="text-left py-3 px-4">Role</th>
                <th className="text-left py-3 px-4">Trust Score</th>
                <th className="text-left py-3 px-4">Rating</th>
                <th className="text-left py-3 px-4">Verifications</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user._id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-bold">{user.name}</p>
                      <p className="text-sm text-gray-600">{user.phone}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="badge badge-secondary">
                      {user.role === 'owner' ? '🏠 Owner' : '👤 Tenant'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full"
                          style={{ width: `${user.trustScore}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-bold">{user.trustScore}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-bold">⭐ {user.averageRating}</p>
                      <p className="text-sm text-gray-600">
                        {user.totalReviews} reviews
                      </p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-1 text-sm">
                      <p>{user.isPhoneVerified ? '✅' : '❌'} Phone</p>
                      <p>{user.isEmailVerified ? '✅' : '❌'} Email</p>
                      <p>{user.isNidVerified ? '✅' : '❌'} NID</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {user.isBlocked ? (
                      <span className="badge bg-danger/10 text-danger">
                        🔒 Blocked
                      </span>
                    ) : (
                      <span className="badge badge-success">
                        ✅ Active
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-2">
                      {user.isBlocked ? (
                        <button
                          onClick={() => handleUnblockUser(user._id)}
                          className="btn-outline text-sm py-1 px-2"
                        >
                          🔓 Unblock
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedUser(user);
                            setShowBlockModal(true);
                          }}
                          className="btn-ghost text-sm py-1 px-2 text-danger"
                        >
                          🚫 Block
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Block Modal */}
        {showBlockModal && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="card-lg max-w-md w-full mx-4">
              <h2 className="text-2xl font-bold mb-4">🚫 Block User</h2>

              <div className="mb-4">
                <p className="text-gray-600 mb-4">
                  Block <strong>{selectedUser.name}</strong>?
                </p>

                <textarea
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Reason for blocking..."
                  className="input min-h-24"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleBlockUser}
                  className="btn-danger flex-1"
                >
                  Block User
                </button>

                <button
                  onClick={() => {
                    setShowBlockModal(false);
                    setSelectedUser(null);
                    setBlockReason('');
                  }}
                  className="btn-ghost flex-1"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}