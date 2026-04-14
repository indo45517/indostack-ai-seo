const { google } = require('googleapis');
const axios = require('axios');
const { getClient, refreshAccessToken } = require('../config/googleAuth');
const User = require('../models/User');
const GoogleReview = require('../models/GoogleReview');
const Business = require('../models/Business');

class GoogleBusinessService {

  static async getAuthenticatedClient() {
    const manager = await User.findOne({
      role: { $in: ['super_admin', 'seo_manager'] },
      'googleTokens.refreshToken': { $exists: true, $ne: null }
    });

    if (!manager) {
      throw new Error('No Google account connected. Please connect your manager Google account first.');
    }

    const client = getClient();

    if (manager.googleTokens.expiryDate && new Date(manager.googleTokens.expiryDate) < new Date()) {
      const newTokens = await refreshAccessToken(manager.googleTokens.refreshToken);
      manager.googleTokens.accessToken = newTokens.access_token;
      manager.googleTokens.expiryDate = new Date(newTokens.expiry_date);
      await manager.save();
    }

    client.setCredentials({
      access_token: manager.googleTokens.accessToken,
      refresh_token: manager.googleTokens.refreshToken
    });

    return client;
  }

  static async listAccounts() {
    const auth = await this.getAuthenticatedClient();
    const mybusiness = google.mybusinessaccountmanagement({ version: 'v1', auth });
    const response = await mybusiness.accounts.list();
    return response.data.accounts || [];
  }

  static async listLocations(accountId) {
    const auth = await this.getAuthenticatedClient();
    const mybusinessInfo = google.mybusinessbusinessinformation({ version: 'v1', auth });
    const response = await mybusinessInfo.accounts.locations.list({
      parent: accountId,
      readMask: 'name,title,storefrontAddress,websiteUri,phoneNumbers,categories'
    });
    return response.data.locations || [];
  }

  static async fetchReviewsViaPlaces(placeId) {
    try {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/place/details/json',
        {
          params: {
            place_id: placeId,
            fields: 'reviews,rating,user_ratings_total,name',
            key: process.env.GOOGLE_PLACES_API_KEY,
            language: 'en'
          }
        }
      );

      if (response.data.result) {
        return {
          reviews: response.data.result.reviews || [],
          totalRatings: response.data.result.user_ratings_total,
          overallRating: response.data.result.rating,
          businessName: response.data.result.name
        };
      }

      return { reviews: [], totalRatings: 0, overallRating: 0 };
    } catch (error) {
      console.error('Places API error:', error.message);
      return { reviews: [], totalRatings: 0, overallRating: 0 };
    }
  }

  static async syncReviews(businessId) {
    const business = await Business.findOne({ businessId });
    if (!business) throw new Error('Business not found');

    const placeId = business.google?.placeId || business.googlePlaceId;
    const googleData = await this.fetchReviewsViaPlaces(placeId);

    let synced = 0;

    for (const review of googleData.reviews) {
      const existing = await GoogleReview.findOne({
        businessId,
        'reviewer.displayName': review.author_name,
        createTime: new Date(review.time * 1000)
      });

      if (!existing) {
        await GoogleReview.create({
          business: business._id,
          businessId,
          googleReviewId: `places_${review.time}_${(review.author_name || 'anon').replace(/\s/g, '_')}`,
          reviewer: {
            displayName: review.author_name,
            profilePhotoUrl: review.profile_photo_url,
            isAnonymous: !review.author_name
          },
          starRating: review.rating,
          comment: review.text || '',
          createTime: new Date(review.time * 1000),
          reply: review.author_reply ? {
            comment: review.author_reply.text,
            updateTime: new Date(review.author_reply.time * 1000)
          } : undefined,
          source: 'google_api',
          sentiment: review.rating >= 4 ? 'positive' : review.rating === 3 ? 'neutral' : 'negative'
        });
        synced++;
      }
    }

    business.google = business.google || {};
    business.google.lastSyncedAt = new Date();
    await business.save();

    return {
      synced,
      total: googleData.totalRatings,
      overallRating: googleData.overallRating,
      reviewsFetched: googleData.reviews.length
    };
  }

  static async replyToReview(accountName, locationName, reviewName, replyText) {
    const auth = await this.getAuthenticatedClient();
    try {
      const mybusiness = google.mybusiness({ version: 'v4', auth });
      const response = await mybusiness.accounts.locations.reviews.updateReply({
        name: `${accountName}/${locationName}/reviews/${reviewName}`,
        requestBody: { comment: replyText }
      });
      return response.data;
    } catch (error) {
      console.error('Reply error:', error.message);
      throw error;
    }
  }
}

module.exports = GoogleBusinessService;
