import '../globals.css';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';

function MyApp({ Component, pageProps }) {
  const router = useRouter();

  useEffect(() => {
    // Check if user is authenticated for protected routes
    const publicRoutes = ['/', '/login', '/register', '/listings', '/listing'];
    const isPublicRoute = publicRoutes.some(route => router.pathname.startsWith(route));
    
    if (!isPublicRoute) {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login');
      }
    }
  }, [router.pathname]);

  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}

export default MyApp;