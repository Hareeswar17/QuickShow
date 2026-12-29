import { CalendarIcon, ClockIcon, Play, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext.js";

const HeroSection = () => {
  const navigate = useNavigate();
  const { featuredMovie, shows } = useAppContext();

  const fallbackMovie = {
    title: "Guardians of the Galaxy",
    genres: [
      { id: "action", name: "Action" },
      { id: "adventure", name: "Adventure" },
      { id: "sci-fi", name: "Sci-Fi" },
    ],
    release_date: "2025-01-01",
    runtime: 128,
    overview:
      "In a post-apocalyptic world where cities ride on wheels and consume each other to survive, two people meet in London and try to stop a conspiracy.",
    likesCount: 0,
    backdrop_path: "/backgroundImage.png",
  };

  const topLikedFromShows = [...(shows || [])].sort((a, b) => {
    const likesDiff = Number(b?.likesCount || 0) - Number(a?.likesCount || 0);
    if (likesDiff !== 0) return likesDiff;

    const aDate = new Date(a?.nextShow || 0).getTime();
    const bDate = new Date(b?.nextShow || 0).getTime();
    return bDate - aDate;
  })[0];

  const movie = featuredMovie || topLikedFromShows || fallbackMovie;

  const normalizeImagePath = (path) => {
    if (!path) return null;
    const value = String(path).trim();
    if (!value) return null;

    const lowered = value.toLowerCase();
    if (lowered === "null" || lowered === "undefined" || lowered === "nan") {
      return null;
    }

    return value;
  };

  const getImageUrl = (path, fallback = "/backgroundImage.png") => {
    const normalizedPath = normalizeImagePath(path);
    if (!normalizedPath) return fallback;

    if (normalizedPath.startsWith("http")) {
      return normalizedPath;
    }

    // Keep explicit local assets untouched.
    if (normalizedPath === "/backgroundImage.png") {
      return normalizedPath;
    }

    // TMDB paths are usually stored like "/abc123.jpg".
    if (normalizedPath.startsWith("/")) {
      return `https://image.tmdb.org/t/p/original${normalizedPath}`;
    }

    return `https://image.tmdb.org/t/p/original/${normalizedPath}`;
  };

  const [isBackdropError, setIsBackdropError] = useState(false);

  useEffect(() => {
    setIsBackdropError(false);
  }, [movie?.backdrop_path]);

  const primaryBackdrop = getImageUrl(
    movie.backdrop_path,
    getImageUrl(movie.poster_path, "/backgroundImage.png"),
  );
  const fallbackBackdrop = getImageUrl(
    movie.poster_path,
    "/backgroundImage.png",
  );

  const backdropSrc = isBackdropError ? fallbackBackdrop : primaryBackdrop;

  const releaseYear = movie.release_date
    ? new Date(movie.release_date).getFullYear()
    : "-";

  const runtimeText =
    Number(movie.runtime || 0) > 0
      ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m`
      : "TBA";

  return (
    <div className="relative overflow-hidden flex items-center min-h-screen pt-20 pb-16 px-6 md:px-12 lg:px-24">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img
          src={backdropSrc}
          alt={movie.title}
          onError={() => {
            if (!isBackdropError) {
              setIsBackdropError(true);
            }
          }}
          className="w-full h-full object-cover object-center scale-105 brightness-180 contrast-150 saturate-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/35"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_45%,rgba(255,255,255,0.16),transparent_65%)]"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-start justify-center gap-5 max-w-2xl">
        <span className="px-3 py-1 rounded-md bg-primary/15 text-primary text-sm font-medium border border-primary/25">
          Most Liked Right Now
        </span>

        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight">
          {movie.title}
        </h1>

        <div className="flex flex-wrap items-center gap-3 md:gap-4 text-sm text-zinc-300">
          {(movie.genres || []).slice(0, 3).map((genre) => (
            <span
              key={genre.id || genre.name}
              className="px-3 py-1 bg-zinc-800/80 rounded-md"
            >
              {genre.name}
            </span>
          ))}
          <div className="flex items-center gap-1.5">
            <CalendarIcon className="w-4 h-4" />
            <span>{releaseYear}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ClockIcon className="w-4 h-4" />
            <span>{runtimeText}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ThumbsUp className="w-4 h-4" />
            <span>{Number(movie.likesCount || 0)} likes</span>
          </div>
        </div>

        <p className="max-w-xl text-base md:text-lg text-zinc-300 leading-relaxed">
          {movie.overview}
        </p>

        <div className="flex flex-wrap items-center gap-4 mt-2">
          <button
            onClick={() => {
              navigate(movie?._id ? `/movies/${movie._id}` : "/movies");
              scrollTo(0, 0);
            }}
            className="flex items-center gap-2 px-7 py-3.5 bg-primary hover:bg-primary-dull text-white font-medium rounded-lg shadow-lg hover:shadow-primary/30 transition-all"
          >
            <Play className="w-5 h-5 fill-white" />
            {movie?._id ? "Book Tickets" : "Explore Movies"}
          </button>

          <button
            onClick={() => {
              navigate(movie?._id ? `/movies/${movie._id}` : "/movies");
              scrollTo(0, 0);
            }}
            className="px-7 py-3.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-medium rounded-lg border border-white/20 transition-all"
          >
            View Details
          </button>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;
