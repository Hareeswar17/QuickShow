import Booking from "../models/Bookings.js";
import Show from "../models/Show.js";

// function to check is user Admin or not
export const isAdmin = async (req, res) => {
    res.json({ success: true, isAdmin });
}

// Function for getting admin dashBoard data
export const getDashboardData = async (req, res) => {
    try {
        const bookings = await Booking.find({ isPaid: true });
        const activeShows = await Show.find({ showDateTime: { $gte: new Date() } }).populate('movie');
        const totalUsers = await User.countDocuments();
        const dashBoardData = {
            totalBookings: bookings.length,
            totalRevenue: bookings.reduce((acc, booking) => acc + booking.amount, 0),
            activeShows,
            totalUsers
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
        const shows = (await Show.find({ showDateTime: { $gte: new Date() } }).populate('movie')).sort({ showDateTime: 1 });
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