import Listing from '../models/Listing.js';
import SavedSearch from '../models/SavedSearch.js';
import SearchHistory from '../models/SearchHistory.js';
import ViewedListing from '../models/ViewedListing.js';

// Get all filter options (districts, areas, property types, etc.)
export const getFilterOptions = async (req, res) => {
  try {
    // Get unique districts
    const districts = await Listing.find({ status: 'approved' })
      .distinct('location.district');

    // Get unique property types
    const propertyTypes = await Listing.find({ status: 'approved' })
      .distinct('propertyType');

    // Get unique furnishing types
    const furnishingTypes = await Listing.find({ status: 'approved' })
      .distinct('furnishingType');

    // Get price range
    const priceRange = await Listing.aggregate([
      { $match: { status: 'approved' } },
      {
        $group: {
          _id: null,
          minRent: { $min: '$rentPerMonth' },
          maxRent: { $max: '$rentPerMonth' },
        },
      },
    ]);

    // Get all amenities
    const amenities = await Listing.find({ status: 'approved' })
      .distinct('amenities');

    res.status(200).json({
      success: true,
      data: {
        districts: districts.sort(),
        propertyTypes,
        furnishingTypes,
        priceRange: priceRange[0] || { minRent: 5000, maxRent: 500000 },
        amenities,
        genderPreferences: ['male', 'female', 'any'],
      },
    });
  } catch (error) {
    console.error('Get filter options error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching filter options',
      error: error.message,
    });
  }
};

// Get areas by district
export const getAreasByDistrict = async (req, res) => {
  try {
    const { district } = req.params;

    const areas = await Listing.find({
      status: 'approved',
      'location.district': district,
    })
      .distinct('location.area');

    res.status(200).json({
      success: true,
      data: areas.sort(),
    });
  } catch (error) {
    console.error('Get areas error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching areas',
      error: error.message,
    });
  }
};

// Advanced search with multiple filters
export const advancedSearch = async (req, res) => {
  try {
    const startTime = Date.now();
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
      radius = 10,
      query,
    } = req.query;

    // Build filter
    let filter = { status: 'approved', isAvailable: true };

    if (district) filter['location.district'] = district;
    if (area) filter['location.area'] = area;
    if (propertyType) filter.propertyType = propertyType;
    if (furnishingType) filter.furnishingType = furnishingType;
    if (bedrooms) filter.bedrooms = parseInt(bedrooms);
    if (bathrooms) filter.bathrooms = parseInt(bathrooms);

    if (minRent || maxRent) {
      filter.rentPerMonth = {};
      if (minRent) filter.rentPerMonth.$gte = parseInt(minRent);
      if (maxRent) filter.rentPerMonth.$lte = parseInt(maxRent);
    }

    if (genderPreference && genderPreference !== 'any') {
      filter.$or = [
        { genderPreference: 'any' },
        { genderPreference: genderPreference },
      ];
    }

    if (amenities) {
      const amenitiesArray = Array.isArray(amenities) ? amenities : [amenities];
      filter.amenities = { $in: amenitiesArray };
    }

    // Text search
    if (query) {
      filter.$text = { $search: query };
    }

    // Geospatial search
    if (latitude && longitude) {
      filter['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: radius * 1000,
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

    const total = await Listing.countDocuments(filter);

    // Save search history
    if (req.user) {
      const searchDuration = Date.now() - startTime;
      await SearchHistory.create({
        user: req.user._id,
        query,
        filters: {
          district,
          area,
          propertyType,
          furnishingType,
          minRent,
          maxRent,
          bedrooms,
          bathrooms,
          latitude,
          longitude,
        },
        resultsCount: total,
        searchDuration,
      });
    }

    res.status(200).json({
      success: true,
      data: listings,
      pagination: {
        current: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
      searchTime: `${Date.now() - startTime}ms`,
    });
  } catch (error) {
    console.error('Advanced search error:', error);
    res.status(500).json({
      success: false,
      message: 'Error performing search',
      error: error.message,
    });
  }
};

// Save search
export const saveSearch = async (req, res) => {
  try {
    const { name, filters } = req.body;

    const savedSearch = await SavedSearch.create({
      user: req.user._id,
      name,
      filters,
    });

    res.status(201).json({
      success: true,
      message: 'Search saved successfully',
      data: savedSearch,
    });
  } catch (error) {
    console.error('Save search error:', error);
    res.status(500).json({
      success: false,
      message: 'Error saving search',
      error: error.message,
    });
  }
};

// Get saved searches
export const getSavedSearches = async (req, res) => {
  try {
    const savedSearches = await SavedSearch.find({
      user: req.user._id,
      isActive: true,
    }).sort('-lastSearched');

    res.status(200).json({
      success: true,
      data: savedSearches,
    });
  } catch (error) {
    console.error('Get saved searches error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching saved searches',
      error: error.message,
    });
  }
};

// Delete saved search
export const deleteSavedSearch = async (req, res) => {
  try {
    const { id } = req.params;

    const savedSearch = await SavedSearch.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Saved search deleted',
      data: savedSearch,
    });
  } catch (error) {
    console.error('Delete saved search error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting saved search',
      error: error.message,
    });
  }
};

