import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import axios from 'axios';

export default function Navbar({ sidebarOpen, setSidebarOpen, isDarkMode, setIsDarkMode }) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    try {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      setUser(null);
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/listings?query=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">SB</span>
            </div>
            <span className="font-bold text-xl hidden sm:block">SmartBasha</span>
          </Link>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 mx-8">
            <input
              type="text"
              placeholder="Search listings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input flex-1 rounded-l-lg border-r-0"
            />
            <button type="submit" className="btn-primary rounded-l-none rounded-r-lg px-6">
              🔍
            </button>
          </form>

          {/* Right Side */}
          <div className="flex items-center space-x-4">
            {/* Dark Mode Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="btn-ghost"
              title="Toggle dark mode"
            >
              {isDarkMode ? '☀️' : '🌙'}
            </button>

            {/* Language Toggle */}
            <button className="btn-ghost">
              🇧🇩 Bn
            </button>

            {/* User Menu or Login */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center space-x-2 btn-ghost"
                >
                  <img
                    src={user.profileImage || '👤'}
                    alt={user.name}
                    className="w-8 h-8 rounded-full"
                  />
                  <span className="hidden sm:block text-sm">{user.name}</span>
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2">
                    <Link href="/profile" className="block px-4 py-2 hover:bg-gray-100">
                      👤 My Profile
                    </Link>
                    <Link href="/my-listings" className="block px-4 py-2 hover:bg-gray-100">
                      🏠 My Listings
                    </Link>
                    <Link href="/favorites" className="block px-4 py-2 hover:bg-gray-100">
                      ❤️ Favorites
                    </Link>
                    <Link href="/messages" className="block px-4 py-2 hover:bg-gray-100">
                      💬 Messages
                    </Link>
                    <Link href="/payments" className="block px-4 py-2 hover:bg-gray-100">
                      💰 Payments
                    </Link>
                    <hr className="my-2" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 hover:bg-gray-100 text-danger"
                    >
                      🚪 Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login" className="btn-primary">
                Login
              </Link>
            )}

            {/* Hamburger Menu */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden btn-ghost"
            >
              ☰
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}