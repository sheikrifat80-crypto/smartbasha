import Review from '../models/Review.js';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Payment from '../models/Payment.js';

// Create review
export const createReview = async (req, res) => {
  try {
    const {
      reviewType, // 'property' or 'owner' or 'tenant'
      targetListingId,
      targetUserId,
      rating,
      title,
      comment,
      cleanliness,
      amenities,
      communication,
      value,
      maintenance,
      bookingId,
    } = req.body;

    // Validation
    if (!['property', 'owner', 'tenant'].includes(reviewType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid review type',
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
      });
    }

    if (comment.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Comment must be at least 10 characters',
      });
    }

    // Check if user already reviewed this
    const existingReview = await Review.findOne({
      reviewer: req.user._id,
      reviewType,
      targetListing: targetListingId,
      targetUser: targetUserId,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this',
      });
    }

    // Create review
    const review = new Review({
      reviewer: req.user._id,
      reviewType,
      targetListing: targetListingId,
      targetUser: targetUserId,
      rating,
      title,
      comment,
      cleanliness: cleanliness || null,
      amenities: amenities || null,
      communication: communication || null,
      value: value || null,
      maintenance: maintenance || null,
      bookingId: bookingId || null,
    });

    await review.save();

    // Update target user's rating
    await updateUserRating(targetUserId);

    // Update listing rating
    if (targetListingId) {
      await updateListingRating(targetListingId);
    }

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating review',
      error: error.message,
    });
  }
};

// Update user rating
const updateUserRating = async (userId) => {
  try {
    const reviews = await Review.find({ targetUser: userId, isApproved: true });

    if (reviews.length === 0) {
      await User.findByIdAndUpdate(userId, {
        totalReviews: 0,
        averageRating: 0,
      });
      return;
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    await User.findByIdAndUpdate(userId, {
      totalReviews: reviews.length,
      averageRating: Math.round(averageRating * 10) / 10,
    });

    // Update trust score based on rating
    await updateTrustScore(userId);
  } catch (error) {
    console.error('Update user rating error:', error);
  }
};

// Update listing rating
const updateListingRating = async (listingId) => {
  try {
    const reviews = await Review.find({
      targetListing: listingId,
      isApproved: true,
    });

    if (reviews.length === 0) {
      await Listing.findByIdAndUpdate(listingId, {
        totalReviews: 0,
        averageRating: 0,
      });
      return;
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    await Listing.findByIdAndUpdate(listingId, {
      totalReviews: reviews.length,
      averageRating: Math.round(averageRating * 10) / 10,
    });
  } catch (error) {
    console.error('Update listing rating error:', error);
  }
};

// Update trust score based on multiple factors
const updateTrustScore = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    let trustScore = 50; // Base score

    // Rating impact (max +30)
    const ratingBonus = user.averageRating ? (user.averageRating / 5) * 30 : 0;
    trustScore += ratingBonus;

    // Review count impact (max +10)
    const reviewBonus = Math.min((user.totalReviews / 50) * 10, 10);
    trustScore += reviewBonus;

    // Account age impact (max +10)
    const accountAgeMonths =
      (Date.now() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24 * 30);
    const ageBonus = Math.min((accountAgeMonths / 12) * 10, 10);
    trustScore += ageBonus;

    // Phone verification impact (+5)
    if (user.isPhoneVerified) {
      trustScore += 5;
    }

    // Email verification impact (+5)
    if (user.isEmailVerified) {
      trustScore += 5;
    }

    // NID verification impact (+10)
    if (user.isNidVerified) {
      trustScore += 10;
    }

    // Account status impact
    if (user.isBlocked) {
      trustScore = 0;
    } else if (!user.isActive) {
      trustScore -= 20;
    }

    // Login attempts impact
    if (user.loginAttempts >= 3) {
      trustScore -= 10;
    }

    // Ensure score is between 0-100
    trustScore = Math.max(0, Math.min(100, trustScore));

    user.trustScore = Math.round(trustScore);
    await user.save();
  } catch (error) {
    console.error('Update trust score error:', error);
  }
};