// Execute saved search
export const executeSavedSearch = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const savedSearch = await SavedSearch.findById(id);

    if (!savedSearch) {
      return res.status(404).json({
        success: false,
        message: 'Saved search not found',
      });
    }

    // Check ownership
    if (savedSearch.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to execute this search',
      });
    }

    // Build filter from saved search
    const { filters } = savedSearch;
    let searchFilter = { status: 'approved', isAvailable: true };

    if (filters.district) searchFilter['location.district'] = filters.district;
    if (filters.area) searchFilter['location.area'] = filters.area;
    if (filters.propertyType) searchFilter.propertyType = filters.propertyType;
    if (filters.furnishingType) searchFilter.furnishingType = filters.furnishingType;
    if (filters.bedrooms) searchFilter.bedrooms = filters.bedrooms;
    if (filters.bathrooms) searchFilter.bathrooms = filters.bathrooms;

    if (filters.minRent || filters.maxRent) {
      searchFilter.rentPerMonth = {};
      if (filters.minRent) searchFilter.rentPerMonth.$gte = filters.minRent;
      if (filters.maxRent) searchFilter.rentPerMonth.$lte = filters.maxRent;
    }

    if (filters.amenities && filters.amenities.length > 0) {
      searchFilter.amenities = { $in: filters.amenities };
    }

    if (filters.latitude && filters.longitude) {
      searchFilter['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [filters.longitude, filters.latitude],
          },
          $maxDistance: (filters.radius || 10) * 1000,
        },
      };
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Execute
    const listings = await Listing.find(searchFilter)
      .populate('owner', 'name profileImage trustScore')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    const total = await Listing.countDocuments(searchFilter);

    // Update search count and last searched
    await SavedSearch.findByIdAndUpdate(id, {
      $inc: { searchCount: 1 },
      lastSearched: new Date(),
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
    console.error('Execute saved search error:', error);
    res.status(500).json({
      success: false,
      message: 'Error executing saved search',
      error: error.message,
    });
  }
};

// Get search history
export const getSearchHistory = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const history = await SearchHistory.find({ user: req.user._id })
      .sort('-createdAt')
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    console.error('Get search history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching search history',
      error: error.message,
    });
  }
};

// Track listing view
export const trackListingView = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { duration } = req.body;

    const viewType = duration >= 10 ? 'detailed' : 'quick';

    await ViewedListing.create({
      user: req.user._id,
      listing: listingId,
      duration,
      viewType,
    });

    res.status(200).json({
      success: true,
      message: 'View tracked',
    });
  } catch (error) {
    console.error('Track view error:', error);
    res.status(500).json({
      success: false,
      message: 'Error tracking view',
      error: error.message,
    });
  }
};

// Get recently viewed listings
export const getRecentlyViewed = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const viewed = await ViewedListing.find({ user: req.user._id })
      .populate('listing')
      .sort('-viewedAt')
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: viewed,
    });
  } catch (error) {
    console.error('Get recently viewed error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recently viewed listings',
      error: error.message,
    });
  }
};

// Get trending searches
export const getTrendingSearches = async (req, res) => {
  try {
    const { limit = 10, days = 7 } = req.query;

    const trendingSearches = await SearchHistory.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
          },
        },
      },
      {
        $group: {
          _id: '$query',
          count: { $sum: 1 },
          avgResultsCount: { $avg: '$resultsCount' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: parseInt(limit) },
    ]);

    res.status(200).json({
      success: true,
      data: trendingSearches,
    });
  } catch (error) {
    console.error('Get trending searches error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching trending searches',
      error: error.message,
    });
  }
};

// Smart recommendations based on user behavior
export const getSmartRecommendations = async (req, res) => {
  try {
    // Get user's recently viewed listings
    const recentViews = await ViewedListing.find({ user: req.user._id })
      .populate('listing')
      .sort('-viewedAt')
      .limit(5);

    if (recentViews.length === 0) {
      // Return popular listings
      const popular = await Listing.find({ status: 'approved', isAvailable: true })
        .populate('owner', 'name profileImage')
        .sort('-views')
        .limit(10);

      return res.status(200).json({
        success: true,
        data: popular,
        type: 'popular',
      });
    }

    // Extract common attributes from viewed listings
    const viewedListings = recentViews.map((v) => v.listing);
    const avgRent =
      viewedListings.reduce((sum, l) => sum + l.rentPerMonth, 0) /
      viewedListings.length;
    const districts = [...new Set(viewedListings.map((l) => l.location.district))];
    const propertyTypes = [...new Set(viewedListings.map((l) => l.propertyType))];

    // Find similar listings
    const recommendations = await Listing.find({
      status: 'approved',
      isAvailable: true,
      $or: [
        {
          'location.district': { $in: districts },
          propertyType: { $in: propertyTypes },
          rentPerMonth: {
            $gte: avgRent * 0.7,
            $lte: avgRent * 1.3,
          },
        },
      ],
    })
      .populate('owner', 'name profileImage')
      .sort('-views')
      .limit(10);

    res.status(200).json({
      success: true,
      data: recommendations,
      type: 'personalized',
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recommendations',
      error: error.message,
    });
  }
};