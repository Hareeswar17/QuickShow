import React from "react";
import MovieCard from "../components/MovieCard";
import { Film } from "lucide-react";
import { useAppContext } from "../context/AppContext.js";

const Movies = () => {
  const { shows } = useAppContext();

  return shows.length > 0 ? (
    <div className="min-h-screen pt-24 pb-20 px-5 md:px-12 lg:px-24">
      <div className="max-w-[1600px] mx-auto">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Now Showing</h1>
          <p className="text-zinc-400">
            Book your tickets for the latest releases
          </p>
        </div>

        {/* Movies Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {shows.map((movie, index) => (
            <MovieCard movie={movie} key={movie._id || index} />
          ))}
        </div>
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center h-screen gap-4">
      <Film className="w-16 h-16 text-zinc-600" />
      <h1 className="text-2xl font-semibold text-zinc-400">
        No movies available
      </h1>
      <p className="text-zinc-500">Check back later for new releases</p>
    </div>
  );
};

export default Movies;
