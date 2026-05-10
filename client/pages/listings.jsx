import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useRouter } from 'next/router';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Listings() {
  const router = useRouter();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    district: router.query.district || '',
    area: router.query.area || '',
    propertyType: router.query.propertyType || '',
    furnishingType: router.query.furnishingType || '',
    minRent: router.query.minRent || '',
    maxRent: router.query.maxRent || '',
    bedrooms: router.query.bedrooms || '',
    bathrooms: router.query.bathrooms || '',
    genderPreference: router.query.genderPreference || '',
  });
  const [pagination, setPagination] = useState({
    current: 1,
    limit: 12,
    total: 0,
    pages: 0,
  });
  const [filterOptions, setFilterOptions] = useState({
    districts: [],
    areas: [],
    propertyTypes: [],
  });
  const [showFilters, setShowFilters] = useState(false);

  // Fetch filter options
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const response = await axios.get(`${API_URL}/filters/options`);
        if (response.data.success) {
          setFilterOptions({
            districts: response.data.data.districts,
            propertyTypes: response.data.data.propertyTypes,
            furnishingTypes: response.data.data.furnishingTypes,
          });
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
      }
    };

    fetchFilterOptions();
  }, []);

  // Fetch areas when district changes
  useEffect(() => {
    const fetchAreas = async () => {
      if (filters.district) {
        try {
          const response = await axios.get(
            `${API_URL}/filters/areas/${filters.district}`
          );
          if (response.data.success) {
            setFilterOptions((prev) => ({
              ...prev,
              areas: response.data.data,
            }));
          }
        } catch (error) {
          console.error('Error fetching areas:', error);
        }
      }
    };

    fetchAreas();
  }, [filters.district]);

  // Fetch listings
  useEffect(() => {
    const fetchListings = async () => {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          ...filters,
          page: pagination.current,
          limit: pagination.limit,
        }).toString();

        const response = await axios.get(
          `${API_URL}/listings/all?${query}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('authToken')}`,
            },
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
  }, [filters, pagination.current]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      ...(key === 'district' && { area: '' }), // Reset area when district changes
    }));
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const resetFilters = () => {
    setFilters({
      district: '',
      area: '',
      propertyType: '',
      furnishingType: '',
      minRent: '',
      maxRent: '',
      bedrooms: '',
      bathrooms: '',
      genderPreference: '',
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-8">Browse Listings 🔍</h1>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className={`lg:col-span-1 ${showFilters ? 'block' : 'hidden'} lg:block`}>
            <div className="card-md sticky top-24">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg">Filters</h2>
                <button
                  onClick={() => setShowFilters(false)}
                  className="lg:hidden text-2xl"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                {/* District Filter */}
                <div>
                  <label className="block text-sm font-medium mb-2">District</label>
                  <select
                    value={filters.district}
                    onChange={(e) => handleFilterChange('district', e.target.value)}
                    className="input"
                  >
                    <option value="">All Districts</option>
                    {filterOptions.districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Area Filter */}
                {filters.district && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Area</label>
                    <select
                      value={filters.area}
                      onChange={(e) => handleFilterChange('area', e.target.value)}
                      className="input"
                    >
                      <option value="">All Areas</option>
                      {filterOptions.areas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Property Type */}
                <div>
                  <label className="block text-sm font-medium mb-2">Property Type</label>
                  <select
                    value={filters.propertyType}
                    onChange={(e) => handleFilterChange('propertyType', e.target.value)}
                    className="input"
                  >
                    <option value="">All Types</option>
                    {filterOptions.propertyTypes.map((type) => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Furnishing Type */}
                <div>
                  <label className="block text-sm font-medium mb-2">Furnishing</label>
                  <select
                    value={filters.furnishingType}
                    onChange={(e) => handleFilterChange('furnishingType', e.target.value)}
                    className="input"
                  >
                    <option value="">All Types</option>
                    <option value="furnished">Furnished</option>
                    <option value="semi-furnished">Semi-furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </select>
                </div>

                {/* Rent Range */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Rent Range (BDT)
                  </label>
                  <div className="space-y-2">
                    <input
                      type="number"
                      placeholder="Min Rent"
                      value={filters.minRent}
                      onChange={(e) => handleFilterChange('minRent', e.target.value)}
                      className="input"
                    />
                    <input
                      type="number"
                      placeholder="Max Rent"
                      value={filters.maxRent}
                      onChange={(e) => handleFilterChange('maxRent', e.target.value)}
                      className="input"
                    />
                  </div>
                </div>

                {/* Bedrooms */}
                <div>
                  <label className="block text-sm font-medium mb-2">Bedrooms</label>
                  <select
                    value={filters.bedrooms}
                    onChange={(e) => handleFilterChange('bedrooms', e.target.value)}
                    className="input"
                  >
                    <option value="">Any</option>
                    {[1, 2, 3, 4, 5].map((num) => (
                      <option key={num} value={num}>
                        {num} BHK
                      </option>
                    ))}
                  </select>
                </div>

                {/* Bathrooms */}
                <div>
                  <label className="block text-sm font-medium mb-2">Bathrooms</label>
                  <select
                    value={filters.bathrooms}
                    onChange={(e) => handleFilterChange('bathrooms', e.target.value)}
                    className="input"
                  >
                    <option value="">Any</option>
                    {[1, 2, 3, 4].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Gender Preference */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Gender Preference
                  </label>
                  <select
                    value={filters.genderPreference}
                    onChange={(e) => handleFilterChange('genderPreference', e.target.value)}
                    className="input"
                  >
                    <option value="">Any</option>
                    <option value="male">Male Only</option>
                    <option value="female">Female Only</option>
                  </select>
                </div>

                {/* Reset Button */}
                <button
                  onClick={resetFilters}
                  className="btn-outline w-full"
                >
                  Reset Filters 🔄
                </button>
              </div>
            </div>
          </div>

          {/* Listings Grid */}
          <div className="lg:col-span-3">
            {/* Mobile Filter Button */}
            <button
              onClick={() => setShowFilters(true)}
              className="lg:hidden btn-secondary w-full mb-4"
            >
              Show Filters 🎯
            </button>

            {loading ? (
              <div className="text-center py-12">
                <p className="text-2xl">⏳ Loading listings...</p>
              </div>
            ) : listings.length === 0 ? (
              <div className="text-center py-12 card-md">
                <p className="text-2xl mb-2">No listings found 😞</p>
                <p className="text-gray-600 mb-4">Try adjusting your filters</p>
                <button
                  onClick={resetFilters}
                  className="btn-primary"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  {listings.map((listing) => (
                    <Link
                      key={listing._id}
                      href={`/listing/${listing._id}`}
                      className="card hover:shadow-xl transition"
                    >
                      <div className="aspect-video bg-gray-200 overflow-hidden rounded-t-lg">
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
                      </div>

                      <div className="p-4">
                        {/* Title */}
                        <h3 className="font-bold text-lg mb-2 line-clamp-2">
                          {listing.title}
                        </h3>

                        {/* Location */}
                        <p className="text-sm text-gray-600 mb-2">
                          📍 {listing.location.area}, {listing.location.district}
                        </p>

                        {/* Details */}
                        <div className="flex space-x-4 text-sm mb-3">
                          <span>🛏️ {listing.bedrooms} BHK</span>
                          <span>🚿 {listing.bathrooms} Bath</span>
                        </div>

                        {/* Price */}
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

                        {/* Badge */}
                        {listing.verificationBadge === 'verified' && (
                          <div className="mt-3">
                            <span className="badge badge-success">✓ Verified</span>
                          </div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="flex justify-center items-center space-x-2 mb-8">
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

                    {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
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
                    ))}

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
      </div>
    </div>
  );
}