import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminReviews() {
  const router = useRouter();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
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

    // Mock pending reviews
    const mockReviews = [
      {
        _id: '1',
        reviewer: { name: 'John Doe' },
        targetUser: { name: 'Ahmed Ali' },
        rating: 4,
        title: 'Good property',
        comment: 'Great location and friendly owner',
        isApproved: false,
        flaggedAsInappropriate: false,
        createdAt: '2025-04-25',
      },
    ];

    setReviews(mockReviews);
    setLoading(false);
  }, [token, router, page]);

  const handleApproveReview = async (reviewId) => {
    try {
      // In production, make API call
      setReviews((prev) =>
        prev.filter((review) => review._id !== reviewId)
      );
      alert('✅ Review approved!');
    } catch (error) {
      alert('Error approving review');
    }
  };

  const handleRejectReview = async (reviewId) => {
    try {
      // In production, make API call
      setReviews((prev) =>
        prev.filter((review) => review._id !== reviewId)
      );
      alert('❌ Review rejected!');
    } catch (error) {
      alert('Error rejecting review');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-2xl">⏳ Loading reviews...</p>
      </div>
    );
  }

  return (
    <div className="bg-light min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/admin/dashboard" className="text-primary font-bold mb-4 inline-block">
          ← Back to Dashboard
        </Link>

        <h1 className="text-3xl font-bold mb-8">⭐ Review Moderation</h1>

        {reviews.length === 0 ? (
          <div className="card-md text-center py-12">
            <p className="text-2xl mb-4">✅ All reviews approved!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review._id} className="card-md">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="font-bold">
                      {review.reviewer?.name} reviewed {review.targetUser?.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span>⭐</span>
                    <span className="font-bold">{review.rating}/5</span>
                  </div>
                </div>

                <div className="mb-4">
                  <h3 className="font-bold text-lg mb-2">{review.title}</h3>
                  <p className="text-gray-700">{review.comment}</p>
                </div>

                {review.flaggedAsInappropriate && (
                  <div className="bg-danger/10 border border-danger text-danger px-3 py-2 rounded mb-4">
                    ⚠️ Flagged as inappropriate
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => handleApproveReview(review._id)}
                    className="btn-primary flex-1"
                  >
                    ✅ Approve
                  </button>

                  <button
                    onClick={() => handleRejectReview(review._id)}
                    className="btn-outline flex-1"
                  >
                    ❌ Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}