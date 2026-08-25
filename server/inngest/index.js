import { Inngest } from "inngest";
import User from "../models/User.js";
import Booking from "../models/Bookings.js";
import Show from "../models/Show.js";
import sendEmail from "../configs/nodeMailer.js";

export const inngest = new Inngest({ id: "movie-ticket-booking" });

const syncUserCreation = inngest.createFunction(
    { id: 'sync-user-from-clerk', triggers: [{ event: 'clerk/user.created' }] },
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
    { id: 'delete-user-with-clerk', triggers: [{ event: 'clerk/user.deleted' }] },
    async ({ event })=>{
        const {id} = event.data
        await User.findByIdAndDelete(id)
    }
)

const syncUserUpdation = inngest.createFunction(
    { id: 'update-user-from-clerk', triggers: [{ event: 'clerk/user.updated' }] },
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
    {id: 'release-seats-delete-booking', triggers: [{ event: "app/checkpayment" }]},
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
    {id: "send-booking-confirmation-email", triggers: [{ event: "app/show.booked" }]},
    async ({ event })=>{
        const { bookingId } = event.data;
        
        const booking = await Booking.findById(bookingId).populate({
            path: 'show',
            populate: {path: "movie", model: "Movie"}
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

const sendBookingReminders = inngest.createFunction(
    { id: "send-booking-reminders", triggers: [{ event: "app/show.booked" }] },
    async ({ event, step }) => {
        const { bookingId } = event.data;

        const fetchBooking = async () => {
            return Booking.findById(bookingId).populate({
                path: 'show',
                populate: { path: "movie", model: "Movie" }
            }).populate('user');
        };

        const initialBooking = await step.run("load-booking-for-reminders", async () => {
            return fetchBooking();
        });

        if (!initialBooking || !initialBooking.isPaid || !initialBooking.user || !initialBooking.show || !initialBooking.show.movie) {
            return;
        }

        const showDateTime = new Date(initialBooking.show.showDateTime);
        if (Number.isNaN(showDateTime.getTime())) {
            return;
        }

        const showDayNotificationAt = new Date(showDateTime);
        showDayNotificationAt.setHours(9, 0, 0, 0);
        if (showDayNotificationAt >= showDateTime) {
            showDayNotificationAt.setHours(0, 0, 0, 0);
        }

        const fourHoursBefore = new Date(showDateTime.getTime() - 4 * 60 * 60 * 1000);
        const thirtyMinutesBefore = new Date(showDateTime.getTime() - 30 * 60 * 1000);

        const reminderStages = [
            {
                key: "show-day-notification",
                sendAt: showDayNotificationAt,
                subjectPrefix: "Show Day Update",
                heading: "Your show is today",
                message: "Your movie day is here. Please plan your travel and arrive a little early.",
            },
            {
                key: "four-hours-reminder",
                sendAt: fourHoursBefore,
                subjectPrefix: "Reminder",
                heading: "4 hours to go",
                message: "Your show starts in 4 hours. Keep your booking details ready.",
            },
            {
                key: "final-reminder",
                sendAt: thirtyMinutesBefore,
                subjectPrefix: "Final Reminder",
                heading: "30 minutes to go",
                message: "Final call: your show starts in 30 minutes.",
            },
        ];

        for (const stage of reminderStages) {
            if (stage.sendAt.getTime() > Date.now()) {
                await step.sleepUntil(`wait-${stage.key}`, stage.sendAt);
            }

            await step.run(`send-${stage.key}`, async () => {
                const booking = await fetchBooking();
                if (!booking || !booking.isPaid || !booking.user || !booking.show || !booking.show.movie) {
                    return;
                }

                const latestShowTime = new Date(booking.show.showDateTime);
                if (Number.isNaN(latestShowTime.getTime()) || latestShowTime.getTime() <= Date.now()) {
                    return;
                }

                const seats = Array.isArray(booking.bookedSeats)
                    ? booking.bookedSeats.join(', ')
                    : 'N/A';
                const showDate = latestShowTime.toLocaleString();

                await sendEmail({
                    to: booking.user.email,
                    subject: `${stage.subjectPrefix}: \"${booking.show.movie.title}\"`,
                    body: `
                        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
                            <h2 style="margin-bottom: 8px;">${stage.heading}</h2>
                            <p>Hi ${booking.user.name || 'there'},</p>
                            <p>${stage.message}</p>
                            <div style="background:#f3f4f6; border-radius:8px; padding:12px 16px; margin:16px 0;">
                                <p style="margin:4px 0;"><strong>Movie:</strong> ${booking.show.movie.title}</p>
                                <p style="margin:4px 0;"><strong>Date & Time:</strong> ${showDate}</p>
                                <p style="margin:4px 0;"><strong>Seats:</strong> ${seats}</p>
                                <p style="margin:4px 0;"><strong>Booking ID:</strong> ${booking._id}</p>
                            </div>
                            <p>See you at QuickShow.</p>
                        </div>
                    `,
                });
            });
        }
    }
);

export const functions = [
    syncUserCreation,
    syncUserDeletion,
    syncUserUpdation,
    releaseSeatsAndDeleteBooking,
    sendBookingConfirmationEmail,
    sendBookingReminders,
];