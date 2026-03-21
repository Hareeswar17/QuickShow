import stripe from 'stripe'
import Booking from '../models/Bookings.js';
import { inngest } from '../inngest/index.js';

const markBookingPaid = async (bookingId) => {
    if (!bookingId) {
        return false;
    }

    const updatedBooking = await Booking.findOneAndUpdate(
        { _id: bookingId, isPaid: false },
        {
            isPaid: true,
            paymentLink: "",
        },
        { new: true }
    );

    if (updatedBooking?._id) {
        await inngest.send({
            name: 'app/show.booked',
            data: { bookingId: updatedBooking._id.toString() },
        });
        return true;
    }

    return false;
};

export const stripeWebhooks = async (request, response)=>{
    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
    const sig = request.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_KEY;

    let event;

    try{
        event = stripeInstance.webhooks.constructEvent(request.body, sig, webhookSecret)
    } catch (error) {
        return response.status(400).send(`Webhook Error: ${error.message}`);
    }
    try {
        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object;
                await markBookingPaid(session?.metadata?.bookingId);
                break;
            }
            case "checkout.session.async_payment_succeeded": {
                const session = event.data.object;
                await markBookingPaid(session?.metadata?.bookingId);
                break;
            }
            case "payment_intent.succeeded": {
                const paymentIntent = event.data.object;
                const sessionList = await stripeInstance.checkout.sessions.list({
                    payment_intent: paymentIntent.id
                })
                const session = sessionList.data[0];
                if (!session) {
                    break;
                }
                await markBookingPaid(session?.metadata?.bookingId);
                break;
            }
                
            default:
                console.log('unhandeled event type:', event.type)
        }
        response.json({received: true})
    } catch (error) {
        console.error("Webhook preocessing error:", error);
        response.status(500).send("Internal Server Error");
    }
}