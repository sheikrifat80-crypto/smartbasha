import Listing from '../models/Listing.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';

// Create a new listing
export const createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      propertyType,
      furnishingType,
      bedrooms,
      bathrooms,
      rentPerMonth,
      advanceMoney,
      securityDeposit,
      district,
      area,
      fullAddress,
      latitude,
      longitude,
      availableFrom,
      availableUntil,
      genderPreference,
      kitchens,
      amenities,
      nearbyFacilities,
      utilities,
    } = req.body;

    // Validate owner
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Only owners and admins can create listings
    if (user.role !== 'owner' && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only property owners can create listings',
      });
    }

    // Create listing
    const listing = new Listing({
      owner: req.user._id,
      title,
      description,
      propertyType,
      furnishingType,
      bedrooms,
      bathrooms,
      kitchens: kitchens || 1,
      rentPerMonth,
      advanceMoney,
      securityDeposit: securityDeposit || 0,
      location: {
        district,
        area,
        fullAddress,
        latitude,
        longitude,
        coordinates: {
          type: 'Point',
          coordinates: [longitude, latitude], // GeoJSON format: [longitude, latitude]
        },
      },
      availableFrom,
      availableUntil: availableUntil || null,
      genderPreference: genderPreference || 'any',
      amenities: amenities || [],
      nearbyFacilities: nearbyFacilities || {},
      utilities: utilities || {},
      status: 'pending', // Requires admin approval
      isVerified: false,
    });

    await listing.save();

    res.status(201).json({
      success: true,
      message: 'Listing created successfully. Waiting for admin approval.',
      data: listing,
    });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating listing',
      error: error.message,
    });
  }
};

// Get all listings with filters
export const getAllListings = async (req, res) => {
  try {
    const {
      district,
      area,
      propertyType,
      furnishingType,
      minRent,
      maxRent,
      bedrooms,
      bathrooms,
      genderPreference,
      amenities,
      sortBy = '-createdAt',
      page = 1,
      limit = 20,
      latitude,
      longitude,
      radius = 10, // in km
    } = req.query;

    // Build filter object
    let filter = { status: 'approved', isAvailable: true };

    // Location filters
    if (district) filter['location.district'] = district;
    if (area) filter['location.area'] = area;

    // Property type filter
    if (propertyType) filter.propertyType = propertyType;

    // Furnishing filter
    if (furnishingType) filter.furnishingType = furnishingType;

    // Rent range filter
    if (minRent || maxRent) {
      filter.rentPerMonth = {};
      if (minRent) filter.rentPerMonth.$gte = parseInt(minRent);
      if (maxRent) filter.rentPerMonth.$lte = parseInt(maxRent);
    }

    // Bedrooms filter
    if (bedrooms) filter.bedrooms = parseInt(bedrooms);

    // Bathrooms filter
    if (bathrooms) filter.bathrooms = parseInt(bathrooms);

    // Gender preference filter
    if (genderPreference && genderPreference !== 'any') {
      filter.$or = [
        { genderPreference: 'any' },
        { genderPreference: genderPreference },
      ];
    }

    // Amenities filter
    if (amenities) {
      const amenitiesArray = Array.isArray(amenities) ? amenities : [amenities];
      filter.amenities = { $in: amenitiesArray };
    }

    // Geospatial filter (nearby listings)
    if (latitude && longitude) {
      filter['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: radius * 1000, // Convert km to meters
        },
      };
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const listings = await Listing.find(filter)
      .populate('owner', 'name phone profileImage trustScore')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum);

    // Get total count for pagination
    const total = await Listing.countDocuments(filter);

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
    console.error('Get listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching listings',
      error: error.message,
    });
  }
};

// Get single listing
export const getListingById = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await Listing.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } }, // Increment view count
      { new: true }
    ).populate('owner', 'name phone profileImage trustScore averageRating totalReviews');

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check if listing is approved or user is owner/admin
    if (
      listing.status !== 'approved' &&
      !(req.user && (req.user._id.toString() === listing.owner._id.toString() || req.user.role === 'admin'))
    ) {
      return res.status(403).json({
        success: false,
        message: 'This listing is not available',
      });
    }

    res.status(200).json({
      success: true,
      data: listing,
    });
  } catch (error) {
    console.error('Get listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching listing',
      error: error.message,
    });
  }
};

// Update listing
export const updateListing = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check ownership
    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this listing',
      });
    }

    // Update allowed fields
    const allowedFields = [
      'title',
      'description',
      'propertyType',
      'furnishingType',
      'bedrooms',
      'bathrooms',
      'rentPerMonth',
      'advanceMoney',
      'securityDeposit',
      'genderPreference',
      'amenities',
      'utilities',
      'availableFrom',
      'availableUntil',
      'isAvailable',
    ];

    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        listing[field] = updates[field];
      }
    });

    // Reset status to pending if major changes
    if (updates.title || updates.description || updates.propertyType) {
      listing.status = 'pending';
      listing.isVerified = false;
    }

    listing.updatedAt = new Date();
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Listing updated successfully',
      data: listing,
    });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating listing',
      error: error.message,
    });
  }
};

