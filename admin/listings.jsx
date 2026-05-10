import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminListings() {
  const router = useRouter();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedListing, setSelectedListing] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });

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

    const fetchListings = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/admin/listings/pending?page=${page}&limit=10`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          setListings(response.data.data);
          setPagination(response.data.pagination);
        }
      } catch (error) {
        console.error('Error fetching listings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, [token, router, page]);

  const handleApprove = async (listingId) => {
    try {
      const response = await axios.post(
        `${API_URL}/admin/listing/${listingId}/approve`,
        { verificationBadge: 'verified' },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setListings((prev) =>
          prev.filter((listing) => listing._id !== listingId)
        );
        alert('✅ Listing approved successfully!');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error approving listing');
    }
  };

  const handleReject = async () => {
    if (!selectedListing) return;

    try {
      const response = await axios.post(
        `${API_URL}/admin/listing/${selectedListing._id}/reject`,
        { rejectionReason: rejectReason || 'Does not meet quality standards' },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setListings((prev) =>
          prev.filter((listing) => listing._id !== selectedListing._id)
        );
        setShowRejectModal(false);
        setSelectedListing(null);
        setRejectReason('');
        alert('❌ Listing rejected successfully!');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error rejecting listing');
    }
  };

  const handleFlag = async (listingId) => {
    try {
      const response = await axios.post(
        `${API_URL}/admin/listing/${listingId}/flag-scam`,
        { reason: 'Flagged by admin for suspicious activity' },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        alert('⚠️ Listing flagged as scam!');
        setListings((prev) =>
          prev.map((listing) =>
            listing._id === listingId
              ? { ...listing, isFlaggedAsScam: true }
              : listing
          )
        );
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error flagging listing');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading pending listings...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/admin/dashboard" className="text-primary font-bold mb-4 inline-block">
          ← Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold mb-8">📋 Pending Listings ({pagination.total})</h1>

        {listings.length === 0 ? (
          <div className="card-md text-center py-12">
            <p className="text-2xl mb-4">✅ No pending listings!</p>
            <p className="text-gray-600">All listings have been reviewed.</p>
          </div>
        ) : (
          <>
            <div className="space-y-4 mb-8">
              {listings.map((listing) => (
                <div key={listing._id} className="card-md">
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                    {/* Image */}
                    <div className="lg:col-span-1">
                      <div className="w-full h-40 bg-gray-300 rounded-lg overflow-hidden">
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
                    </div>

                    {/* Details */}
                    <div className="lg:col-span-2">
                      <h3 className="font-bold text-lg mb-2">{listing.title}</h3>

                      <p className="text-sm text-gray-600 mb-2">
                        📍 {listing.location.area}, {listing.location.district}
                      </p>

                      <div className="space-y-1 text-sm mb-3">
                        <p>
                          <strong>Owner:</strong> {listing.owner?.name} ({listing.owner?.phone})
                        </p>
                        <p>
                          <strong>Type:</strong> {listing.propertyType} • {listing.bedrooms} BHK
                        </p>
                        <p>
                          <strong>Rent:</strong> ৳{listing.rentPerMonth.toLocaleString()}/month
                        </p>
                        <p>
                          <strong>Description:</strong> {listing.description.substring(0, 100)}...
                        </p>
                      </div>

                      <a
                        href={`/listing/${listing._id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary text-sm font-bold hover:underline"
                      >
                        👁️ View Full Listing
                      </a>
                    </div>

                    {/* Actions */}
                    <div className="lg:col-span-1 flex flex-col justify-center gap-2">
                      <button
                        onClick={() => handleApprove(listing._id)}
                        className="btn-primary text-sm py-2"
                      >
                        ✅ Approve
                      </button>

                      <button
                        onClick={() => {
                          setSelectedListing(listing);
                          setShowRejectModal(true);
                        }}
                        className="btn-outline text-sm py-2"
                      >
                        ❌ Reject
                      </button>

                      <button
                        onClick={() => handleFlag(listing._id)}
                        className="btn-ghost text-sm py-2 text-danger"
                      >
                        ⚠️ Flag as Scam
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(page - 1, 1))}
                  disabled={page === 1}
                  className="btn-outline disabled:opacity-50"
                >
                  ← Previous
                </button>

                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`px-3 py-2 rounded-lg ${
                      page === p ? 'btn-primary' : 'btn-ghost'
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  onClick={() => setPage(Math.min(page + 1, pagination.pages))}
                  disabled={page === pagination.pages}
                  className="btn-outline disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="card-lg max-w-md w-full mx-4">
              <h2 className="text-2xl font-bold mb-4">❌ Reject Listing</h2>

              <div className="mb-4">
                <p className="text-gray-600 mb-4">
                  Are you sure you want to reject this listing?
                </p>

                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Provide a reason for rejection..."
                  className="input min-h-24"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleReject}
                  className="btn-primary flex-1"
                >
                  Confirm Reject
                </button>

                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setSelectedListing(null);
                    setRejectReason('');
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