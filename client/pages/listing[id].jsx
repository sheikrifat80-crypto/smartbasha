import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ListingDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactUnlocked, setContactUnlocked] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [owner, setOwner] = useState(null);

  useEffect(() => {
    const fetchListing = async () => {
      if (!id) return;

      try {
        const token = localStorage.getItem('authToken');
        const response = await axios.get(`${API_URL}/listings/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (response.data.success) {
          setListing(response.data.data);
          setSelectedImage(0);
        }
      } catch (error) {
        console.error('Error fetching listing:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [id]);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!listing?._id) return;

      try {
        const response = await axios.get(`${API_URL}/reviews/listing/${listing._id}`);
        if (response.data.success) {
          setReviews(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching reviews:', error);
      }
    };

    fetchReviews();
  }, [listing?._id]);

  const handleContactUnlock = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      // Initiate payment
      const response = await axios.post(
        `${API_URL}/payments/contact-unlock/initiate`,
        {
          listingId: listing._id,
          paymentMethod: 'bkash',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        alert('Payment initiated! In production, redirect to payment gateway.');
        setContactUnlocked(true);
        setShowContactModal(true);
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error unlocking contact');
    }
  };

  const handleToggleFavorite = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const response = await axios.post(
        `${API_URL}/listings/${listing._id}/favorite`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setIsFavorited(!isFavorited);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading...</p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-2xl mb-4">Listing not found 😞</p>
          <Link href="/listings" className="btn-primary">
            Back to Listings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/listings" className="text-primary font-bold mb-4 inline-block">
          ← Back to Listings
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Images Section */}
          <div className="lg:col-span-2">
            {/* Main Image */}
            <div className="card-md mb-4 overflow-hidden rounded-lg">
              <div className="aspect-video bg-gray-200 flex items-center justify-center">
                {listing.images && listing.images.length > 0 ? (
                  <img
                    src={listing.images[selectedImage]?.url}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-6xl">🏠</span>
                )}
              </div>
            </div>

            {/* Thumbnail Gallery */}
            {listing.images && listing.images.length > 0 && (
              <div className="flex space-x-2 overflow-x-auto pb-2">
                {listing.images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border-2 transition ${
                      selectedImage === index
                        ? 'border-primary'
                        : 'border-gray-300'
                    }`}
                  >
                    <img
                      src={image.url}
                      alt={`${index}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Details */}
            <div className="card-md mt-4">
              <h1 className="text-3xl font-bold mb-4">{listing.title}</h1>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">{listing.bedrooms}</p>
                  <p className="text-gray-600">Bedrooms</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-secondary">{listing.bathrooms}</p>
                  <p className="text-gray-600">Bathrooms</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">📍</p>
                  <p className="text-gray-600">{listing.location.area}</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">⭐{listing.averageRating}</p>
                  <p className="text-gray-600">{listing.totalReviews} Reviews</p>
                </div>
              </div>

              {/* Description */}
              <div className="mb-6">
                <h2 className="text-xl font-bold mb-3">Description</h2>
                <p className="text-gray-700 leading-relaxed">{listing.description}</p>
              </div>

              {/* Amenities */}
              {listing.amenities && listing.amenities.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-xl font-bold mb-3">Amenities</h2>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {listing.amenities.map((amenity) => (
                      <div key={amenity} className="flex items-center space-x-2">
                        <span className="text-xl">✓</span>
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews Section */}
              {reviews.length > 0 && (
                <div className="mt-6">
                  <h2 className="text-xl font-bold mb-4">Reviews</h2>
                  <div className="space-y-4">
                    {reviews.slice(0, 3).map((review) => (
                      <div key={review._id} className="border-l-4 border-primary pl-4 py-2">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-bold">{review.reviewer?.name}</p>
                            <p className="text-sm text-gray-600">
                              ⭐ {review.rating}/5
                            </p>
                          </div>
                        </div>
                        <p className="text-gray-700">{review.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div>
            {/* Price Card */}
            <div className="card-md mb-4 bg-primary text-white">
              <p className="text-sm opacity-90">Monthly Rent</p>
              <p className="text-4xl font-bold mb-2">৳{listing.rentPerMonth.toLocaleString()}</p>
              <p className="text-sm opacity-90 mb-4">Advance: ৳{listing.advanceMoney.toLocaleString()}</p>

              <div className="space-y-2">
                <button
                  onClick={handleToggleFavorite}
                  className={`w-full btn py-2 rounded-lg font-bold transition ${
                    isFavorited
                      ? 'bg-white text-primary'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  {isFavorited ? '❤️ Favorited' : '🤍 Add to Favorites'}
                </button>

                <button
                  onClick={() => {
                    const token = localStorage.getItem('authToken');
                    if (!token) {
                      router.push('/login');
                      return;
                    }
                    // Contact owner via chat
                    router.push(`/messages?listingId=${listing._id}`);
                  }}
                  className="w-full btn bg-secondary text-white py-2 rounded-lg font-bold hover:bg-teal-600"
                >
                  💬 Contact Owner
                </button>

                <button
                  onClick={handleContactUnlock}
                  className="w-full btn bg-white text-primary py-2 rounded-lg font-bold hover:bg-gray-100"
                >
                  📱 Unlock Contact (৳15)
                </button>
              </div>
            </div>

            {/* Owner Card */}
            <div className="card-md">
              <h3 className="font-bold text-lg mb-4">Property Owner</h3>
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center text-3xl">
                  👤
                </div>
                <div>
                  <p className="font-bold">{listing.owner?.name}</p>
                  <p className="text-sm text-gray-600">
                    Trust Score: {listing.owner?.trustScore}%
                  </p>
                </div>
              </div>

              {contactUnlocked ? (
                <div className="bg-success/10 border border-success rounded-lg p-3">
                  <p className="text-sm font-bold text-success mb-2">Contact Unlocked ✓</p>
                  <p className="text-sm">
                    <strong>Phone:</strong> {listing.owner?.phone}
                  </p>
                  <p className="text-sm">
                    <strong>Email:</strong> {listing.owner?.email || 'N/A'}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-600 p-3 bg-gray-100 rounded-lg">
                  Unlock contact information to reach out to the owner
                </p>
              )}
            </div>

            {/* Property Details */}
            <div className="card-md mt-4">
              <h3 className="font-bold text-lg mb-4">Property Details</h3>
              <div className="space-y-3 text-sm">
                <p>
                  <strong>Type:</strong>{' '}
                  {listing.propertyType.charAt(0).toUpperCase() +
                    listing.propertyType.slice(1)}
                </p>
                <p>
                  <strong>Furnished:</strong> {listing.furnishingType}
                </p>
                <p>
                  <strong>Gender:</strong> {listing.genderPreference}
                </p>
                <p>
                  <strong>Available From:</strong>{' '}
                  {new Date(listing.availableFrom).toLocaleDateString()}
                </p>
                <p>
                  <strong>Utilities:</strong>{' '}
                  {listing.utilities?.electricity ? '⚡' : ''}{' '}
                  {listing.utilities?.water ? '💧' : ''}{' '}
                  {listing.utilities?.gas ? '🔥' : ''}{' '}
                  {listing.utilities?.internet ? '📡' : ''}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}