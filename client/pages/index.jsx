import Link from 'next/link';
import { useState } from 'react';

export default function Home() {
  const [filters, setFilters] = useState({
    district: '',
    minRent: '',
    maxRent: '',
    propertyType: '',
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const query = new URLSearchParams(filters).toString();
    window.location.href = `/listings?${query}`;
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary to-secondary text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Find Your Perfect Home 🏠
            </h1>
            <p className="text-xl text-gray-100">
              Trusted house rental platform for Bangladesh
            </p>
          </div>

          {/* Quick Search */}
          <form onSubmit={handleSearch} className="card-lg max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <select
                value={filters.district}
                onChange={(e) => setFilters({ ...filters, district: e.target.value })}
                className="input"
              >
                <option value="">Select District</option>
                <option value="dhaka">Dhaka</option>
                <option value="chittagong">Chittagong</option>
                <option value="sylhet">Sylhet</option>
              </select>

              <input
                type="number"
                placeholder="Min Rent"
                value={filters.minRent}
                onChange={(e) => setFilters({ ...filters, minRent: e.target.value })}
                className="input"
              />

              <input
                type="number"
                placeholder="Max Rent"
                value={filters.maxRent}
                onChange={(e) => setFilters({ ...filters, maxRent: e.target.value })}
                className="input"
              />

              <select
                value={filters.propertyType}
                onChange={(e) => setFilters({ ...filters, propertyType: e.target.value })}
                className="input"
              >
                <option value="">Property Type</option>
                <option value="bachelor">Bachelor</option>
                <option value="family">Family</option>
                <option value="hostel">Hostel</option>
              </select>

              <button type="submit" className="btn-primary">
                Search 🔍
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose SmartBasha?</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card-md text-center">
              <div className="text-4xl mb-4">✅</div>
              <h3 className="font-bold text-lg mb-2">Verified Listings</h3>
              <p className="text-gray-600">
                All properties are verified by our admin team
              </p>
            </div>

            <div className="card-md text-center">
              <div className="text-4xl mb-4">🔒</div>
              <h3 className="font-bold text-lg mb-2">Secure Payments</h3>
              <p className="text-gray-600">
                Safe payment processing with bKash & Nagad
              </p>
            </div>

            <div className="card-md text-center">
              <div className="text-4xl mb-4">⭐</div>
              <h3 className="font-bold text-lg mb-2">Trusted Community</h3>
              <p className="text-gray-600">
                Reviews & ratings from real users
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Find Your Home?</h2>
          <Link href="/listings" className="btn-secondary btn">
            Browse Listings Now 🏠
          </Link>
        </div>
      </section>
    </div>
  );
}