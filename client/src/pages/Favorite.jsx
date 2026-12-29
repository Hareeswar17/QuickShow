import React from "react";
import MovieCard from "../components/MovieCard";
import { Heart } from "lucide-react";
import { useAppContext } from "../context/AppContext.js";

const Favorite = () => {
  const { favoriteMovies } = useAppContext();

  return favoriteMovies.length > 0 ? (
    <div className="min-h-screen pt-24 pb-20 px-5 md:px-12 lg:px-24">
      <div className="max-w-[1600px] mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center gap-3">
            <Heart className="w-8 h-8 text-primary fill-primary" />
            Your Favorites
          </h1>
          <p className="text-zinc-400">Movies you've saved for later</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {favoriteMovies.map((movie, index) => (
            <MovieCard movie={movie} key={movie._id || index} />
          ))}
        </div>
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-screen gap-4">
      <Heart className="w-16 h-16 text-zinc-600" />
      <h1 className="text-2xl font-semibold text-zinc-400">No favorites yet</h1>
      <p className="text-zinc-500">Start adding movies to your favorites</p>
    </div>
  );
};

export default Favorite;
