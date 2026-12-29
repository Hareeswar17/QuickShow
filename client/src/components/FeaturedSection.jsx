import { ArrowRight } from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import MovieCard from "./MovieCard";
import { useAppContext } from "../context/AppContext.js";

const FeaturedSection = () => {
  const navigate = useNavigate();
  const { shows } = useAppContext();

  return (
    <section className="px-6 md:px-12 lg:px-24 py-20">
      <div className="max-w-[1600px] mx-auto">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              Now Showing
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Catch the latest blockbusters in theaters
            </p>
          </div>
          <button
            onClick={() => {
              navigate("/movies");
              scrollTo(0, 0);
            }}
            className="group hidden md:flex items-center gap-2 text-sm text-zinc-400 hover:text-primary transition"
          >
            View All
            <ArrowRight className="group-hover:translate-x-1 transition w-4 h-4" />
          </button>
        </div>

        {/* Movies Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {shows.slice(0, 4).map((show) => (
            <MovieCard key={show._id} movie={show} />
          ))}
        </div>

        {/* Show More Button */}
        <div className="flex justify-center mt-12">
          <button
            onClick={() => {
              navigate("/movies");
              scrollTo(0, 0);
            }}
            className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium rounded-lg border border-zinc-700 hover:border-zinc-600 transition-all"
          >
            Show More Movies
          </button>
        </div>
      </div>
    </section>
  );
};

export default FeaturedSection;
