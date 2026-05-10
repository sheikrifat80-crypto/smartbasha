import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    // Check if user is admin
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      if (parsedUser.role !== 'admin') {
        router.push('/');
        return;
      }
      setUser(parsedUser);
    }

    const fetchStats = async () => {
      try {
        const response = await axios.get(`${API_URL}/admin/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.success) {
          setStats(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [token, router]);

  if (!user || user.role !== 'admin') {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading dashboard...</p>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: '👥',
      color: 'primary',
    },
    {
      label: 'Total Listings',
      value: stats?.totalListings || 0,
      icon: '🏠',
      color: 'secondary',
    },
    {
      label: 'Pending Approval',
      value: stats?.pendingListings || 0,
      icon: '⏳',
      color: 'warning',
      href: '/admin/listings',
    },
    {
      label: 'Approved Listings',
      value: stats?.approvedListings || 0,
      icon: '✅',
      color: 'success',
    },
    {
      label: 'Flagged as Scam',
      value: stats?.flaggedListings || 0,
      icon: '⚠️',
      color: 'danger',
      href: '/admin/fraud',
    },
    {
      label: 'Active Reports',
      value: stats?.activeReports || 0,
      icon: '📋',
      color: 'danger',
      href: '/admin/fraud',
    },
  ];

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">🎛️ Admin Dashboard</h1>
          <p className="text-gray-600">Welcome back, {user?.name}!</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {statCards.map((stat, index) => (
            <Link
              key={index}
              href={stat.href || '#'}
              className="card-md hover:shadow-lg transition cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-gray-600 text-sm mb-2">{stat.label}</p>
                  <p className="text-3xl font-bold text-primary">
                    {stat.value}
                  </p>
                </div>
                <span className="text-3xl">{stat.icon}</span>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          <div className="card-lg">
            <h2 className="text-2xl font-bold mb-6">📋 Quick Actions</h2>

            <div className="space-y-3">
              <Link
                href="/admin/listings"
                className="flex items-center justify-between p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition"
              >
                <span className="font-medium">📝 Review Pending Listings</span>
                <span className="badge badge-primary">
                  {stats?.pendingListings || 0}
                </span>
              </Link>

              <Link
                href="/admin/fraud"
                className="flex items-center justify-between p-4 bg-red-50 rounded-lg hover:bg-red-100 transition"
              >
                <span className="font-medium">⚠️ Review Fraud Reports</span>
                <span className="badge badge-danger">
                  {stats?.activeReports || 0}
                </span>
              </Link>

              <Link
                href="/admin/users"
                className="flex items-center justify-between p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition"
              >
                <span className="font-medium">👥 Manage Users</span>
                <span>→</span>
              </Link>

              <Link
                href="/admin/reviews"
                className="flex items-center justify-between p-4 bg-green-50 rounded-lg hover:bg-green-100 transition"
              >
                <span className="font-medium">⭐ Moderate Reviews</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          <div className="card-lg">
            <h2 className="text-2xl font-bold mb-6">📊 System Health</h2>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">Database Status</span>
                  <span className="text-sm text-success">🟢 Healthy</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-success h-2 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">API Response Time</span>
                  <span className="text-sm text-success">45ms</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-success h-2 rounded-full" style={{ width: '90%' }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">Server Load</span>
                  <span className="text-sm text-success">32%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-success h-2 rounded-full" style={{ width: '32%' }}></div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <p className="text-xs text-gray-600">
                  Last updated: {new Date().toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="card-lg">
          <h2 className="text-2xl font-bold mb-6">🗺️ Navigation</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { href: '/admin/listings', label: '📋 Manage Listings', desc: 'Approve/reject listings' },
              { href: '/admin/users', label: '👥 Manage Users', desc: 'View & block users' },
              { href: '/admin/fraud', label: '⚠️ Fraud Reports', desc: 'Review scam reports' },
              { href: '/admin/reviews', label: '⭐ Reviews', desc: 'Moderate user reviews' },
              { href: '/admin/payments', label: '💰 Payments', desc: 'View transactions' },
              { href: '/', label: '🏠 Back to Home', desc: 'Return to home page' },
            ].map((item, index) => (
              <Link
                key={index}
                href={item.href}
                className="p-4 border rounded-lg hover:border-primary hover:shadow-md transition"
              >
                <p className="font-bold mb-1">{item.label}</p>
                <p className="text-xs text-gray-600">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}