import express from 'express';
import { createBooking, createCheckoutForBooking, getBookingPaymentStatus, getOccupiedSeats } from '../controllers/bookingController.js';
import { protectUser } from '../middleware/auth.js';

const bookingRouter = express.Router();

bookingRouter.post('/create', protectUser, createBooking);
bookingRouter.post('/checkout/:bookingId', protectUser, createCheckoutForBooking);
bookingRouter.get('/status/:bookingId', protectUser, getBookingPaymentStatus);
bookingRouter.get('/seats/:showId', protectUser, getOccupiedSeats);

export default bookingRouter;