import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminFraud() {
  const router = useRouter();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('submitted');
  const [selectedReport, setSelectedReport] = useState(null);
  const [resolution, setResolution] = useState('');
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.role !== 'admin') {
      router.push('/');
      return;
    }

    const fetchReports = async () => {
      try {
        const response = await axios.get(
          `${API_URL}/admin/fraud-reports?status=${status}&page=${page}&limit=10`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          setReports(response.data.data);
          setPagination(response.data.pagination);
        }
      } catch (error) {
        console.error('Error fetching reports:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [token, router, status, page]);

  const handleResolveReport = async (resolveStatus) => {
    if (!selectedReport) return;

    try {
      const response = await axios.put(
        `${API_URL}/admin/fraud-report/${selectedReport._id}/resolve`,
        {
          status: resolveStatus,
          resolution: resolution || 'Resolved by admin',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setReports((prev) =>
          prev.filter((report) => report._id !== selectedReport._id)
        );
        setShowResolveModal(false);
        setSelectedReport(null);
        setResolution('');
        alert('✅ Report resolved!');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error resolving report');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading fraud reports...</p>
      </div>
    );
  }

  const getCategoryBadge = (category) => {
    const badges = {
      'fake-listing': '🏚️ Fake Listing',
      scam: '💀 Scam',
      'inappropriate-content': '🚫 Inappropriate',
      abuse: '😡 Abuse',
      'payment-fraud': '💳 Payment Fraud',
      'double-booking': '📅 Double Booking',
      misrepresentation: '😷 Misrepresentation',
    };
    return badges[category] || category;
  };

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/admin/dashboard" className="text-primary font-bold mb-4 inline-block">
          ← Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold mb-8">⚠️ Fraud Reports ({pagination.total})</h1>

        {/* Status Filter */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {['submitted', 'investigating', 'resolved', 'dismissed'].map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
              className={`btn px-4 py-2 whitespace-nowrap ${
                status === s ? 'btn-primary' : 'btn-outline'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {reports.length === 0 ? (
          <div className="card-md text-center py-12">
            <p className="text-2xl mb-4">✅ No {status} reports!</p>
          </div>
        ) : (
          <>
            <div className="space-y-4 mb-8">
              {reports.map((report) => (
                <div key={report._id} className="card-md">
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                    {/* Basic Info */}
                    <div className="lg:col-span-2">
                      <p className="text-sm text-gray-600 mb-1">Category</p>
                      <p className="font-bold mb-3">
                        {getCategoryBadge(report.category)}
                      </p>

                      <p className="text-sm text-gray-600 mb-1">Reporter</p>
                      <p className="font-bold mb-3">
                        {report.reporter?.name} ({report.reporter?.phone})
                      </p>

                      <p className="text-sm text-gray-600 mb-1">Report Date</p>
                      <p className="text-sm">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Details */}
                    <div className="lg:col-span-2">
                      <p className="text-sm text-gray-600 mb-1">Description</p>
                      <p className="text-sm mb-3 line-clamp-3">
                        {report.description}
                      </p>

                      {report.targetListing && (
                        <p className="text-sm mb-1">
                          <strong>Listing:</strong> {report.targetListing?.title}
                        </p>
                      )}

                      {report.targetUser && (
                        <p className="text-sm">
                          <strong>Target User:</strong> {report.targetUser?.name}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="lg:col-span-1 flex flex-col justify-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedReport(report);
                          setShowResolveModal(true);
                        }}
                        className="btn-secondary text-sm py-2"
                      >
                        ⚙️ Resolve
                      </button>

                      <button
                        onClick={() =>
                          window.open(`/listing/${report.targetListing?._id}`, '_blank')
                        }
                        className="btn-ghost text-sm py-2"
                      >
                        👁    View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(page - 1, 1))}
                  disabled={page === 1}
                  className="btn-outline disabled:opacity-50"
                >
                  ← Previous
                </button>

                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`px-3 py-2 rounded-lg ${
                      page === p ? 'btn-primary' : 'btn-ghost'
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  onClick={() => setPage(Math.min(page + 1, pagination.pages))}
                  disabled={page === pagination.pages}
                  className="btn-outline disabled:opacity-50"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}

        {/* Resolve Modal */}
        {showResolveModal && selectedReport && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="card-lg max-w-md w-full mx-4">
              <h2 className="text-2xl font-bold mb-4">⚙️ Resolve Report</h2>

              <div className="mb-4">
                <p className="text-gray-600 mb-4">
                  What action should be taken?
                </p>

                <textarea
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  placeholder="Enter resolution details..."
                  className="input min-h-24 mb-4"
                />

                <div className="space-y-2">
                  <button
                    onClick={() => handleResolveReport('resolved')}
                    className="w-full btn-success text-white py-2"
                  >
                    ✅ Mark as Resolved
                  </button>

                  <button
                    onClick={() => handleResolveReport('dismissed')}
                    className="w-full btn-ghost py-2"
                  >
                    👋 Dismiss Report
                  </button>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowResolveModal(false);
                  setSelectedReport(null);
                  setResolution('');
                }}
                className="w-full btn-outline py-2"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}