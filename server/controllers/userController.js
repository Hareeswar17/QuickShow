import { clerkClient } from "@clerk/express";
import Booking from "../models/Bookings.js";
import Movie from "../models/Movie.js";
import Favorite from "../models/Favorite.js";

const calculateReviewSummary = (reviews = []) => {
    if (!reviews.length) {
        return { avgRating: 0, totalReviews: 0 };
    }
    const total = reviews.reduce((acc, review) => acc + Number(review.rating || 0), 0);
    return {
        avgRating: Number((total / reviews.length).toFixed(1)),
        totalReviews: reviews.length,
    };
};


// Function to get user Bookings
export const getUserBookings = async (req, res) => {
    try {
        const user = req.auth().userId;
        const bookings = await Booking.find({ user }).populate({
            path: "show",
            populate: { path: "movie" }
        }).sort({ createdAt: -1 });
        res.json({ success: true, bookings });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Function to update Favorite Movie in MongoDB
export const updateFavorite = async (req, res) => {
    try {
        const { movieId } = req.body;
        const userId = req.auth().userId;
        if (!movieId) {
            return res.json({ success: false, message: "movieId is required" });
        }
        const movie = await Movie.findById(movieId);
        if (!movie) {
            return res.json({ success: false, message: "Movie not found" });
        }

        const existingFavorite = await Favorite.findOne({ userId, movieId });

        if (!existingFavorite) {
            // Add favorite
            await Favorite.create({ userId, movieId });
            await Movie.findByIdAndUpdate(movieId, { $inc: { likesCount: 1 } });
        } else {
            // Remove favorite
            await Favorite.deleteOne({ userId, movieId });
            await Movie.updateOne({ _id: movieId, likesCount: { $gt: 0 } }, { $inc: { likesCount: -1 } });
        }

        res.json({ success: true, message: "Favorites updated successfully" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Function to fetch favorites
export const getFavorites = async(req,res) => {
    try {
        const userId = req.auth().userId;
        const favorites = await Favorite.find({ userId }).select('movieId');
        const movieIds = favorites.map(fav => fav.movieId);

        const movies = await Movie.find({ _id: { $in: movieIds } });

        res.json({ success: true, movies });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

export const addMovieReview = async (req, res) => {
    try {
        const { movieId, rating, comment } = req.body;
        const userId = req.auth().userId;

        if (!movieId || !rating) {
            return res.json({ success: false, message: "movieId and rating are required" });
        }

        const numericRating = Number(rating);
        if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.json({ success: false, message: "rating must be between 1 and 5" });
        }

        const movie = await Movie.findById(movieId);
        if (!movie) {
            return res.json({ success: false, message: "Movie not found" });
        }

        const user = await clerkClient.users.getUser(userId);
        const userName = user.fullName || user.firstName || "User";

        const existingReviewIndex = movie.reviews.findIndex((review) => review.userId === userId);
        const reviewPayload = {
            userId,
            userName,
            rating: numericRating,
            comment: comment || "",
            updatedAt: new Date(),
        };

        if (existingReviewIndex >= 0) {
            movie.reviews[existingReviewIndex] = {
                ...movie.reviews[existingReviewIndex].toObject(),
                ...reviewPayload,
            };
        } else {
            movie.reviews.push({
                ...reviewPayload,
                createdAt: new Date(),
            });
        }

        movie.reviewSummary = calculateReviewSummary(movie.reviews);
        await movie.save();

        res.json({
            success: true,
            message: "Review submitted successfully",
            reviewSummary: movie.reviewSummary,
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getMovieReviews = async (req, res) => {
    try {
        const { movieId } = req.params;
        const movie = await Movie.findById(movieId).select("reviews reviewSummary");
        if (!movie) {
            return res.json({ success: false, message: "Movie not found" });
        }

        const reviews = [...movie.reviews].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
        res.json({ success: true, reviews, reviewSummary: movie.reviewSummary || { avgRating: 0, totalReviews: 0 } });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};