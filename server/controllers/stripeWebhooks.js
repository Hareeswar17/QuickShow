import stripe from 'stripe'
import Booking from '../models/Bookings.js';

const markBookingPaid = async (bookingId) => {
    if (!bookingId) {
        return;
    }

    await Booking.findByIdAndUpdate(bookingId, {
        isPaid: true,
        paymentLink: "",
    });
};

export const stripeWebhooks = async (request, response)=>{
    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
    const sig = request.headers["stripe-signature"];

    let event;

    try{
        event = stripeInstance.webhooks.constructEvent(request.body, sig, process.env.STRIPE_WEBHOOK_SECRET)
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