// Get reviews for a user
export const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10, reviewType } = req.query;

    let filter = { targetUser: userId, isApproved: true };
    if (reviewType) {
      filter.reviewType = reviewType;
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find(filter)
      .populate('reviewer', 'name profileImage trustScore')
      .populate('targetListing', 'title images')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments(filter);

    // Calculate category averages
    const allReviews = await Review.find({
      targetUser: userId,
      isApproved: true,
    });

    const categoryAverages = {
      cleanliness:
        allReviews.filter((r) => r.cleanliness).reduce((sum, r) => sum + r.cleanliness, 0) /
        allReviews.filter((r) => r.cleanliness).length || 0,
      amenities:
        allReviews.filter((r) => r.amenities).reduce((sum, r) => sum + r.amenities, 0) /
        allReviews.filter((r) => r.amenities).length || 0,
      communication:
        allReviews.filter((r) => r.communication).reduce((sum, r) => sum + r.communication, 0) /
        allReviews.filter((r) => r.communication).length || 0,
      value:
        allReviews.filter((r) => r.value).reduce((sum, r) => sum + r.value, 0) /
        allReviews.filter((r) => r.value).length || 0,
      maintenance:
        allReviews.filter((r) => r.maintenance).reduce((sum, r) => sum + r.maintenance, 0) /
        allReviews.filter((r) => r.maintenance).length || 0,
    };

    res.status(200).json({
      success: true,
      data: reviews,
      categoryAverages: {
        cleanliness: Math.round(categoryAverages.cleanliness * 10) / 10,
        amenities: Math.round(categoryAverages.amenities * 10) / 10,
        communication: Math.round(categoryAverages.communication * 10) / 10,
        value: Math.round(categoryAverages.value * 10) / 10,
        maintenance: Math.round(categoryAverages.maintenance * 10) / 10,
      },
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message,
    });
  }
};

// Get reviews for a listing
export const getListingReviews = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find({
      targetListing: listingId,
      isApproved: true,
    })
      .populate('reviewer', 'name profileImage trustScore')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments({
      targetListing: listingId,
      isApproved: true,
    });

    res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get listing reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message,
    });
  }
};

// Mark review as helpful
export const markReviewHelpful = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { helpful } = req.body; // true or false

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    if (helpful) {
      review.helpful += 1;
    } else {
      review.unhelpful += 1;
    }

    await review.save();

    res.status(200).json({
      success: true,
      data: {
        helpful: review.helpful,
        unhelpful: review.unhelpful,
      },
    });
  } catch (error) {
    console.error('Mark helpful error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking review',
      error: error.message,
    });
  }
};

// Flag review as inappropriate
export const flagReviewInappropriate = async (req, res) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findByIdAndUpdate(
      reviewId,
      { flaggedAsInappropriate: true },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Review flagged for review',
      data: review,
    });
  } catch (error) {
    console.error('Flag review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error flagging review',
      error: error.message,
    });
  }
};

// Admin: Approve review
export const approveReview = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can approve reviews',
      });
    }

    const { reviewId } = req.params;

    const review = await Review.findByIdAndUpdate(
      reviewId,
      { isApproved: true },
      { new: true }
    );

    // Recalculate ratings
    await updateUserRating(review.targetUser);
    if (review.targetListing) {
      await updateListingRating(review.targetListing);
    }

    res.status(200).json({
      success: true,
      message: 'Review approved',
      data: review,
    });
  } catch (error) {
    console.error('Approve review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving review',
      error: error.message,
    });
  }
};

// Admin: Reject review
export const rejectReview = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can reject reviews',
      });
    }

    const { reviewId } = req.params;

    const review = await Review.findByIdAndRemove(reviewId);

    res.status(200).json({
      success: true,
      message: 'Review rejected and deleted',
    });
  } catch (error) {
    console.error('Reject review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error rejecting review',
      error: error.message,
    });
  }
};

// Get pending reviews (admin)
export const getPendingReviews = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can access this',
      });
    }

    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find({ isApproved: false })
      .populate('reviewer', 'name profileImage')
      .populate('targetUser', 'name phone')
      .populate('targetListing', 'title')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments({ isApproved: false });

    res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get pending reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending reviews',
      error: error.message,
    });
  }
};

// Get user trust score
export const getUserTrustScore = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select(
      'name trustScore averageRating totalReviews isPhoneVerified isEmailVerified isNidVerified'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        name: user.name,
        trustScore: user.trustScore,
        averageRating: user.averageRating,
        totalReviews: user.totalReviews,
        verifications: {
          phone: user.isPhoneVerified,
          email: user.isEmailVerified,
          nid: user.isNidVerified,
        },
      },
    });
  } catch (error) {
    console.error('Get trust score error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trust score',
      error: error.message,
    });
  }
};

// Get top rated users
export const getTopRatedUsers = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const users = await User.find({
      isActive: true,
      isBlocked: false,
      totalReviews: { $gt: 0 },
    })
      .select('name profileImage trustScore averageRating totalReviews')
      .sort('-averageRating -totalReviews')
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Get top rated users error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top rated users',
      error: error.message,
    });
  }
};

// Get top rated listings
export const getTopRatedListings = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const listings = await Listing.find({
      status: 'approved',
      totalReviews: { $gt: 0 },
    })
      .populate('owner', 'name profileImage')
      .select('title images averageRating totalReviews rentPerMonth')
      .sort('-averageRating -totalReviews')
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: listings,
    });
  } catch (error) {
    console.error('Get top rated listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching top rated listings',
      error: error.message,
    });
  }
};