import { inngest } from "../inngest/index.js";
import Booking from "../models/Bookings.js";
import Show from "../models/Show.js";
import stripe from 'stripe'

const getOrigin = (req) => req.headers.origin || process.env.CLIENT_URL || process.env.FRONTEND_URL;

const extractCheckoutSessionId = (paymentLink = "") => {
    try {
        const parsed = new URL(paymentLink);
        const parts = parsed.pathname.split('/').filter(Boolean);
        return parts.find((part) => part.startsWith('cs_')) || null;
    } catch (error) {
        return null;
    }
};

const reconcileBookingPaymentStatus = async (booking, stripeInstance) => {
    if (!booking || booking.isPaid || !booking.paymentLink) {
        return booking;
    }

    const sessionId = extractCheckoutSessionId(booking.paymentLink);
    if (!sessionId) {
        return booking;
    }

    try {
        const session = await stripeInstance.checkout.sessions.retrieve(sessionId);
        const isPaidSession = session?.payment_status === 'paid' || session?.status === 'complete';

        if (isPaidSession) {
            booking.isPaid = true;
            booking.paymentLink = "";
            await booking.save();
        }
    } catch (error) {
        console.log(`Stripe reconcile failed for booking ${booking._id}: ${error.message}`);
    }

    return booking;
};

const createStripeCheckoutSession = async ({ booking, movieTitle, origin }) => {
    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
    const line_items = [{
        price_data: {
            currency: 'usd',
            product_data: {
                name: movieTitle || 'Movie Ticket'
            },
            unit_amount: Math.floor(Number(booking.amount || 0)) * 100
        },
        quantity: 1
    }];

    return stripeInstance.checkout.sessions.create({
        success_url: `${origin}/loading/my-bookings`,
        cancel_url: `${origin}/my-bookings`,
        line_items,
        mode: 'payment',
        metadata: {
            bookingId: booking._id.toString()
        },
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });
};

// function to check seat availabality
const checkSeatsAvailability = async (showId, selectedSeats) => {
    try {
        const showData = await Show.findById(showId);
        if (!showData) {
            return false;
        }
        const occupiedSeats = showData.occupiedSeats;
        const isAnySeatTaken = selectedSeats.some((seat) => occupiedSeats[seat]);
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
        const { showId, selectedSeats } = req.body;
        const origin = getOrigin(req);

        if (!showId || !Array.isArray(selectedSeats) || selectedSeats.length === 0) {
            return res.json({ success: false, message: "showId and selectedSeats are required" });
        }

        if (!origin) {
            return res.json({ success: false, message: "Origin not found. Configure CLIENT_URL or FRONTEND_URL." });
        }

        const isAvailable = await checkSeatsAvailability(showId, selectedSeats);

        if (!isAvailable) {
            return res.json({ success: false, message: "Selected seats are not available" });
        }
        const showData = await Show.findById(showId).populate('movie');
        if (!showData) {
            return res.json({ success: false, message: "Show not found" });
        }

        const booking = await Booking.create({
            user: userId,
            show: showId,
            amount: showData.showPrice * selectedSeats.length,
            bookedSeats: selectedSeats
        });

        selectedSeats.forEach((seat) => {
            showData.occupiedSeats[seat] = userId;
        });

        showData.markModified('occupiedSeats');
        await showData.save();
        // stripe gateway intitalization

        const session = await createStripeCheckoutSession({
            booking,
            movieTitle: showData.movie?.title,
            origin,
        });

        booking.paymentLink = session.url
        await booking.save()

        // run inngest scheduler Function to check payment status after 10 minutes
        await inngest.send({
            name: "app/checkpayment",
            data: {
                bookingId: booking._id.toString()
            }
        });
        
        if (!session.url) {
            return res.json({ success: false, message: "Unable to create payment link" });
        }

        res.json({ success: true, url: session.url});
        
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

export const getOccupiedSeats = async(req,res) => {
    try {
        const { showId } = req.params;
        const showDetails = await Show.findById(showId);
        if (!showDetails) {
            return res.json({ success: false, message: "Show not found" });
        }

        const occupiedSeats = Object.keys(showDetails.occupiedSeats || {});

        res.json({success: true, occupiedSeats});
    } catch (error) {
        console.log(error.message);
        res.json({success: false, message: error.message});
    }
}

export const createCheckoutForBooking = async (req, res) => {
    try {
        const { userId } = req.auth();
        const { bookingId } = req.params;
        const origin = getOrigin(req);
        const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

        if (!origin) {
            return res.json({ success: false, message: "Origin not found. Configure CLIENT_URL or FRONTEND_URL." });
        }

        const booking = await Booking.findOne({ _id: bookingId, user: userId }).populate({
            path: 'show',
            populate: { path: 'movie' },
        });

        if (!booking) {
            return res.json({ success: false, message: 'Booking not found' });
        }

        await reconcileBookingPaymentStatus(booking, stripeInstance);

        if (booking.isPaid) {
            return res.json({ success: true, isPaid: true, message: 'Booking is already paid' });
        }

        const session = await createStripeCheckoutSession({
            booking,
            movieTitle: booking.show?.movie?.title,
            origin,
        });

        if (!session.url) {
            return res.json({ success: false, message: 'Unable to create payment link' });
        }

        booking.paymentLink = session.url;
        await booking.save();

        res.json({ success: true, url: session.url });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
}