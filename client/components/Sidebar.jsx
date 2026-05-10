import Link from 'next/link';
import { useRouter } from 'next/router';

const menuItems = [
  { label: 'Home', href: '/', icon: '🏠' },
  { label: 'Browse Listings', href: '/listings', icon: '🔍' },
  { label: 'Post Listing', href: '/create-listing', icon: '📝', protected: true },
  { label: 'My Listings', href: '/my-listings', icon: '📋', protected: true },
  { label: 'Favorites', href: '/favorites', icon: '❤️', protected: true },
  { label: 'Messages', href: '/messages', icon: '💬', protected: true },
  { label: 'Reviews', href: '/my-reviews', icon: '⭐', protected: true },
  { label: 'Wallet', href: '/wallet', icon: '💰', protected: true },
  { label: 'Settings', href: '/settings', icon: '⚙️', protected: true },
];

export default function Sidebar({ open, onClose }) {
  const router = useRouter();

  const isActive = (href) => router.pathname === href;

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 lg:hidden z-40"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:relative w-64 bg-white shadow-lg transform transition-transform lg:translate-x-0 z-40 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="p-4 space-y-2 h-screen overflow-y-auto">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition ${
                isActive(item.href)
                  ? 'bg-primary text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
              onClick={onClose}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
    </>
  );
}