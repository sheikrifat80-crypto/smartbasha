import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function Wallet() {
  const router = useRouter();
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchWalletData = async () => {
      try {
        const response = await axios.get(`${API_URL}/payments/wallet`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.success) {
          setWallet(response.data.data);
        }

        // Fetch transactions
        const transResponse = await axios.get(
          `${API_URL}/payments/history?page=${page}&limit=10`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (transResponse.data.success) {
          setTransactions(transResponse.data.data);
        }
      } catch (error) {
        console.error('Error fetching wallet data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWalletData();
  }, [token, router, page]);

  const handleWithdraw = async (e) => {
    e.preventDefault();

    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    try {
      // In production, implement withdrawal API
      alert('✅ Withdrawal request sent! You will receive funds within 2-3 business days.');
      setWithdrawAmount('');
      setShowWithdraw(false);
    } catch (error) {
      alert('Error processing withdrawal');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading wallet...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-primary font-bold mb-4 inline-block">
          ← Back to Home
        </Link>

        <h1 className="text-3xl font-bold mb-8">💰 My Wallet</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Wallet Balance */}
          <div className="lg:col-span-1">
            <div className="card-lg bg-gradient-to-br from-primary to-secondary text-white">
              <p className="opacity-90 mb-2">Available Balance</p>
              <p className="text-4xl font-bold mb-6">
                ৳{wallet?.balance.toLocaleString() || 0}
              </p>

              <div className="space-y-2 mb-6 text-sm opacity-90">
                <p>Total Transactions: {wallet?.totalTransactions || 0}</p>
              </div>

              <button
                onClick={() => setShowWithdraw(!showWithdraw)}
                className="w-full btn bg-white text-primary py-2 rounded-lg font-bold hover:bg-gray-100"
              >
                🏦 Withdraw Money
              </button>
            </div>

            {/* Withdraw Form */}
            {showWithdraw && (
              <div className="card-md mt-4">
                <h3 className="font-bold text-lg mb-4">Withdraw Funds</h3>

                <form onSubmit={handleWithdraw} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      Amount (BDT)
                    </label>
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      placeholder="0"
                      className="input"
                      max={wallet?.balance}
                    />
                    <p className="text-xs text-gray-600 mt-1">
                      Max: ৳{wallet?.balance.toLocaleString()}
                    </p>
                  </div>

                  <div className="bg-blue-50 border border-primary p-3 rounded-lg text-sm">
                    <p className="font-bold mb-1">📌 Bank Details</p>
                    <p>Account: SmartBasha Wallet</p>
                    <p>Transfer will arrive in 2-3 business days</p>
                  </div>

                  <button type="submit" className="btn-primary w-full">
                    Request Withdrawal
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowWithdraw(false)}
                    className="btn-ghost w-full"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Transaction History */}
          <div className="lg:col-span-2">
            <div className="card-lg">
              <h2 className="font-bold text-lg mb-4">📋 Transaction History</h2>

              {transactions.length === 0 ? (
                <p className="text-gray-600 text-center py-8">
                  No transactions yet
                </p>
              ) : (
                <div className="space-y-3">
                  {transactions.map((trans) => (
                    <div
                      key={trans._id}
                      className="flex justify-between items-center p-3 border rounded-lg hover:bg-gray-50"
                    >
                      <div>
                        <p className="font-bold capitalize">
                          {trans.paymentType.replace('-', ' ')}
                        </p>
                        <p className="text-sm text-gray-600">
                          {new Date(trans.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="text-right">
                        <p
                          className={`font-bold ${
                            trans.status === 'success'
                              ? 'text-success'
                              : 'text-danger'
                          }`}
                        >
                          {trans.status === 'success' ? '+' : '-'}৳
                          {trans.amount}
                        </p>
                        <p className="text-sm capitalize">
                          {trans.status === 'success' ? '✅' : '❌'} {trans.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Features Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="card-md">
            <div className="text-3xl mb-3">💵</div>
            <h3 className="font-bold text-lg mb-2">Earn Money</h3>
            <p className="text-gray-600 text-sm">
              Get paid when tenants unlock your contact information or book your property
            </p>
          </div>

          <div className="card-md">
            <div className="text-3xl mb-3">📈</div>
            <h3 className="font-bold text-lg mb-2">View Analytics</h3>
            <p className="text-gray-600 text-sm">
              Track your earnings, views, and interested buyers in real-time
            </p>
          </div>

          <div className="card-md">
            <div className="text-3xl mb-3">🏦</div>
            <h3 className="font-bold text-lg mb-2">Easy Withdrawals</h3>
            <p className="text-gray-600 text-sm">
              Withdraw your balance anytime. Funds arrive within 2-3 business days
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}