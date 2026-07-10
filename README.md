# QuickShow
<img width="2752" height="1536" alt="QuickShow_Cinema_Booking_Ecosystem" src="https://github.com/user-attachments/assets/80e48ddd-b2f8-4e39-ad62-c0f0a374fbe8" />

## 📖 Overview

QuickShow is a modern, high-performance, full-stack movie ticket booking platform. Built to handle concurrent user interactions at scale, it provides a seamless experience for browsing **Now Playing** movies, selecting specific showtimes, and securely purchasing tickets.

Our engineering focus for this project was solving common ticketing challenges such as **preventing double-booking (race conditions)**, **handling asynchronous payment reconciliation**, and maintaining a **scalable event-driven background job ecosystem**.

---

# 🏗️ Architecture & Technology Stack

We adopted the **MERN Stack (MongoDB, Express.js, React, Node.js)**, complemented with specialized third-party services for authentication, payments, movie metadata, and background jobs.

## Frontend

### React 19 + Vite

- Fast development with Hot Module Replacement (HMR)
- Optimized production builds
- React 19 concurrent rendering ensures smooth UI updates

### Tailwind CSS

- Utility-first styling
- Responsive design
- Dark-mode friendly UI

### React Router DOM

- Client-side routing
- Protected admin routes
- Dynamic movie and seat selection pages

---

## Backend

### Node.js + Express.js

- Lightweight REST API
- Non-blocking asynchronous architecture
- Scalable request handling

### MongoDB + Mongoose

MongoDB's document-based model fits the movie domain naturally.

Advantages include:

- Flexible movie schemas
- Easy addition of localized metadata
- Fast development iterations
- Efficient querying

---

# ☁️ Infrastructure & Third-Party Services

## Clerk (Authentication)

Instead of implementing custom authentication, QuickShow uses **Clerk**.

Benefits:

- Secure authentication
- OAuth support
- Webhook integration
- Admin Role-Based Access Control using `privateMetadata`

---

## Stripe (Payments)

Stripe handles all payment processing.

Benefits:

- PCI-compliant checkout
- Secure payment pages
- Reliable webhook events
- Reduced backend complexity

---

## TMDB API

Acts as the source of truth for:

- Movie details
- Posters
- Backdrops
- Cast information
- YouTube trailers

This prevents storing unnecessary static media inside our database.

---

## Inngest (Background Jobs)

Instead of maintaining Redis + BullMQ infrastructure, QuickShow uses **Inngest** for serverless event-driven workflows.

Used for:

- Seat release after timeout
- Payment verification workflows
- Email notifications
- Scheduled reminders
- Background automation

---

# 🛡️ Deep Dive: Atomic Seat Locking Mechanism

One of the hardest challenges in ticket booking systems is preventing **race conditions**, where multiple users attempt to purchase the same seat simultaneously.

QuickShow solves this using **MongoDB Atomic Transactions** and a **Temporary Hold Window**.

---

## 1. Reservation Phase

When a user selects seats and proceeds to checkout:

- Seats are **not immediately marked as paid**
- The backend attempts to reserve them atomically
- MongoDB transactions ensure only one request succeeds

```javascript
// Atomically reserve seats ensuring they aren't already taken
const reservedShowData = await Show.findOneAndUpdate(
  {
    _id: showId,
    showDateTime: { $gte: new Date() },
    ...buildSeatAbsentQuery(seats)
  },
  {
    $set: buildSeatSet(seats, userId)
  },
  {
    new: true,
    session: writeSession
  }
);
```

### Why this works

- `buildSeatAbsentQuery()` ensures selected seats are currently available.
- If another user already reserved the seats, the query fails.
- The transaction rolls back automatically.
- The second user receives an immediate notification that the seats are unavailable.

This completely eliminates double booking.

---

## 2. The 10-Minute Hold Window

Once reservation succeeds:

1. Backend creates a pending booking.
2. Backend triggers an `app/checkpayment` event.
3. Inngest sleeps for **10 minutes**.
4. After waking:
   - Checks whether `isPaid == true`.
   - If payment failed or was abandoned:
     - Executes a MongoDB `$unset`
     - Releases reserved seats
     - Deletes the pending booking

This guarantees abandoned reservations never permanently lock seats.

---

# 💳 Deep Dive: Payment Gateway Integration

Payment systems must remain reliable even if:

- The user closes the browser
- Internet disconnects
- Redirect pages fail

QuickShow uses a **Webhook-Driven Payment Architecture**.

---

## Step 1: Stripe Checkout Session

After successful seat reservation:

- Backend creates a Stripe Checkout Session.
- Booking ID is stored as hidden metadata.
- User is redirected to Stripe's hosted payment page.

---

## Step 2: Stripe Webhook

The backend exposes:

```
POST /api/stripe
```

Stripe automatically sends a:

```
checkout.session.completed
```

event after successful payment.

Unlike redirect-based verification, webhooks work even if the user never returns to the application.

---

## Step 3: Database Reconciliation

Webhook workflow:

1. Verify Stripe signature.
2. Parse event payload.
3. Extract `bookingId`.
4. Update booking:

```text
isPaid = true
```

5. Trigger:

```
app/show.booked
```

6. Inngest sends booking confirmation email.

This architecture guarantees payment consistency even during network failures.

---

# ✨ Core Features

## 🎥 Dynamic Movie Data

- Automatic TMDB synchronization
- Localized metadata
- Posters
- Backdrops
- YouTube trailers

---

## 🎟️ Interactive Seat Mapping

- Responsive theater layout
- Rows A–J visualization
- Maximum 5 seats per booking
- Real-time seat availability

---

## 📧 Automated Reminder Emails

Using **Inngest + Nodemailer**

Automatic reminder emails are sent:

- 4 hours before the show
- 30 minutes before the show

---

## ❤️ Social Features

Authenticated users can:

- Favorite movies
- View personalized dashboards
- Submit ratings (1–5 stars)
- Write reviews

Movie review summaries are automatically aggregated.

---

## 📊 Admin Dashboard

Protected admin panel supporting:

- Showtime creation
- Revenue monitoring
- User analytics
- Booking status tracking
- Theater management

---

## 🗄️ Automated Data Archival

Background cron jobs automatically archive shows older than **30 days** into an `ExpiredShow` collection.

Benefits:

- Smaller primary collections
- Faster queries
- Better long-term performance

---

# 🚀 Highlights

- MERN Stack Architecture
- Atomic MongoDB Transactions
- Race Condition Prevention
- Stripe Webhook Payments
- Event-Driven Background Jobs
- Automatic Seat Release
- Secure Authentication with Clerk
- TMDB Integration
- Email Reminder Automation
- Responsive React UI
- Admin Dashboard
- Automated Data Archival
- Production-Ready Scalable Design
