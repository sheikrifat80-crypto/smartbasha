import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Favorites() {
  const router = useRouter();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    current: 1,
    limit: 12,
    total: 0,
    pages: 0,
  });

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchFavorites = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/listings/user/favorites?page=${pagination.current}&limit=${pagination.limit}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          setListings(response.data.data);
          setPagination(response.data.pagination);
        }
      } catch (error) {
        console.error('Error fetching favorites:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [token, router, pagination.current]);

  const handleRemoveFavorite = async (listingId) => {
    try {
      const response = await axios.post(
        `${API_URL}/listings/${listingId}/favorite`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        setListings((prev) =>
          prev.filter((listing) => listing._id !== listingId)
        );
      }
    } catch (error) {
      console.error('Error removing favorite:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading favorites...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-8">❤️ My Favorites</h1>

        {listings.length === 0 ? (
          <div className="card-md text-center py-12">
            <p className="text-2xl mb-4">No favorites yet 😔</p>
            <Link href="/listings" className="btn-primary">
              Browse Listings
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {listings.map((listing) => (
                <div key={listing._id} className="card hover:shadow-xl transition">
                  <div className="aspect-video bg-gray-200 overflow-hidden rounded-t-lg relative">
                    {listing.images && listing.images.length > 0 ? (
                      <img
                        src={listing.images[0].url}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">
                        🏠
                      </div>
                    )}

                    <button
                      onClick={() => handleRemoveFavorite(listing._id)}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600"
                    >
                      ❤️
                    </button>
                  </div>

                  <div className="p-4">
                    <h3 className="font-bold text-lg mb-2 line-clamp-2">
                      {listing.title}
                    </h3>

                    <p className="text-sm text-gray-600 mb-2">
                      📍 {listing.location.area}, {listing.location.district}
                    </p>

                    <div className="flex space-x-4 text-sm mb-3">
                      <span>🛏️ {listing.bedrooms} BHK</span>
                      <span>🚿 {listing.bathrooms} Bath</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="font-bold text-primary text-lg">
                        ৳{listing.rentPerMonth.toLocaleString()}
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>⭐</span>
                        <span className="font-bold">
                          {listing.averageRating || 'N/A'}
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/listing/${listing._id}`}
                      className="btn-secondary w-full mt-3 text-center py-2"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <button
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      current: Math.max(prev.current - 1, 1),
                    }))
                  }
                  disabled={pagination.current === 1}
                  className="btn-outline disabled:opacity-50"
                >
                  ← Previous
                </button>

                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      onClick={() =>
                        setPagination((prev) => ({
                          ...prev,
                          current: page,
                        }))
                      }
                      className={`px-4 py-2 rounded-lg ${
                        pagination.current === page
                          ? 'btn-primary'
                          : 'btn-ghost'
                      }`}
                    >
                      {page}
                    </button>
                  )
                )}

                <button
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      current: Math.min(prev.current + 1, prev.pages),
                    }))
                  }
                  disabled={pagination.current === pagination.pages}
                  className="btn-outline disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}