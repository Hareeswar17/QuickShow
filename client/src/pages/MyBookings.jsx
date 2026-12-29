import React, { useEffect, useState } from "react";
import Loading from "../components/Loading";
import { dateFormat } from "../lib/dateFormat";
import {
  Ticket,
  MapPin,
  Calendar,
  User,
  QrCode,
  ChevronDown,
} from "lucide-react";
import { useAppContext } from "../context/AppContext.js";
import toast from "react-hot-toast";

const MyBookings = () => {
  const currency = import.meta.env.VITE_CURRENCY || "$";
  const { axios, getToken, user } = useAppContext();
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // 'all', 'upcoming', 'past'
  const [expandedTicket, setExpandedTicket] = useState(null);

  const getMyBookings = async ({ silent = false } = {}) => {
    try {
      if (!user) {
        setBookings([]);
        setIsLoading(false);
        return;
      }

      const { data } = await axios.get("/api/user/bookings", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to load bookings");
      }

      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
    } catch (error) {
      if (!silent) {
        toast.error(error.message || "Unable to load bookings");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getMyBookings();

    const intervalId = setInterval(() => {
      getMyBookings({ silent: true });
    }, 10000);

    return () => clearInterval(intervalId);
  }, [user]);

  const filteredBookings = bookings.filter((item) => {
    const showTime = new Date(item.show?.showDateTime || 0).getTime();
    const now = Date.now();
    if (filter === "upcoming") return showTime >= now;
    if (filter === "past") return showTime < now;
    return true;
  });

  const toggleTicket = (index) => {
    setExpandedTicket(expandedTicket === index ? null : index);
  };

  return !isLoading ? (
    <div className="min-h-screen pt-24 pb-20 px-6 md:px-12 lg:px-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">My Tickets</h1>
          <p className="text-zinc-400">Manage and view your movie bookings</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto no-scrollbar pb-2">
          <FilterTab
            label="All Bookings"
            active={filter === "all"}
            onClick={() => setFilter("all")}
            count={bookings.length}
          />
          <FilterTab
            label="Upcoming"
            active={filter === "upcoming"}
            onClick={() => setFilter("upcoming")}
            count={
              bookings.filter(
                (item) =>
                  new Date(item.show?.showDateTime || 0).getTime() >=
                  Date.now(),
              ).length
            }
          />
          <FilterTab
            label="Past Shows"
            active={filter === "past"}
            onClick={() => setFilter("past")}
            count={
              bookings.filter(
                (item) =>
                  new Date(item.show?.showDateTime || 0).getTime() < Date.now(),
              ).length
            }
          />
        </div>

        {filteredBookings.length > 0 ? (
          <div className="space-y-6">
            {filteredBookings.map((item, index) => (
              <TicketCard
                key={item._id || index}
                booking={item}
                currency={currency}
                isExpanded={expandedTicket === index}
                onToggle={() => toggleTicket(index)}
                onPaymentStatusResolved={() => getMyBookings({ silent: true })}
              />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  ) : (
    <Loading />
  );
};

// Filter Tab Component
const FilterTab = ({ label, active, onClick, count }) => (
  <button
    onClick={onClick}
    className={`px-5 py-2.5 rounded-lg font-medium text-sm whitespace-nowrap transition-all ${
      active
        ? "bg-primary text-white shadow-lg"
        : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white border border-zinc-800"
    }`}
  >
    {label} {count > 0 && `(${count})`}
  </button>
);

// Ticket Card Component
const TicketCard = ({
  booking,
  currency,
  isExpanded,
  onToggle,
  onPaymentStatusResolved,
}) => {
  const { axios, getToken } = useAppContext();
  const { show, bookedSeats, amount, isPaid } = booking;
  const seats = Array.isArray(bookedSeats) ? bookedSeats : [];
  const [isBookingPaid, setIsBookingPaid] = useState(Boolean(isPaid));
  const [isRedirectingToPayment, setIsRedirectingToPayment] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const getImageUrl = (path) => {
    if (!path) return "";
    return path.startsWith("http")
      ? path
      : `https://image.tmdb.org/t/p/w500${path}`;
  };

  const onCompletePayment = async () => {
    try {
      setIsRedirectingToPayment(true);

      const { data } = await axios.post(
        `/api/booking/checkout/${booking._id}`,
        {},
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (data?.isPaid) {
        toast.success("Booking already completed");
        setIsBookingPaid(true);
        onPaymentStatusResolved?.();
        return;
      }

      if (!data.success || !data.url) {
        throw new Error(data.message || "Unable to create payment link");
      }

      window.location.href = data.url;
    } catch (error) {
      toast.error(error.message || "Unable to continue payment");
    } finally {
      setIsRedirectingToPayment(false);
    }
  };

  const onRefreshPaymentStatus = async () => {
    try {
      setIsRefreshingStatus(true);
      const { data } = await axios.get(`/api/booking/status/${booking._id}`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to refresh status");
      }

      setIsBookingPaid(Boolean(data.isPaid));
      if (data.isPaid) {
        toast.success("Payment confirmed");
        onPaymentStatusResolved?.();
      } else {
        toast("Payment is still pending");
      }
    } catch (error) {
      toast.error(error.message || "Unable to refresh status");
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  useEffect(() => {
    setIsBookingPaid(Boolean(isPaid));
  }, [isPaid]);

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-zinc-900 to-zinc-900/50 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-all group">
      {/* Ticket Perforation Effect - Top */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-zinc-700 to-transparent"></div>

      <div className="flex flex-col lg:flex-row">
        {/* Left Section - Movie Info */}
        <div className="flex-1 p-6 lg:p-8">
          <div className="flex gap-6">
            {/* Poster */}
            <div className="relative flex-shrink-0">
              <img
                src={getImageUrl(show?.movie?.poster_path)}
                alt={show?.movie?.title}
                className="w-28 h-40 object-cover rounded-lg shadow-xl ring-2 ring-zinc-800"
              />
              {isBookingPaid && (
                <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg">
                  PAID
                </div>
              )}
            </div>

            {/* Movie Details */}
            <div className="flex flex-col justify-between flex-1 min-w-0">
              <div>
                <h3 className="text-2xl font-bold mb-2 text-white truncate">
                  {show?.movie?.title || "Movie"}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400 mb-4">
                  <span className="px-2.5 py-1 bg-zinc-800 rounded-md">
                    English
                  </span>
                  <span className="px-2.5 py-1 bg-zinc-800 rounded-md">
                    {show?.movie?.runtime || 0} min
                  </span>
                  <span className="px-2.5 py-1 bg-primary/20 text-primary rounded-md font-medium">
                    {show?.movie?.genres?.[0]?.name || "Action"}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 text-zinc-300">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium">
                      {show?.showDateTime ? dateFormat(show.showDateTime) : "-"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-zinc-300">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span className="text-sm">Cinema Hall 1, Screen 3</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-zinc-300">
                    <User className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium">
                      Seats: {seats.join(", ") || "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Vertical Perforation Line */}
        <div className="hidden lg:block relative w-px">
          <div className="absolute inset-y-0 w-full bg-gradient-to-b from-transparent via-zinc-700 to-transparent"></div>
          {/* Perforation circles */}
          <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-black rounded-full border border-zinc-700"></div>
        </div>

        {/* Right Section - Booking Info */}
        <div className="lg:w-72 bg-zinc-900/80 p-6 lg:p-8 border-t lg:border-t-0 lg:border-l border-zinc-800/50">
          <div className="flex flex-col h-full justify-between">
            {/* Amount Section */}
            <div className="text-center pb-6 border-b border-zinc-800">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">
                Total Amount
              </p>
              <p className="text-4xl font-bold text-white mb-3">
                {currency}
                {amount}
              </p>
              <p className="text-xs text-zinc-400">
                {seats.length} Ticket{seats.length > 1 ? "s" : ""}
              </p>
            </div>

            {/* QR Code Placeholder */}
            <div className="py-6 flex justify-center">
              <div className="w-32 h-32 bg-white rounded-lg flex items-center justify-center">
                <QrCode className="w-20 h-20 text-zinc-900" />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              {!isBookingPaid ? (
                <>
                  <button
                    onClick={onCompletePayment}
                    disabled={isRedirectingToPayment || isRefreshingStatus}
                    className="w-full bg-primary hover:bg-primary-dull disabled:bg-zinc-700 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition-all shadow-lg hover:shadow-primary/25"
                  >
                    {isRedirectingToPayment
                      ? "Redirecting..."
                      : "Complete Payment"}
                  </button>
                  <button
                    onClick={onRefreshPaymentStatus}
                    disabled={isRefreshingStatus || isRedirectingToPayment}
                    className="w-full bg-zinc-800 hover:bg-zinc-700 disabled:bg-zinc-700 disabled:cursor-not-allowed text-zinc-200 py-2.5 rounded-lg text-sm font-medium transition-all border border-zinc-700"
                  >
                    {isRefreshingStatus ? "Checking..." : "Refresh Status"}
                  </button>
                </>
              ) : (
                <button
                  disabled
                  className="w-full bg-green-600/20 text-green-300 py-3 rounded-lg font-medium border border-green-500/40 disabled:cursor-not-allowed"
                >
                  Booking Completed
                </button>
              )}

              <button
                onClick={onToggle}
                className="w-full bg-zinc-800/50 hover:bg-zinc-800 text-zinc-300 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2"
              >
                {isExpanded ? "Show Less" : "View Details"}
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-6 lg:px-8 pb-6 pt-2 border-t border-zinc-800 bg-zinc-900/50">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <InfoItem label="Booking ID" value={booking._id} />
            <InfoItem
              label="Booking Date"
              value={
                booking.createdAt
                  ? new Date(booking.createdAt).toLocaleDateString()
                  : "-"
              }
            />
            <InfoItem
              label="Payment Status"
              value={isBookingPaid ? "Completed" : "Pending"}
              status={isBookingPaid}
            />
            <InfoItem label="Theater" value="QuickShow Cinemas" />
            <InfoItem label="Screen" value="Screen 3" />
            <InfoItem label="Food & Beverage" value="Not Added" />
          </div>
        </div>
      )}
    </div>
  );
};

// Info Item Component
const InfoItem = ({ label, value, status }) => (
  <div>
    <p className="text-zinc-500 text-xs mb-1">{label}</p>
    <p
      className={`font-medium ${status !== undefined ? (status ? "text-green-400" : "text-yellow-400") : "text-zinc-300"}`}
    >
      {value}
    </p>
  </div>
);

// Empty State Component
const EmptyState = () => (
  <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-zinc-900/30 rounded-2xl border border-zinc-800">
    <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mb-6">
      <Ticket className="w-10 h-10 text-zinc-600" />
    </div>
    <h2 className="text-2xl font-bold text-white mb-2">No bookings yet</h2>
    <p className="text-zinc-400 mb-6 max-w-md">
      Start booking your favorite movies and your tickets will appear here
    </p>
    <a
      href="/movies"
      className="px-6 py-3 bg-primary hover:bg-primary-dull text-white font-medium rounded-lg transition-all shadow-lg hover:shadow-primary/25"
    >
      Browse Movies
    </a>
  </div>
);

export default MyBookings;
