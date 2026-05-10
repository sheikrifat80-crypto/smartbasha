import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const PROPERTY_TYPES = ['bachelor', 'family', 'sublet', 'hostel', 'office', 'shop'];
const FURNISHING_TYPES = ['furnished', 'semi-furnished', 'unfurnished'];
const GENDER_PREFERENCES = ['male', 'female', 'any'];
const AMENITIES = [
  'wifi',
  'parking',
  'elevator',
  'gym',
  'garden',
  'balcony',
  'ac',
  'heater',
  'cctv',
  'generator',
  'solar',
  'water-tank',
];

export default function CreateListing() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [districts, setDistricts] = useState([]);
  const [areas, setAreas] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    propertyType: 'bachelor',
    furnishingType: 'unfurnished',
    bedrooms: 1,
    bathrooms: 1,
    rentPerMonth: '',
    advanceMoney: '',
    district: '',
    area: '',
    fullAddress: '',
    availableFrom: new Date().toISOString().split('T')[0],
    genderPreference: 'any',
    amenities: [],
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    // Fetch filter options for districts
    const fetchOptions = async () => {
      try {
        const response = await axios.get(`${API_URL}/filters/options`);
        if (response.data.success) {
          setDistricts(response.data.data.districts);
        }
      } catch (error) {
        console.error('Error fetching options:', error);
      }
    };

    fetchOptions();
  }, []);

  useEffect(() => {
    // Fetch areas when district changes
    const fetchAreas = async () => {
      if (formData.district) {
        try {
          const response = await axios.get(
            `${API_URL}/filters/areas/${formData.district}`
          );
          if (response.data.success) {
            setAreas(response.data.data);
          }
        } catch (error) {
          console.error('Error fetching areas:', error);
        }
      }
    };

    fetchAreas();
  }, [formData.district]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox') {
      const updatedAmenities = checked
        ? [...formData.amenities, value]
        : formData.amenities.filter((a) => a !== value);
      setFormData((prev) => ({
        ...prev,
        amenities: updatedAmenities,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login');
        return;
      }

      // Validate required fields
      if (!formData.title || !formData.description || !formData.rentPerMonth) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }

      const response = await axios.post(
        `${API_URL}/listings/create`,
        {
          ...formData,
          bedrooms: parseInt(formData.bedrooms),
          bathrooms: parseInt(formData.bathrooms),
          rentPerMonth: parseInt(formData.rentPerMonth),
          advanceMoney: parseInt(formData.advanceMoney),
          // These would come from map integration in production
          latitude: 23.8103,
          longitude: 90.4125,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        setSuccess('Listing created successfully! Redirecting...');
        setTimeout(() => {
          router.push(`/listing/${response.data.data._id}`);
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error creating listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-8">Post New Listing 📝</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-danger/10 border border-danger text-danger px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-success/10 border border-success text-success px-4 py-3 rounded-lg">
              {success}
            </div>
          )}

          {/* Basic Information */}
          <div className="card-md">
            <h2 className="text-xl font-bold mb-4">Basic Information</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Title *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g., Beautiful 2BHK in Banani"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe your property..."
                  className="input min-h-32"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Property Type</label>
                  <select
                    name="propertyType"
                    value={formData.propertyType}
                    onChange={handleChange}
                    className="input"
                  >
                    {PROPERTY_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Furnishing</label>
                  <select
                    name="furnishingType"
                    value={formData.furnishingType}
                    onChange={handleChange}
                    className="input"
                  >
                    {FURNISHING_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Property Details */}
          <div className="card-md">
            <h2 className="text-xl font-bold mb-4">Property Details</h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Bedrooms</label>
                <input
                  type="number"
                  name="bedrooms"
                  value={formData.bedrooms}
                  onChange={handleChange}
                  min="1"
                  max="10"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Bathrooms</label>
                <input
                  type="number"
                  name="bathrooms"
                  value={formData.bathrooms}
                  onChange={handleChange}
                  min="1"
                  max="10"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Monthly Rent (BDT) *</label>
                <input
                  type="number"
                  name="rentPerMonth"
                  value={formData.rentPerMonth}
                  onChange={handleChange}
                  placeholder="0"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Advance Money (BDT)</label>
                <input
                  type="number"
                  name="advanceMoney"
                  value={formData.advanceMoney}
                  onChange={handleChange}
                  placeholder="0"
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="card-md">
            <h2 className="text-xl font-bold mb-4">Location</h2>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">District</label>
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    className="input"
                  >
                    <option value="">Select District</option>
                    {districts.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Area</label>
                  <select
                    name="area"
                    value={formData.area}
                    onChange={handleChange}
                    className="input"
                    disabled={!formData.district}
                  >
                    <option value="">Select Area</option>
                    {areas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Full Address</label>
                <input
                  type="text"
                  name="fullAddress"
                  value={formData.fullAddress}
                  onChange={handleChange}
                  placeholder="e.g., House 123, Road 45, Banani"
                  className="input"
                />
              </div>
            </div>
          </div>

          {/* Amenities */}
          <div className="card-md">
            <h2 className="text-xl font-bold mb-4">Amenities</h2>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {AMENITIES.map((amenity) => (
                <label key={amenity} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    value={amenity}
                    checked={formData.amenities.includes(amenity)}
                    onChange={handleChange}
                    className="w-4 h-4"
                  />
                  <span className="text-sm capitalize">{amenity}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Availability & Gender */}
          <div className="card-md">
            <h2 className="text-xl font-bold mb-4">Other Details</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Available From</label>
                <input
                  type="date"
                  name="availableFrom"
                  value={formData.availableFrom}
                  onChange={handleChange}
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Gender Preference</label>
                <select
                  name="genderPreference"
                  value={formData.genderPreference}
                  onChange={handleChange}
                  className="input"
                >
                  {GENDER_PREFERENCES.map((pref) => (
                    <option key={pref} value={pref}>
                      {pref.charAt(0).toUpperCase() + pref.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? '⏳ Creating...' : '📝 Create Listing'}
            </button>

            <button
              type="button"
              onClick={() => router.back()}
              className="btn-ghost flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}