import Booking from "../models/Bookings.js";
import Show from "../models/Show.js";
import { clerkClient } from "@clerk/express";
import User from "../models/User.js";
import ExpiredShow from "../models/ExpiredShow.js";
import Movie from "../models/Movie.js";

const MS_30_DAYS = 30 * 24 * 60 * 60 * 1000;

const getExpiredWindow = () => {
    const now = new Date();
    const from = new Date(now.getTime() - MS_30_DAYS);
    return { now, from };
};

const buildShowSeatMap = async (showIds) => {
    if (!showIds.length) {
        return new Map();
    }

    const bookings = await Booking.find({
        show: { $in: showIds },
    }).select("show bookedSeats");

    const seatsByShow = new Map();
    bookings.forEach((booking) => {
        const showId = String(booking.show);
        const seatCount = Array.isArray(booking.bookedSeats) ? booking.bookedSeats.length : 0;
        seatsByShow.set(showId, (seatsByShow.get(showId) || 0) + seatCount);
    });

    return seatsByShow;
};

const buildMovieWindowStats = (expiredShows) => {
    const statsByMovie = new Map();

    expiredShows.forEach((show) => {
        if (!show.movie) return;
        const movieId = String(show.movie._id || show.movie);
        const existing = statsByMovie.get(movieId) || {
            totalShows: 0,
            playedTimes: [],
        };

        existing.totalShows += 1;
        existing.playedTimes.push(show.showDateTime);
        statsByMovie.set(movieId, existing);
    });

    statsByMovie.forEach((value) => {
        value.playedTimes.sort((a, b) => new Date(a) - new Date(b));
    });

    return statsByMovie;
};

const archiveExpiredShowsForWindow = async () => {
    const { now, from } = getExpiredWindow();
    const expiredShows = await Show.find({
        showDateTime: { $lt: now, $gte: from },
    }).populate("movie");

    if (!expiredShows.length) {
        return { archivedCount: 0, skippedCount: 0 };
    }

    const showIds = expiredShows.map((show) => String(show._id));
    const seatsByShow = await buildShowSeatMap(showIds);
    const movieStats = buildMovieWindowStats(expiredShows);

    let archivedCount = 0;
    let skippedCount = 0;

    for (const show of expiredShows) {
        const originalShowId = String(show._id);
        const movieId = String(show.movie?._id || show.movie);
        const stats = movieStats.get(movieId) || { totalShows: 0, playedTimes: [] };

        const result = await ExpiredShow.updateOne(
            { originalShowId },
            {
                $setOnInsert: {
                    originalShowId,
                    movie: movieId,
                    movieTitle: show.movie?.title || "Unknown Movie",
                    showDateTime: show.showDateTime,
                    showPrice: show.showPrice,
                    seatsBookedCount: seatsByShow.get(originalShowId) || 0,
                    // Cancellation flow is not implemented yet, keep this at zero for now.
                    seatsCancelledCount: 0,
                    totalShowsForMovieInWindow: stats.totalShows,
                    playedTimesForMovie: stats.playedTimes,
                    archivedAt: new Date(),
                },
            },
            { upsert: true }
        );

        if (result.upsertedCount > 0) {
            archivedCount += 1;
        } else {
            skippedCount += 1;
        }
    }

    return { archivedCount, skippedCount };
};

// function to check is user Admin or not
export const isAdmin = async (req, res) => {
    try {
        const { userId } = req.auth();
        const user = await clerkClient.users.getUser(userId);
        const isAdminUser = user.privateMetadata.role === 'admin';
        res.json({ success: true, isAdmin: isAdminUser });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
}

// Function for getting admin dashBoard data
export const getDashboardData = async (req, res) => {
    try {
        const bookings = await Booking.find({ isPaid: true });
        const activeShows = await Show.find({ showDateTime: { $gte: new Date() } })
            .populate('movie')
            .sort({ showDateTime: 1 })
            .limit(8);
        const totalUsers = await User.countDocuments();
        const dashBoardData = {
            totalBookings: bookings.length,
            totalRevenue: bookings.reduce((acc, booking) => acc + booking.amount, 0),
            activeShows,
            totalUsers,
        }

        res.json({ success: true, dashBoardData });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// Function to fetch all shows
export const allShows = async (req, res) => {
    try {
        const shows = await Show.find({})
            .populate('movie')
            .sort({ showDateTime: -1 });
        res.json({ success: true, shows });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}

// funtion to get all Bookings
export const allBookings = async(req,res) => {
    try {
        const bookings = await Booking.find({}).populate('user').populate({
            path: "show",
            populate: {path: "movie"}
        }).sort({ createdAt: -1 });
        res.json({success:true, bookings});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

// Archive expired shows from the last 30 days into a dedicated collection.
export const archiveExpiredShows = async (req, res) => {
    try {
        const { archivedCount, skippedCount } = await archiveExpiredShowsForWindow();
        res.json({
            success: true,
            message: "Expired shows archived successfully",
            archivedCount,
            skippedCount,
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

// Fetch archived expired shows (last 30 days window snapshots).
export const getExpiredShows = async (req, res) => {
    try {
        const { now, from } = getExpiredWindow();
        const expiredShows = await ExpiredShow.find({
            showDateTime: { $lt: now, $gte: from },
        })
            .sort({ showDateTime: -1 })
            .populate("movie", "title poster_path");

        res.json({ success: true, expiredShows });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateMovieMetadata = async (req, res) => {
    try {
        const { movieId } = req.params;
        const { availableLanguages, ageRating } = req.body;

        const movie = await Movie.findById(movieId);
        if (!movie) {
            return res.json({ success: false, message: "Movie not found" });
        }

        if (Array.isArray(availableLanguages)) {
            movie.availableLanguages = availableLanguages
                .map((language) => String(language).trim())
                .filter(Boolean);
        }

        if (ageRating) {
            movie.ageRating = String(ageRating).trim();
        }

        await movie.save();
        res.json({ success: true, message: "Movie metadata updated", movie });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};