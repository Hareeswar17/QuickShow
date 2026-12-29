import React, { useEffect, useMemo, useState } from "react";
import { PlayCircle } from "lucide-react";
import { useAppContext } from "../context/AppContext.js";

const TrailersSection = () => {
  const { shows } = useAppContext();

  const currentShowTrailers = useMemo(() => {
    return (Array.isArray(shows) ? shows : []).slice(0, 8).map((movie) => {
      const title = movie?.title || "Untitled";
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${title} official trailer`,
      )}`;

      return {
        id: movie?._id || title,
        title,
        image:
          movie?.backdrop_path && movie.backdrop_path.startsWith("http")
            ? movie.backdrop_path
            : movie?.backdrop_path
              ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
              : movie?.poster_path && movie.poster_path.startsWith("http")
                ? movie.poster_path
                : movie?.poster_path
                  ? `https://image.tmdb.org/t/p/original${movie.poster_path}`
                  : "",
        videoUrl: movie?.trailerUrl || searchUrl,
        hasDirectTrailer: Boolean(movie?.trailerUrl),
      };
    });
  }, [shows]);

  const [currentTrailer, setCurrentTrailer] = useState(null);

  useEffect(() => {
    setCurrentTrailer((prev) => {
      if (!currentShowTrailers.length) {
        return null;
      }
      if (!prev) {
        return currentShowTrailers[0];
      }
      const stillExists = currentShowTrailers.find(
        (item) => item.id === prev.id,
      );
      return stillExists || currentShowTrailers[0];
    });
  }, [currentShowTrailers]);

  // Convert YouTube URL to embeddable format
  const getEmbedUrl = (url) => {
    if (!url) {
      return "";
    }
    if (url.includes("youtube.com/watch?v=")) {
      const videoId = url.split("v=")[1].split("&")[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes("youtu.be/")) {
      const videoId = url.split("youtu.be/")[1].split("?")[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    return url;
  };

  const isDirectYouTubeTrailer = Boolean(
    currentTrailer?.videoUrl?.includes("youtube.com/watch?v=") ||
    currentTrailer?.videoUrl?.includes("youtu.be/"),
  );

  return (
    <section className="px-6 md:px-12 lg:px-24 py-20 bg-zinc-900/30">
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            Current Shows Trailers
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Watch trailers from movies currently running in QuickShow
          </p>
        </div>

        {currentTrailer ? (
          <>
            <div className="relative aspect-video rounded-xl overflow-hidden bg-black shadow-2xl">
              {isDirectYouTubeTrailer ? (
                <iframe
                  width="100%"
                  height="100%"
                  src={getEmbedUrl(currentTrailer.videoUrl)}
                  title={`${currentTrailer.title} Trailer`}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                ></iframe>
              ) : (
                <div className="relative w-full h-full">
                  <img
                    src={currentTrailer.image}
                    alt={currentTrailer.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center px-4 text-center">
                    <p className="text-white text-xl font-semibold">
                      {currentTrailer.title}
                    </p>
                    <p className="text-zinc-200 text-sm mt-2">
                      Direct trailer not available. Open YouTube results.
                    </p>
                    <a
                      href={currentTrailer.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-white"
                    >
                      <PlayCircle className="w-5 h-5" />
                      Find Trailer
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {currentShowTrailers.map((trailer) => (
                  <button
                    key={trailer.id}
                    className={`relative group aspect-video rounded-lg overflow-hidden transition-all ${
                      currentTrailer?.id === trailer.id
                        ? "ring-2 ring-primary scale-105"
                        : "hover:scale-105 hover:ring-2 hover:ring-zinc-600"
                    }`}
                    onClick={() => setCurrentTrailer(trailer)}
                  >
                    <img
                      src={trailer.image}
                      alt={`${trailer.title} trailer`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <PlayCircle
                        strokeWidth={1.5}
                        className="w-10 h-10 md:w-12 md:h-12 text-white drop-shadow-lg"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-zinc-700 bg-zinc-900/60 px-5 py-10 text-center text-zinc-300">
            No active shows with trailers right now.
          </div>
        )}
      </div>
    </section>
  );
};

export default TrailersSection;
