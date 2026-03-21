import { Inngest } from "inngest";
import User from "../models/User.js";
import Booking from "../models/Bookings.js";
import Show from "../models/Show.js";
import sendEmail from "../configs/nodeMailer.js";

export const inngest = new Inngest({ id: "movie-ticket-booking" });

const syncUserCreation = inngest.createFunction(
    { id: 'sync-user-from-clerk' },
    { event: 'clerk/user.created' },
    async ({ event }) => {
        const {id, first_name, last_name, email_addresses, image_url} = event.data
        const userData = {
            _id: id,
            email: email_addresses[0].email_address,
            name: first_name + ' ' + last_name,
            image: image_url
        }
        await User.create(userData)
    }
)

const syncUserDeletion = inngest.createFunction(
    { id: 'delete-user-with-clerk' },
    { event: 'clerk/user.deleted' },
    async ({ event })=>{
        const {id} = event.data
        await User.findByIdAndDelete(id)
    }
)

const syncUserUpdation = inngest.createFunction(
    { id: 'update-user-from-clerk' },
    { event: 'clerk/user.updated' },
    async ({event})=>{
        const {id, first_name, last_name, email_addresses, image_url} = event.data
        const updatedData = {
            _id: id,
            name: first_name + ' ' + last_name,
            email: email_addresses[0].email_address,
            image: image_url
        }

        await User.findByIdAndUpdate(id, updatedData)
    }
)

const releaseSeatsAndDeleteBooking = inngest.createFunction(
    {id: 'release-seats-delete-booking'},
    {event: "app/checkpayment"},
    async ({ event, step })=>{
        const tenMinutesLater = new Date(Date.now() + 10*60*1000);
        await step.sleepUntil('wait-for-10-minutes', tenMinutesLater);
        await step.run('check-payment-status', async ()=>{
            const bookingId = event.data.bookingId;
            const booking = await Booking.findById(bookingId)
            if (!booking) {
                return;
            }
            // If payment is not paid, release seats and delete booking
            if(!booking.isPaid){
                const show = await Show.findById(booking.show);
                if (!show) {
                    await Booking.findByIdAndDelete(booking._id)
                    return;
                }
                booking.bookedSeats.forEach((seat)=>{
                    delete show.occupiedSeats[seat]
                });
                show.markModified('occupiedSeats')
                await show.save()
                await Booking.findByIdAndDelete(booking._id)
            }
        })
    }
)

const sendBookingConfirmationEmail = inngest.createFunction(
    {id: "send-booking-confirmation-email"},
    {event: "app/show.booked"},
    async ({ event })=>{
        const { bookingId } = event.data;
        
        const booking = await Booking.findById(bookingId).populate({
            path: 'show',
            populate: {path: "movie", model: "movie"}
        }).populate('user');

        if (!booking || !booking.user || !booking.show || !booking.show.movie) {
            return;
        }

        const showDate = booking.show.showDateTime
            ? new Date(booking.show.showDateTime).toLocaleString()
            : 'TBD';
        const seats = Array.isArray(booking.bookedSeats)
            ? booking.bookedSeats.join(', ')
            : 'N/A';

        await sendEmail({
            to: booking.user.email,
            subject: `Payment Confirmation: "${booking.show.movie.title}" booked!`,
            body: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
                    <h2 style="margin-bottom: 8px;">Booking Confirmed</h2>
                    <p>Hi ${booking.user.name || 'there'},</p>
                    <p>Your payment was successful and your tickets are now confirmed.</p>
                    <div style="background:#f3f4f6; border-radius:8px; padding:12px 16px; margin:16px 0;">
                        <p style="margin:4px 0;"><strong>Movie:</strong> ${booking.show.movie.title}</p>
                        <p style="margin:4px 0;"><strong>Date & Time:</strong> ${showDate}</p>
                        <p style="margin:4px 0;"><strong>Seats:</strong> ${seats}</p>
                        <p style="margin:4px 0;"><strong>Amount Paid:</strong> $${Number(booking.amount || 0).toFixed(2)}</p>
                        <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
                    </div>
                    <p>Enjoy your show.</p>
                    <p style="margin-top: 20px;">QuickShow Team</p>
                </div>
            `,
        });
});

export const functions = [
    syncUserCreation,
    syncUserDeletion,
    syncUserUpdation,
    releaseSeatsAndDeleteBooking,
    sendBookingConfirmationEmail,
];