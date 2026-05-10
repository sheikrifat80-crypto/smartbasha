import Listing from '../models/Listing.js';
import User from '../models/User.js';
import FraudReport from '../models/FraudReport.js';

// Approve listing
export const approveListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { verificationBadge } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can approve listings',
      });
    }

    const listing = await Listing.findByIdAndUpdate(
      id,
      {
        status: 'approved',
        isVerified: true,
        verificationBadge: verificationBadge || 'verified',
        approvedBy: req.user._id,
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Listing approved successfully',
      data: listing,
    });
  } catch (error) {
    console.error('Approve listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving listing',
      error: error.message,
    });
  }
};

// Reject listing
export const rejectListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can reject listings',
      });
    }

    const listing = await Listing.findByIdAndUpdate(
      id,
      {
        status: 'rejected',
        rejectionReason: rejectionReason || 'No reason provided',
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Listing rejected successfully',
      data: listing,
    });
  } catch (error) {
    console.error('Reject listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error rejecting listing',
      error: error.message,
    });
  }
};

// Get pending listings
export const getPendingListings = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can access this route',
      });
    }

    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const listings = await Listing.find({ status: 'pending' })
      .populate('owner', 'name phone trustScore')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Listing.countDocuments({ status: 'pending' });

    res.status(200).json({
      success: true,
      data: listings,
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get pending listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching pending listings',
      error: error.message,
    });
  }
};

// Flag listing as scam
export const flagListingAsScam = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can flag listings',
      });
    }

    const listing = await Listing.findByIdAndUpdate(
      id,
      {
        isFlaggedAsScam: true,
        $push: {
          scamFlags: {
            reason: reason || 'No reason provided',
            flaggedAt: new Date(),
          },
        },
        $inc: { fraudReports: 1 },
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Listing flagged as scam',
      data: listing,
    });
  } catch (error) {
    console.error('Flag listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error flagging listing',
      error: error.message,
    });
  }
};

// Block user
export const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can block users',
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        isBlocked: true,
        blockReason: reason || 'No reason provided',
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'User blocked successfully',
      data: user,
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error blocking user',
      error: error.message,
    });
  }
};

// Unblock user
export const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can unblock users',
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        isBlocked: false,
        blockReason: null,
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'User unblocked successfully',
      data: user,
    });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error unblocking user',
      error: error.message,
    });
  }
};

// Get fraud reports
export const getFraudReports = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can access this route',
      });
    }

    const { status = 'submitted', page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reports = await FraudReport.find({ status })
      .populate('reporter', 'name phone')
      .populate('targetUser', 'name phone')
      .populate('targetListing', 'title')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await FraudReport.countDocuments({ status });

    res.status(200).json({
      success: true,
      data: reports,
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get fraud reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching fraud reports',
      error: error.message,
    });
  }
};

// Resolve fraud report
export const resolveFraudReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, resolution } = req.body;

    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can resolve reports',
      });
    }

    const report = await FraudReport.findByIdAndUpdate(
      id,
      {
        status,
        resolution,
        assignedTo: req.user._id,
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Fraud report resolved',
      data: report,
    });
  } catch (error) {
    console.error('Resolve fraud report error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resolving fraud report',
      error: error.message,
    });
  }
};

// Get dashboard stats
export const getDashboardStats = async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can access this route',
      });
    }

    const totalUsers = await User.countDocuments();
    const totalListings = await Listing.countDocuments();
    const pendingListings = await Listing.countDocuments({ status: 'pending' });
    const approvedListings = await Listing.countDocuments({ status: 'approved' });
    const flaggedListings = await Listing.countDocuments({ isFlaggedAsScam: true });
    const totalReports = await FraudReport.countDocuments();
    const activeReports = await FraudReport.countDocuments({ status: 'submitted' });

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalListings,
        pendingListings,
        approvedListings,
        flaggedListings,
        totalReports,
        activeReports,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard stats',
      error: error.message,
    });
  }
};