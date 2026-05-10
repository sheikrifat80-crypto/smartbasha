import { useState } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Login() {
  const router = useRouter();
  const [step, setStep] = useState('phone'); // 'phone' or 'otp'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/auth/send-otp`, {
        phone: phone,
      });

      if (response.data.success) {
        setMessage('OTP sent to your phone!');
        setStep('otp');
        // In development, OTP is shown in response
        if (response.data.data.otp) {
          alert(`Your OTP: ${response.data.data.otp}`);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error sending OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/auth/verify-otp`, {
        phone,
        otp,
        name: name || undefined,
      });

      if (response.data.success) {
        // Save token and user
        localStorage.setItem('authToken', response.data.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.data.user));
        
        setMessage('Login successful!');
        setTimeout(() => {
          router.push('/listings');
        }, 1000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error verifying OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary to-secondary flex items-center justify-center px-4">
      <div className="card-lg max-w-md w-full">
        <h1 className="text-3xl font-bold text-center mb-8">SmartBasha</h1>

        {step === 'phone' ? (
          <form onSubmit={handleSendOTP}>
            <h2 className="text-xl font-bold mb-4">Welcome Back 👋</h2>
            
            {error && (
              <div className="bg-danger/10 border border-danger text-danger px-4 py-3 rounded-lg mb-4">
                {error}
              </div>
            )}

            {message && (
              <div className="bg-success/10 border border-success text-success px-4 py-3 rounded-lg mb-4">
                {message}
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Phone Number</label>
              <input
                type="tel"
                placeholder="01xxxxxxxxx"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Format: 01xxxxxxxxx (11 digits)</p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? '⏳ Sending...' : 'Send OTP 📱'}
            </button>

            <p className="text-center text-sm text-gray-600 mt-4">
              New to SmartBasha?{' '}
              <Link href="/register" className="text-primary font-bold">
                Create Account
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP}>
            <h2 className="text-xl font-bold mb-4">Verify OTP 🔐</h2>

            {error && (
              <div className="bg-danger/10 border border-danger text-danger px-4 py-3 rounded-lg mb-4">
                {error}
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Enter OTP</label>
              <input
                type="text"
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.slice(0, 6))}
                className="input text-center text-2xl tracking-widest"
                maxLength="6"
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Your Name (Optional)</label>
              <input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? '⏳ Verifying...' : 'Verify & Login ✓'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setOtp('');
                setMessage('');
              }}
              className="btn-ghost w-full mt-2"
            >
              Change Number
            </button>
          </form>
        )}
      </div>
    </div>
  );
}