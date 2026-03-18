import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { assets } from "../assets/assets";
import Loading from "../components/Loading";
import { ArrowRight, Clock } from "lucide-react";
import isoTimeFormat from "../lib/isoTimeFormat";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const SeatLayout = () => {
  const groupRows = [
    ["A", "B"],
    ["C", "D"],
    ["E", "F"],
    ["G", "H"],
    ["I", "J"],
  ];
  const { id, date } = useParams();
  const { axios, getToken } = useAppContext();
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [show, setShow] = useState(null);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const navigate = useNavigate();

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/api/show/${id}`);
      if (data.success) {
        setShow({
          movie: data.movie,
          dateTime: data.dateTime || {},
        });
      } else {
        toast.error(data.message || "Unable to load show details");
      }
    } catch (error) {
      toast.error(error.message || "Unable to load show details");
    }
  };

  const getOccupiedSeats = async (showId) => {
    try {
      const { data } = await axios.get(`/api/booking/seats/${showId}`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (data.success) {
        setOccupiedSeats(
          Array.isArray(data.occupiedSeats) ? data.occupiedSeats : [],
        );
      }
    } catch (error) {
      toast.error(error.message || "Unable to load occupied seats");
    }
  };

  const onCreateBooking = async () => {
    try {
      if (!selectedTime?.showId || selectedSeats.length === 0) {
        return toast.error("Please select time and seats");
      }
      const { data } = await axios.post(
        "/api/booking/create",
        {
          showId: selectedTime.showId,
          selectedSeats,
        },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );

      if (data.success) {
        window.location.href = data.url;
      }
      else{
        toast.error(data.message)
      }
      /* toast.success("Booking created successfully");
      navigate("/my-bookings");
      scrollTo(0, 0); */
    } catch (error) {
      toast.error(error.message || "Unable to create booking");
    }
  };

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast.error("Please select time first");
    }
    if (occupiedSeats.includes(seatId)) {
      return toast.error("This seat is already booked");
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length >= 5) {
      return toast.error("You can only select 5 seats");
    }
    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((seat) => seat !== seatId)
        : [...prev, seatId],
    );
  };

  const renderSeats = (row, count = 9) => (
    <div className="flex gap-2 mt-2" key={row}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}${i + 1}`;
          const isSelected = selectedSeats.includes(seatId);
          const isOccupied = occupiedSeats.includes(seatId);

          return (
            <button
              key={seatId}
              onClick={() => handleSeatClick(seatId)}
              disabled={isOccupied}
              className={`h-9 w-9 text-xs font-medium rounded-lg border-2 transition-all ${
                isOccupied
                  ? "bg-zinc-700 border-zinc-700 text-zinc-500 cursor-not-allowed"
                  : isSelected
                    ? "bg-primary border-primary text-white shadow-lg scale-110"
                    : "border-zinc-700 hover:border-primary hover:bg-zinc-800 text-zinc-400"
              }`}
            >
              {seatId}
            </button>
          );
        })}
      </div>
    </div>
  );

  useEffect(() => {
    getShow();
  }, [id]);

  useEffect(() => {
    if (selectedTime?.showId) {
      getOccupiedSeats(selectedTime.showId);
      setSelectedSeats([]);
    }
  }, [selectedTime]);

  return show ? (
    <div className="min-h-screen pt-24 pb-20 px-6 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
        {/* Available Timings Sidebar */}
        <div className="lg:w-72 bg-zinc-900 border border-zinc-800 rounded-xl p-6 h-max lg:sticky lg:top-24">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Show Timings
          </h2>

          <div className="space-y-2">
            {show.dateTime[date]?.map((item) => (
              <button
                key={item.time}
                onClick={() => setSelectedTime(item)}
                className={`flex items-center gap-3 px-4 py-3 w-full rounded-lg text-sm font-medium transition-all ${
                  selectedTime?.time === item.time
                    ? "bg-primary text-white shadow-lg"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{isoTimeFormat(item.time)}</span>
              </button>
            ))}
          </div>

          {/* Booking Summary */}
          {selectedSeats.length > 0 && (
            <div className="mt-6 p-4 bg-zinc-800 rounded-lg border border-zinc-700">
              <h3 className="text-sm font-semibold mb-2">Selected Seats</h3>
              <div className="flex flex-wrap gap-2">
                {selectedSeats.map((seat) => (
                  <span
                    key={seat}
                    className="px-2 py-1 bg-primary text-white text-xs rounded-md"
                  >
                    {seat}
                  </span>
                ))}
              </div>
              <p className="text-sm text-zinc-400 mt-3">
                Total:{" "}
                <span className="text-white font-semibold">
                  {selectedSeats.length} seat(s)
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Seats Layout */}
        <div className="flex-1 flex flex-col items-center">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold mb-2">Select Your Seats</h1>
            <p className="text-sm text-zinc-400">
              Choose up to 5 seats for your movie
            </p>
          </div>

          {/* Screen */}
          <div className="mb-12">
            <img
              src={assets.screenImage}
              alt="Cinema Screen"
              className="mx-auto"
            />
            <p className="text-center text-zinc-500 text-xs mt-2 tracking-widest">
              CINEMA SCREEN
            </p>
          </div>

          {/* Seat Map */}
          <div className="flex flex-col items-center text-xs text-zinc-300">
            <div className="grid grid-cols-2 md:grid-cols-1 gap-8 md:gap-3 mb-6">
              {groupRows[0].map((row) => renderSeats(row))}
            </div>

            <div className="grid grid-cols-2 gap-12 md:gap-16">
              {groupRows.slice(1).map((group, idx) => (
                <div key={idx} className="space-y-3">
                  {group.map((row) => renderSeats(row))}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-12 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 border-2 border-zinc-700 rounded-lg"></div>
              <span className="text-zinc-400">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 bg-primary border-2 border-primary rounded-lg"></div>
              <span className="text-zinc-400">Selected</span>
            </div>
          </div>

          {/* Proceed Button */}
          <button
            onClick={onCreateBooking}
            disabled={selectedSeats.length === 0 || !selectedTime}
            className="flex items-center gap-2 mt-12 px-8 py-3.5 bg-primary hover:bg-primary-dull disabled:bg-zinc-700 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-lg hover:shadow-primary/25 transition-all disabled:opacity-50"
          >
            Proceed to Checkout
            <ArrowRight strokeWidth={2.5} className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  ) : (
    <Loading />
  );
};

export default SeatLayout;
