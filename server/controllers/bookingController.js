import { inngest } from "../inngest/index.js";
import Booking from "../models/Bookings.js";
import Show from "../models/Show.js";
import stripe from 'stripe'
import mongoose from 'mongoose';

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

const normalizeSeats = (selectedSeats = []) => {
    const cleaned = selectedSeats
        .map((seat) => String(seat).trim().toUpperCase())
        .filter(Boolean);
    return [...new Set(cleaned)];
};

const buildSeatAbsentQuery = (seats = []) => seats.reduce((acc, seat) => {
    acc[`occupiedSeats.${seat}`] = { $exists: false };
    return acc;
}, {});

const buildSeatOwnedQuery = (seats = [], userId) => seats.reduce((acc, seat) => {
    acc[`occupiedSeats.${seat}`] = userId;
    return acc;
}, {});

const buildSeatSet = (seats = [], userId) => seats.reduce((acc, seat) => {
    acc[`occupiedSeats.${seat}`] = userId;
    return acc;
}, {});

const buildSeatUnset = (seats = []) => seats.reduce((acc, seat) => {
    acc[`occupiedSeats.${seat}`] = "";
    return acc;
}, {});

const releaseSeatsForBooking = async ({ showId, seats, userId, session }) => {
    if (!showId || !seats?.length) {
        return;
    }

    await Show.updateOne(
        { _id: showId, ...buildSeatOwnedQuery(seats, userId) },
        { $unset: buildSeatUnset(seats) },
        session ? { session } : {}
    );
};

const reserveSeatsAtomically = async ({ showId, seats, userId, session }) => {
    if (!showId || !seats?.length) {
        return null;
    }

    return Show.findOneAndUpdate(
        {
            _id: showId,
            showDateTime: { $gte: new Date() },
            ...buildSeatAbsentQuery(seats),
        },
        {
            $set: buildSeatSet(seats, userId),
        },
        {
            new: true,
            session,
        }
    );
};

// Function to book seats
export const createBooking = async (req, res) => { 
    let booking = null;
    let reservedShowData = null;
    let showWithMovie = null;
    let writeSession = null;
    let userId = null;
    let showId = null;
    let selectedSeats = [];
    let normalizedSeats = [];
    try {
        userId = req.auth()?.userId;
        ({ showId, selectedSeats } = req.body);
        const origin = getOrigin(req);
        normalizedSeats = normalizeSeats(selectedSeats);

        if (!showId || !Array.isArray(selectedSeats) || normalizedSeats.length === 0) {
            return res.json({ success: false, message: "showId and selectedSeats are required" });
        }

        if (normalizedSeats.length > 5) {
            return res.json({ success: false, message: "You can only select up to 5 seats" });
        }

        if (!origin) {
            return res.json({ success: false, message: "Origin not found. Configure CLIENT_URL or FRONTEND_URL." });
        }

        writeSession = await mongoose.startSession();
        await writeSession.withTransaction(async () => {
            reservedShowData = await reserveSeatsAtomically({
                showId,
                seats: normalizedSeats,
                userId,
                session: writeSession,
            });

            if (!reservedShowData) {
                throw new Error("Selected seats are not available");
            }

            const [createdBooking] = await Booking.create([
                {
                    user: userId,
                    show: showId,
                    amount: reservedShowData.showPrice * normalizedSeats.length,
                    bookedSeats: normalizedSeats,
                },
            ], { session: writeSession });

            booking = createdBooking;
        });

        showWithMovie = await Show.findById(showId).populate('movie');

        const session = await createStripeCheckoutSession({
            booking,
            movieTitle: showWithMovie?.movie?.title,
            origin,
        });

        if (!session.url) {
            throw new Error("Unable to create payment link");
        }

        booking.paymentLink = session.url;
        await booking.save();

        await inngest.send({
            name: "app/checkpayment",
            data: { bookingId: booking._id.toString() },
        });

        return res.json({ success: true, bookingId: booking._id, url: session.url });
    } catch (error) {
        if (booking?._id && showId && userId && normalizedSeats.length) {
            const cleanupSession = await mongoose.startSession();
            try {
                await cleanupSession.withTransaction(async () => {
                    await Booking.deleteOne({ _id: booking._id, user: userId, isPaid: false }, { session: cleanupSession });
                    await releaseSeatsForBooking({
                        showId,
                        seats: normalizedSeats,
                        userId,
                        session: cleanupSession,
                    });
                });
            } finally {
                await cleanupSession.endSession();
            }
        }

        if (error.message === "Selected seats are not available") {
            return res.json({ success: false, message: error.message });
        }

        console.log(error.message);
        return res.json({success: false, message: error.message});
    } finally {
        if (writeSession) {
            await writeSession.endSession();
        }
    }
}

export const getBookingPaymentStatus = async (req, res) => {
    try {
        const { userId } = req.auth();
        const { bookingId } = req.params;
        const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

        const booking = await Booking.findOne({ _id: bookingId, user: userId });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        await reconcileBookingPaymentStatus(booking, stripeInstance);

        return res.json({
            success: true,
            isPaid: Boolean(booking.isPaid),
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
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

        if (!booking.show || new Date(booking.show.showDateTime).getTime() < Date.now()) {
            return res.json({ success: false, message: 'Show is no longer available for payment' });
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
