import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { dummyDateTimeData, dummyShowsData } from "../assets/assets";
import { Heart, PlayCircle, Star } from "lucide-react";
import DateSelect from "../components/DateSelect";
import Loading from "../components/Loading";
import MovieCard from "../components/MovieCard";

const MovieDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [show, setShow] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);

  const getShow = async () => {
    const foundShow = dummyShowsData.find((show) => show._id === id);

    if (foundShow) {
      setShow({
        movie: foundShow,
        dateTime: dummyDateTimeData,
      });
    }
  };

  useEffect(() => {
    getShow();
  }, [id]);

  return show ? (
    <div className="min-h-screen pt-24 pb-20 px-6 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Movie Hero Section */}
        <div className="flex flex-col lg:flex-row gap-10 bg-zinc-900/50 rounded-2xl p-8 border border-zinc-800">
          <img
            src={show.movie.poster_path}
            alt={show.movie.title}
            className="rounded-xl h-[450px] w-[300px] object-cover shadow-2xl mx-auto lg:mx-0"
          />

          <div className="flex flex-col gap-4 flex-1">
            <span className="text-primary text-sm font-semibold tracking-wide">
              ENGLISH
            </span>

            <h1 className="text-4xl md:text-5xl font-bold text-balance">
              {show.movie.title}
            </h1>

            <div className="flex items-center gap-2 text-zinc-300">
              <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
              <span className="text-lg font-semibold text-white">
                {show.movie.vote_average.toFixed(1)}
              </span>
              <span>User Rating</span>
            </div>

            <p className="text-zinc-400 leading-relaxed max-w-2xl">
              {show.movie.overview}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
              <span className="px-3 py-1 bg-zinc-800 rounded-md">
                {show.movie.runtime} min
              </span>
              {show.movie.genres.map((genre) => (
                <span
                  key={genre.name}
                  className="px-3 py-1 bg-zinc-800 rounded-md"
                >
                  {genre.name}
                </span>
              ))}
              <span className="px-3 py-1 bg-zinc-800 rounded-md">
                {new Date(show.movie.release_date).getFullYear()}
              </span>
            </div>

            <div className="flex items-center flex-wrap gap-4 mt-6">
              <button className="flex items-center gap-2 px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium rounded-lg border border-zinc-700 hover:border-zinc-600 transition-all">
                <PlayCircle className="w-5 h-5" />
                Watch Trailer
              </button>

              <a
                href="#dateSelect"
                className="px-8 py-3 bg-primary hover:bg-primary-dull text-white text-sm font-medium rounded-lg shadow-lg hover:shadow-primary/25 transition-all"
              >
                Book Tickets
              </a>

              <button
                onClick={() => setIsFavorite(!isFavorite)}
                className="bg-zinc-800 hover:bg-zinc-700 p-3 rounded-lg border border-zinc-700 hover:border-zinc-600 transition-all"
              >
                <Heart
                  className={`w-5 h-5 ${isFavorite ? "fill-primary text-primary" : "text-zinc-400"}`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Cast Section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6">Cast & Crew</h2>
          <div className="overflow-x-auto no-scrollbar pb-4">
            <div className="flex gap-6 w-max">
              {show.movie.casts.slice(0, 12).map((cast, index) => (
                <div
                  key={index}
                  className="flex flex-col items-center text-center group cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-full h-24 w-24 ring-2 ring-zinc-800 group-hover:ring-primary transition-all">
                    <img
                      src={cast.profile_path}
                      alt={cast.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                    />
                  </div>
                  <p className="font-medium text-sm mt-3 max-w-[100px] truncate">
                    {cast.name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Date Selection */}
        <div id="dateSelect" className="mt-16">
          <DateSelect dateTime={show.dateTime} id={id} />
        </div>

        {/* You May Also Like */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {dummyShowsData.slice(0, 4).map((movie, index) => (
              <MovieCard key={index} movie={movie} />
            ))}
          </div>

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
      </div>
    </div>
  ) : (
    <Loading />
  );
};

export default MovieDetails;