// Delete listing (soft delete)
export const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check ownership
    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this listing',
      });
    }

    // Soft delete
    listing.status = 'inactive';
    listing.isAvailable = false;
    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Listing deleted successfully',
    });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting listing',
      error: error.message,
    });
  }
};

// Get user's listings
export const getUserListings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    let filter = { owner: req.user._id };
    if (status) filter.status = status;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const listings = await Listing.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Listing.countDocuments(filter);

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
    console.error('Get user listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching your listings',
      error: error.message,
    });
  }
};

// Add images to listing
export const addListingImages = async (req, res) => {
  try {
    const { id } = req.params;
    const { images } = req.body; // Array of image URLs

    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one image URL',
      });
    }

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check ownership
    if (listing.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add images to this listing',
      });
    }

    // Add images (max 20 images per listing)
    images.forEach((imageUrl) => {
      if (listing.images.length < 20) {
        listing.images.push({
          url: imageUrl,
          uploadedAt: new Date(),
        });
      }
    });

    // Set thumbnail if not set
    if (!listing.thumbnailUrl && listing.images.length > 0) {
      listing.thumbnailUrl = listing.images[0].url;
    }

    await listing.save();

    res.status(200).json({
      success: true,
      message: 'Images added successfully',
      data: listing.images,
    });
  } catch (error) {
    console.error('Add images error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding images',
      error: error.message,
    });
  }
};

// Get featured listings
export const getFeaturedListings = async (req, res) => {
  try {
    const listings = await Listing.find({
      status: 'approved',
      isFeatured: true,
      isAvailable: true,
    })
      .populate('owner', 'name profileImage trustScore')
      .sort('-views')
      .limit(10);

    res.status(200).json({
      success: true,
      data: listings,
    });
  } catch (error) {
    console.error('Get featured listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching featured listings',
      error: error.message,
    });
  }
};

// Get similar listings
export const getSimilarListings = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 5 } = req.query;

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Find similar listings (same property type, district, price range)
    const similarListings = await Listing.find({
      _id: { $ne: id },
      status: 'approved',
      isAvailable: true,
      propertyType: listing.propertyType,
      'location.district': listing.location.district,
      rentPerMonth: {
        $gte: listing.rentPerMonth * 0.8,
        $lte: listing.rentPerMonth * 1.2,
      },
    })
      .populate('owner', 'name profileImage')
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: similarListings,
    });
  } catch (error) {
    console.error('Get similar listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching similar listings',
      error: error.message,
    });
  }
};

// Toggle favorite
export const toggleFavorite = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    const userId = req.user._id;
    const isFavorited = listing.favorites.includes(userId);

    if (isFavorited) {
      listing.favorites.pull(userId);
      listing.totalFavorites -= 1;
    } else {
      listing.favorites.push(userId);
      listing.totalFavorites += 1;
    }

    await listing.save();

    res.status(200).json({
      success: true,
      message: isFavorited ? 'Removed from favorites' : 'Added to favorites',
      data: {
        isFavorited: !isFavorited,
        totalFavorites: listing.totalFavorites,
      },
    });
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating favorite status',
      error: error.message,
    });
  }
};

// Get favorite listings
export const getFavorites = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const listings = await Listing.find({
      favorites: req.user._id,
      status: 'approved',
    })
      .populate('owner', 'name profileImage')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Listing.countDocuments({
      favorites: req.user._id,
      status: 'approved',
    });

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
    console.error('Get favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching favorites',
      error: error.message,
    });
  }
};

// Check if owner contact is unlocked
export const isContactUnlocked = async (req, res) => {
  try {
    const { listingId } = req.params;

    const listing = await Listing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check if user paid for contact unlock
    const payment = await Payment.findOne({
      user: req.user._id,
      listing: listingId,
      paymentType: 'contact-unlock',
      status: 'success',
    });

    res.status(200).json({
      success: true,
      data: {
        isUnlocked: !!payment,
        unlockedAt: payment?.createdAt,
      },
    });
  } catch (error) {
    console.error('Check contact unlock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking contact unlock status',
      error: error.message,
    });
  }
};

// Get owner details (for contact unlock)
export const getOwnerDetails = async (req, res) => {
  try {
    const { listingId } = req.params;

    const listing = await Listing.findById(listingId);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    // Check if contact is unlocked
    const payment = await Payment.findOne({
      user: req.user._id,
      listing: listingId,
      paymentType: 'contact-unlock',
      status: 'success',
    });

    if (!payment) {
      return res.status(403).json({
        success: false,
        message: 'Contact is locked. Please unlock to view owner details.',
        data: {
          unlockedUntil: null,
        },
      });
    }

    const owner = await User.findById(listing.owner);

    res.status(200).json({
      success: true,
      data: {
        ownerName: owner.name,
        ownerPhone: owner.phone,
        ownerEmail: owner.email,
        ownerImage: owner.profileImage,
        ownerTrustScore: owner.trustScore,
        unlockedAt: payment.createdAt,
      },
    });
  } catch (error) {
    console.error('Get owner details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching owner details',
      error: error.message,
    });
  }
};