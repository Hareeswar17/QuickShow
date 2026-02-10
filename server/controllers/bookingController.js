import Booking from "../models/Bookings";
import Show from "../models/Show";

// function to check seat availabality
const checkSeatsAvailability = async (showId, selectedSeats) => {
    try {
        const showData = await Show.findById(showId);
        if (!showData) {
            return;
        }
        const occupiedSeats = showData.occupiedSeats;
        const isAnySeatTaken = selectedSeats(seat => occupiedSeats[seat]);
        return !isAnySeatTaken;
    } catch (error) {
        console.log(error.message);
        return false;
    }
};

// Function to book seats
export const createBooking = async (req, res) => {
    try {
        const { userId } = req.auth();
        const { showId, selectedSeats } = req.body();
        const { origin } = req.headers();

        const isAvailable = await checkSeatsAvailability(showId, selectedSeats);

        if (!isAvailable) {
            return res.json({ success: false, message: "Selected seats are not available" });
        }
        const showDetails = await Show.findById(showId).populate('movie');

        const Booking = await Booking.create({
            user: userId,
            show: showId,
            amount: showDetails.showPrice * selectedSeats.length,
            bookedSeats: selectedSeats
        })

        selectedSeats.map((seat) => {
            showData.occupiedSeats[seat] = userId;
        })

        showData.markModified('occupiedSeats');
        await showData.save();
        // stripe gateway intitalization

        res.json({ success: true, message: "Booked successfully" });
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

export const getOccupiedSeats = async(req,res) => {
    try {
        const {showId} = req.params();
        const {showDetails} = Show.findById(showId);
        const {occupiedSeats} = Objects.keys(showDetails.occupiedSeats);
        
        res.json({success: true, occupiedSeats});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}