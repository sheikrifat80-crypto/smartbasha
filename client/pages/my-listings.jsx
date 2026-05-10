import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function MyListings() {
  const router = useRouter();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pending, approved, rejected

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchListings = async () => {
      try {
        const status = filter !== 'all' ? filter : undefined;
        const response = await axios.get(
          `${API_URL}/listings/user/my-listings?status=${status || ''}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          setListings(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching listings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, [token, router, filter]);

  const handleDelete = async (listingId) => {
    if (!confirm('Are you sure you want to delete this listing?')) return;

    try {
      const response = await axios.delete(
        `${API_URL}/listings/${listingId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        setListings((prev) =>
          prev.filter((listing) => listing._id !== listingId)
        );
        alert('Listing deleted successfully');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error deleting listing');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-warning/10', text: 'text-warning', label: '⏳ Pending' },
      approved: { bg: 'bg-success/10', text: 'text-success', label: '✅ Approved' },
      rejected: { bg: 'bg-danger/10', text: 'text-danger', label: '❌ Rejected' },
      inactive: { bg: 'bg-gray-100', text: 'text-gray-600', label: '🔒 Inactive' },
    };
    return badges[status] || badges.pending;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading your listings...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">📋 My Listings</h1>
          <Link href="/create-listing" className="btn-primary">
            ➕ Create New Listing
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-2 mb-8 overflow-x-auto pb-2">
          {['all', 'pending', 'approved', 'rejected', 'inactive'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`btn px-4 py-2 whitespace-nowrap ${
                filter === status ? 'btn-primary' : 'btn-outline'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {listings.length === 0 ? (
          <div className="card-md text-center py-12">
            <p className="text-2xl mb-4">No listings found 📭</p>
            <Link href="/create-listing" className="btn-primary">
              Create Your First Listing
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map((listing) => {
              const statusBadge = getStatusBadge(listing.status);

              return (
                <div key={listing._id} className="card-md flex gap-4">
                  {/* Image */}
                  <div className="w-32 h-32 bg-gray-300 rounded-lg flex-shrink-0 overflow-hidden">
                    {listing.images && listing.images.length > 0 ? (
                      <img
                        src={listing.images[0].url}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">
                        🏠
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold text-lg">{listing.title}</h3>
                        <p className="text-sm text-gray-600">
                          📍 {listing.location.area}, {listing.location.district}
                        </p>
                      </div>

                      <div className={`badge ${statusBadge.bg} ${statusBadge.text}`}>
                        {statusBadge.label}
                      </div>
                    </div>

                    <div className="flex space-x-4 text-sm mb-3">
                      <span>🛏️ {listing.bedrooms} BHK</span>
                      <span>🚿 {listing.bathrooms} Bath</span>
                      <span>👀 {listing.views} views</span>
                      <span>❤️ {listing.totalFavorites} favorites</span>
                    </div>

                    <p className="font-bold text-primary mb-3">
                      ৳{listing.rentPerMonth.toLocaleString()}/month
                    </p>

                    {listing.rejectionReason && (
                      <div className="bg-danger/10 border border-danger text-danger px-3 py-2 rounded text-sm mb-3">
                        <strong>Rejection Reason:</strong> {listing.rejectionReason}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col space-y-2 justify-center">
                    <Link
                      href={`/listing/${listing._id}`}
                      className="btn-secondary text-center py-2 text-sm"
                    >
                      👁️ View
                    </Link>

                    {listing.status === 'approved' && (
                      <button className="btn-outline text-center py-2 text-sm">
                        ⭐ Featured
                      </button>
                    )}

                    <Link
                      href={`/edit-listing/${listing._id}`}
                      className="btn-outline text-center py-2 text-sm"
                    >
                      ✏️ Edit
                    </Link>

                    <button
                      onClick={() => handleDelete(listing._id)}
                      className="btn-ghost text-center py-2 text-sm text-danger hover:bg-danger/10"
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}