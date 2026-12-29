import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PlayCircle, Star, ThumbsUp } from "lucide-react";
import DateSelect from "../components/DateSelect";
import Loading from "../components/Loading";
import MovieCard from "../components/MovieCard";
import { useAppContext } from "../context/AppContext.js";
import toast from "react-hot-toast";

const MovieDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { axios, shows, favoriteMovies, fetchFavoriteMovies, getToken } =
    useAppContext();
  const [show, setShow] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewInput, setReviewInput] = useState({ rating: 5, comment: "" });
  const [submittingReview, setSubmittingReview] = useState(false);

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/api/show/${id}`);
      if (data.success) {
        setShow({ movie: data.movie, dateTime: data.dateTime || {} });
      } else {
        toast.error(data.message || "Unable to load movie details");
      }
    } catch (error) {
      toast.error(error.message || "Unable to load movie details");
    }
  };

  const getImageUrl = (path, size = "w780") => {
    if (!path) return "";
    return path.startsWith("http")
      ? path
      : `https://image.tmdb.org/t/p/${size}${path}`;
  };

  const onToggleFavorite = async () => {
    try {
      const { data } = await axios.post(
        "/api/user/update-favorites",
        { movieId: id },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (!data.success) {
        throw new Error(data.message || "Failed to update favorites");
      }

      await fetchFavoriteMovies();
      setShow((prev) => {
        if (!prev?.movie) return prev;
        const nextLikes = isFavorite
          ? Math.max(0, Number(prev.movie.likesCount || 0) - 1)
          : Number(prev.movie.likesCount || 0) + 1;
        return { ...prev, movie: { ...prev.movie, likesCount: nextLikes } };
      });
      setIsFavorite((prev) => !prev);
    } catch (error) {
      toast.error(error.message || "Please sign in to manage favorites");
    }
  };

  const getMovieReviews = async () => {
    try {
      const { data } = await axios.get(`/api/user/movies/${id}/reviews`);
      if (data.success) {
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setShow((prev) => {
          if (!prev?.movie) return prev;
          return {
            ...prev,
            movie: {
              ...prev.movie,
              reviewSummary: data.reviewSummary ||
                prev.movie.reviewSummary || { avgRating: 0, totalReviews: 0 },
            },
          };
        });
      }
    } catch (error) {
      console.log(error.message);
    }
  };

  const onSubmitReview = async () => {
    try {
      setSubmittingReview(true);
      const { data } = await axios.post(
        "/api/user/movies/review",
        {
          movieId: id,
          rating: Number(reviewInput.rating),
          comment: reviewInput.comment,
        },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to submit review");
      }

      toast.success("Review submitted");
      setReviewInput({ rating: 5, comment: "" });
      await getMovieReviews();
    } catch (error) {
      toast.error(error.message || "Please sign in to submit a review");
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    getShow();
    getMovieReviews();
  }, [id]);

  useEffect(() => {
    setIsFavorite(favoriteMovies.some((movie) => movie._id === id));
  }, [favoriteMovies, id]);

  return show ? (
    <div className="min-h-screen pt-24 pb-20 px-6 md:px-12 lg:px-24">
      <div className="max-w-7xl mx-auto">
        {/* Movie Hero Section */}
        <div className="flex flex-col lg:flex-row gap-10 bg-zinc-900/50 rounded-2xl p-8 border border-zinc-800">
          <img
            src={getImageUrl(show.movie.poster_path, "w500")}
            alt={show.movie.title}
            className="rounded-xl h-[450px] w-[300px] object-cover shadow-2xl mx-auto lg:mx-0"
          />

          <div className="flex flex-col gap-4 flex-1">
            <span className="text-primary text-sm font-semibold tracking-wide">
              {(
                show.movie.availableLanguages || [
                  show.movie.original_language || "EN",
                ]
              ).join(" • ")}
            </span>

            <h1 className="text-4xl md:text-5xl font-bold text-balance">
              {show.movie.title}
            </h1>

            <div className="flex items-center gap-2 text-zinc-300">
              <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
              <span className="text-lg font-semibold text-white">
                {Number(show.movie.vote_average || 0).toFixed(1)}
              </span>
              <span>User Rating</span>
            </div>

            <div className="flex items-center gap-3 text-sm text-zinc-300">
              <span className="px-3 py-1 bg-zinc-800 rounded-md">
                Age: {show.movie.ageRating || "U/A 13+"}
              </span>
              <span className="px-3 py-1 bg-zinc-800 rounded-md">
                Reviews: {show.movie.reviewSummary?.avgRating || 0}/5 (
                {show.movie.reviewSummary?.totalReviews || 0})
              </span>
            </div>

            <p className="text-zinc-400 leading-relaxed max-w-2xl">
              {show.movie.overview}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
              <span className="px-3 py-1 bg-zinc-800 rounded-md">
                {show.movie.runtime} min
              </span>
              {(show.movie.genres || []).map((genre) => (
                <span
                  key={genre.id || genre.name}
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
                onClick={onToggleFavorite}
                className="bg-zinc-800/90 hover:bg-zinc-700 px-3.5 py-2 rounded-lg border border-zinc-700 hover:border-zinc-500 transition-all duration-200 flex items-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0"
              >
                <ThumbsUp
                  className={`w-5 h-5 ${isFavorite ? "fill-primary text-primary" : "text-zinc-400"}`}
                />
                <span className="text-sm text-zinc-200">
                  {Number(show.movie.likesCount || 0)}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 max-w-3xl bg-zinc-900/50 rounded-2xl p-5 border border-zinc-800">
          <h2 className="text-2xl font-bold mb-4">Community Reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-3 items-end">
            <div>
              <label className="text-sm text-zinc-400">Rating</label>
              <select
                value={reviewInput.rating}
                onChange={(e) =>
                  setReviewInput((prev) => ({
                    ...prev,
                    rating: e.target.value,
                  }))
                }
                className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2"
              >
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Very Good</option>
                <option value={3}>3 - Good</option>
                <option value={2}>2 - Fair</option>
                <option value={1}>1 - Poor</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-zinc-400">Comment</label>
              <input
                value={reviewInput.comment}
                onChange={(e) =>
                  setReviewInput((prev) => ({
                    ...prev,
                    comment: e.target.value,
                  }))
                }
                placeholder="Share your thoughts"
                className="mt-1 w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2"
              />
            </div>
            <button
              onClick={onSubmitReview}
              disabled={submittingReview}
              className="h-[42px] px-5 bg-primary hover:bg-primary-dull rounded-lg text-white disabled:opacity-50"
            >
              {submittingReview ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>

        <div className="mt-6 relative">
          <div className="pointer-events-none absolute left-0 top-0 h-full w-12 bg-gradient-to-r from-black/90 to-transparent z-10" />
          <div className="pointer-events-none absolute right-0 top-0 h-full w-12 bg-gradient-to-l from-black/90 to-transparent z-10" />

          <div className="overflow-x-auto no-scrollbar">
            <div className="flex gap-4 min-w-max px-1 py-1">
              {reviews.length > 0 ? (
                reviews.map((review, index) => (
                  <div
                    key={`${review.userId}-${index}`}
                    className="w-[280px] shrink-0 rounded-xl bg-zinc-900/70 border border-zinc-800 p-4 transition-all duration-200 hover:border-zinc-600 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{review.userName}</p>
                      <p className="text-sm text-yellow-400">
                        {review.rating}/5
                      </p>
                    </div>
                    <p className="text-sm text-zinc-300 mt-2 line-clamp-4">
                      {review.comment || "No comment"}
                    </p>
                  </div>
                ))
              ) : (
                <div className="w-[280px] rounded-xl bg-zinc-900/50 border border-zinc-800 p-4 text-zinc-400">
                  No reviews yet. Be the first to review.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cast Section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6">Cast & Crew</h2>
          <div className="overflow-x-auto no-scrollbar pb-4">
            <div className="flex gap-6 w-max">
              {(show.movie.casts || []).slice(0, 12).map((cast, index) => (
                <div
                  key={cast.id || index}
                  className="flex flex-col items-center text-center group cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-full h-24 w-24 ring-2 ring-zinc-800 group-hover:ring-primary transition-all">
                    <img
                      src={getImageUrl(cast.profile_path, "w185")}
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
            {shows
              .filter((movie) => movie._id !== id)
              .slice(0, 4)
              .map((movie, index) => (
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
