import React, { useState } from "react";
import { dummyTrailers } from "../assets/assets";
import { PlayCircle } from "lucide-react";

const TrailersSection = () => {
  const [currentTrailer, setCurrentTrailer] = useState(dummyTrailers[0]);

  // Convert YouTube URL to embeddable format
  const getEmbedUrl = (url) => {
    if (url.includes("youtube.com/watch?v=")) {
      const videoId = url.split("v=")[1].split("&")[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    return url;
  };

  return (
    <section className="px-6 md:px-12 lg:px-24 py-20 bg-zinc-900/30">
      <div className="max-w-[1200px] mx-auto">
        {/* Section Header */}
        <div className="mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            Latest Trailers
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Preview upcoming releases
          </p>
        </div>

        {/* Main Video Player */}
        <div className="relative aspect-video rounded-xl overflow-hidden bg-black shadow-2xl">
          <iframe
            width="100%"
            height="100%"
            src={getEmbedUrl(currentTrailer?.videoUrl)}
            title="Movie Trailer"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          ></iframe>
        </div>

        {/* Trailer Thumbnails */}
        <div className="mt-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {dummyTrailers.map((trailer, index) => (
              <button
                key={trailer.image}
                className={`relative group aspect-video rounded-lg overflow-hidden transition-all ${
                  currentTrailer === trailer
                    ? "ring-2 ring-primary scale-105"
                    : "hover:scale-105 hover:ring-2 hover:ring-zinc-600"
                }`}
                onClick={() => setCurrentTrailer(trailer)}
              >
                <img
                  src={trailer.image}
                  alt={`Trailer ${index + 1}`}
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
      </div>
    </section>
  );
};

export default TrailersSection;
