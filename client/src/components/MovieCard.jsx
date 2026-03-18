import React from "react";
import { useNavigate } from "react-router-dom";
import { Star } from "lucide-react";

const MovieCard = ({ movie }) => {
  const navigate = useNavigate();
  const getImageUrl = (path) => {
    if (!path) return "";
    return path.startsWith("http")
      ? path
      : `https://image.tmdb.org/t/p/w780${path}`;
  };

  return (
    <div className="group flex flex-col bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-700 hover:shadow-xl hover:shadow-black/50 transition-all duration-300 w-full cursor-pointer">
      {/* Movie Poster */}
      <div className="relative overflow-hidden aspect-[16/10]">
        <img
          onClick={() => {
            navigate(`/movies/${movie._id}`);
            scrollTo(0, 0);
          }}
          src={getImageUrl(movie.backdrop_path)}
          alt={movie.title}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
        />
        {/* Rating Badge */}
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 bg-black/80 backdrop-blur-sm rounded-lg text-sm font-medium">
          <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
          <span className="text-white">
            {Number(movie.vote_average || 0).toFixed(1)}
          </span>
        </div>
      </div>

      {/* Movie Info */}
      <div className="p-4 flex flex-col gap-2 flex-grow">
        <h3 className="font-semibold text-base text-white truncate group-hover:text-primary transition">
          {movie.title}
        </h3>

        <p className="text-xs text-zinc-400">
          {new Date(movie.release_date).getFullYear()} •{" "}
          {(movie.genres || [])
            .slice(0, 2)
            .map((genre) => genre.name)
            .join(", ")}{" "}
          • {movie.runtime || 0}m
        </p>

        {/* Action Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/movies/${movie._id}`);
            scrollTo(0, 0);
          }}
          className="mt-3 w-full px-4 py-2.5 text-sm bg-primary hover:bg-primary-dull text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all"
        >
          Book Tickets
        </button>
      </div>
    </div>
  );
};

export default MovieCard;
