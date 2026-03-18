import mongoose from "mongoose";

const favoriteSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // Clerk user ID
    movieId: { type: String, required: true }, // Movie ID
  },
  { timestamps: true }
);

// Ensure one favorite per user per movie combination
favoriteSchema.index({ userId: 1, movieId: 1 }, { unique: true });

const Favorite = mongoose.model('Favorite', favoriteSchema);
export default Favorite;
