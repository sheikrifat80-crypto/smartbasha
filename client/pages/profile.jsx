import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    language: 'bn',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchUser = async () => {
      try {
        const response = await axios.get(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.success) {
          setUser(response.data.data);
          setFormData({
            name: response.data.data.name,
            bio: response.data.data.bio || '',
            language: response.data.data.language,
          });
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token, router]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await axios.put(
        `${API_URL}/auth/profile`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        setUser(response.data.data);
        setSuccess('Profile updated successfully!');
        setEditing(false);

        // Update localStorage
        localStorage.setItem('user', JSON.stringify(response.data.data));
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Error updating profile');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">User not found</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-primary font-bold mb-4 inline-block">
          ← Back to Home
        </Link>

        <h1 className="text-3xl font-bold mb-8">👤 My Profile</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Info */}
          <div className="lg:col-span-2">
            <div className="card-lg">
              <div className="flex items-center space-x-6 mb-8">
                <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center text-4xl">
                  👤
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{user.name}</h2>
                  <p className="text-gray-600">{user.phone}</p>
                  <p className="text-sm text-gray-500">{user.email || 'No email'}</p>
                </div>
              </div>

              {error && (
                <div className="bg-danger/10 border border-danger text-danger px-4 py-3 rounded-lg mb-4">
                  {error}
                </div>
              )}

              {success && (
                <div className="bg-success/10 border border-success text-success px-4 py-3 rounded-lg mb-4">
                  {success}
                </div>
              )}

              {editing ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="input"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Bio</label>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleChange}
                      placeholder="Tell us about yourself..."
                      className="input min-h-24"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Language</label>
                    <select
                      name="language"
                      value={formData.language}
                      onChange={handleChange}
                      className="input"
                    >
                      <option value="bn">Bangla</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button type="submit" className="btn-primary">
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="btn-ghost"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600">Role</label>
                    <p className="text-lg capitalize">
                      {user.role === 'owner' ? '🏠 Property Owner' : '👤 Tenant'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600">Bio</label>
                    <p className="text-lg">
                      {user.bio || 'No bio added yet'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-600">Language</label>
                    <p className="text-lg">
                      {user.language === 'bn' ? '🇧🇩 Bangla' : '🇬🇧 English'}
                    </p>
                  </div>

                  <button
                    onClick={() => setEditing(true)}
                    className="btn-primary mt-4"
                  >
                    ✏️ Edit Profile
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Trust & Verification */}
          <div>
            <div className="card-md mb-4">
              <h3 className="font-bold text-lg mb-4">Trust Score</h3>
              <div className="text-center mb-4">
                <p className="text-4xl font-bold text-primary">
                  {user.trustScore}%
                </p>
                <p className="text-gray-600">Trust Score</p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>📊 Reviews:</span>
                  <span className="font-bold">{user.totalReviews}</span>
                </div>
                <div className="flex justify-between">
                  <span>⭐ Rating:</span>
                  <span className="font-bold">{user.averageRating.toFixed(1)}/5</span>
                </div>
              </div>
            </div>

            <div className="card-md">
              <h3 className="font-bold text-lg mb-4">Verification</h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span>📱 Phone</span>
                  <span className={user.isPhoneVerified ? '✅' : '❌'}>
                    {user.isPhoneVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span>📧 Email</span>
                  <span className={user.isEmailVerified ? '✅' : '❌'}>
                    {user.isEmailVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span>🆔 NID</span>
                  <span className={user.isNidVerified ? '✅' : '❌'}>
                    {user.isNidVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}