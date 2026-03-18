import mongoose from "mongoose";

const expiredShowSchema = new mongoose.Schema(
  {
    originalShowId: { type: String, required: true, unique: true, index: true },
    movie: { type: String, required: true, ref: "Movie" },
    movieTitle: { type: String, required: true },
    showDateTime: { type: Date, required: true, index: true },
    showPrice: { type: Number, required: true },
    seatsBookedCount: { type: Number, default: 0 },
    seatsCancelledCount: { type: Number, default: 0 },
    totalShowsForMovieInWindow: { type: Number, default: 0 },
    playedTimesForMovie: { type: [Date], default: [] },
    archivedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const ExpiredShow = mongoose.model("ExpiredShow", expiredShowSchema);

export default ExpiredShow;
