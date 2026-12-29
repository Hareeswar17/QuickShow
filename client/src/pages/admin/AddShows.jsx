import React, { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { CheckIcon, Delete, Star } from "lucide-react";
import { useAppContext } from "../../context/AppContext.js";
import { dummyShowsData } from "../../assets/assets";
import toast from "react-hot-toast";

const AddShows = () => {
  const { axios, getToken, user, fetchShows } = useAppContext();
  const currency = import.meta.env.VITE_CURRENCY;
  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [dateTimeSelection, setDateTimeSelection] = useState({});
  const [dateTimeInput, setDateTimeInput] = useState("");
  const [showPrice, setShowPrice] = useState("");
  const [addingShow, setAddingShow] = useState(false);

  const getPosterUrl = (path) => {
    if (!path) return "";
    return path.startsWith("http")
      ? path
      : `https://image.tmdb.org/t/p/w300${path}`;
  };

  const fetchNowPlayingMovies = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.get("/api/show/now-playing", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (data.success) {
        setNowPlayingMovies(Array.isArray(data.movies) ? data.movies : []);
      } else {
        setNowPlayingMovies(dummyShowsData);
        setError(data.message || "Using sample movies (API unavailable).");
      }
    } catch (error) {
      console.error("Error fetching movies:", error);
      setError("Unable to load now playing movies. Using sample movies.");
      setNowPlayingMovies(dummyShowsData);
    } finally {
      setLoading(false);
    }
  };
  const handleDateTimeAdd = () => {
    if (!dateTimeInput) return;
    const selectedDateTime = new Date(dateTimeInput);
    if (Number.isNaN(selectedDateTime.getTime())) {
      toast.error("Invalid date/time selected");
      return;
    }
    if (selectedDateTime <= new Date()) {
      toast.error("Please select a future date/time");
      return;
    }
    const [date, time] = dateTimeInput.split("T");
    if (!date || !time) return;

    setDateTimeSelection((prev) => {
      const times = prev[date] || [];
      if (!times.includes(time)) {
        return { ...prev, [date]: [...times, time] };
      }
      return prev;
    });
  };
  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time);
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [date]: filteredTimes,
      };
    });
  };

  const handleSubmit = async () => {
    try {
      setAddingShow(true);
      if (
        !selectedMovie ||
        Object.keys(dateTimeSelection).length === 0 ||
        !showPrice
      ) {
        toast.error("Missing required fields");
        return;
      }
      const showsInput = Object.entries(dateTimeSelection).map(
        ([date, time]) => ({
          date,
          time,
        }),
      );
      const payload = {
        movieId: selectedMovie,
        showsInput,
        showPrice: Number(showPrice),
      };
      const { data } = await axios.post("/api/show/add", payload, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (data.success) {
        toast.success(data.message || "Show added successfully");
        fetchShows();
        window.dispatchEvent(new Event("quickshow:shows-updated"));
        setSelectedMovie(null);
        setDateTimeSelection({});
        setDateTimeInput("");
        setShowPrice("");
      } else {
        toast.error(data.message || "Unable to add show");
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error("An error occurred. Please try again.");
    } finally {
      setAddingShow(false);
    }
  };
  useEffect(() => {
    fetchNowPlayingMovies();
  }, [user]);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="p-6">
      <Title text1="Add" text2="Shows" />
      <p className="mt-10 text-lg font-medium">Now Playing Movies</p>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      {!error && nowPlayingMovies.length === 0 && (
        <p className="mt-2 text-sm text-gray-400">
          No movies found. Try again later.
        </p>
      )}
      <div className="pb-4">
        <div className="group mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {nowPlayingMovies.map((movie) => (
            <div
              key={movie.id || movie._id}
              className={`relative cursor-pointer group-hover:not-hover:opacity-40 hover:-translate-y-1 transition duration-300 ${
                selectedMovie === (movie._id || movie.id)
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-black/40"
                  : ""
              }`}
              onClick={() => setSelectedMovie(movie._id || movie.id)}
            >
              <img
                src={getPosterUrl(movie.poster_path)}
                alt=""
                className="w-full h-60 object-cover rounded-md bg-zinc-900"
              />
              <div className="text-sm flex items-center justify-between p-2 bg-black/70 w-full absolute bottom-0 left-0">
                <p className="flex items-center gap-1 text-gray-400">
                  <Star className="w-4 h-4 text-primary fill-primary" />
                  {Number(movie.vote_average || 0).toFixed(1)}
                </p>
                <p className="text-gray-300"> {movie.vote_count || 0} </p>
              </div>
              {selectedMovie === (movie._id || movie.id) && (
                <div className="absolute top-2 right-2 flex items-center justify-center bg-primary h-6 w-6 rounded-full">
                  <CheckIcon className="w-4 h-4 text-white" strokeWidth={2.5} />
                </div>
              )}
            </div>
          ))}
        </div>
        {/* Movie Details Section */}
        {selectedMovie && (
          <div className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded-lg">
            {(() => {
              const movie = nowPlayingMovies.find(
                (m) => (m._id || m.id) === selectedMovie,
              );
              return movie ? (
                <div className="flex items-center gap-4">
                  <img
                    src={getPosterUrl(movie.poster_path)}
                    alt={movie.title}
                    className="w-16 h-20 object-cover rounded"
                  />
                  <div>
                    <h3 className="font-medium">{movie.title}</h3>
                    <p className="text-gray-400 text-sm">
                      Release:{" "}
                      {new Date(movie.release_date).toLocaleDateString()}
                    </p>
                    <p className="text-gray-400 text-sm">
                      Rating: {movie.vote_average.toFixed(1)}/10
                    </p>
                  </div>
                </div>
              ) : null;
            })()}
          </div>
        )}
      </div>

      {/* Show Configuration Section */}
      <div className="mt-8 space-y-6">
        {!selectedMovie && (
          <p className="text-sm text-gray-400">
            Select a movie above to configure the show.
          </p>
        )}
        <div>
          <label className="block text-sm font-medium mb-2">Show Price</label>
          <div className="inline-flex items-center gap-2 border border-gray-600 px-3 py-2 rounded-md">
            <p className="text-gray-400 text-sm">{currency}</p>
            <input
              min={0}
              type="number"
              value={showPrice}
              onChange={(e) => setShowPrice(e.target.value)}
              placeholder="Enter show price"
              className="outline-none bg-transparent"
              disabled={!selectedMovie}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Select Date and Time
          </label>
          <div className="inline-flex gap-3 border border-gray-600 p-1 pl-3 rounded-lg">
            <input
              type="datetime-local"
              value={dateTimeInput}
              onChange={(e) => setDateTimeInput(e.target.value)}
              className="outline-none rounded-md bg-transparent"
              disabled={!selectedMovie}
            />
            <button
              onClick={handleDateTimeAdd}
              className="bg-primary/80 text-white px-3 py-2 text-sm rounded-lg hover:bg-primary cursor-pointer transition-colors"
              disabled={!dateTimeInput || !selectedMovie}
            >
              Add Time
            </button>
          </div>
        </div>

        {Object.keys(dateTimeSelection).length > 0 && (
          <div className="mt-6">
            <h3 className="mb-3 font-medium">Selected Date-Time Slots</h3>
            <div className="space-y-3">
              {Object.entries(dateTimeSelection).map(([date, times]) => (
                <div key={date} className="p-3 bg-gray-800/20 rounded-lg">
                  <div className="font-medium text-primary mb-2">
                    {new Date(date).toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {times.map((time) => (
                      <div
                        key={time}
                        className="bg-primary/10 border border-primary/30 px-3 py-1 flex items-center rounded-full"
                      >
                        <span className="text-sm">{time}</span>
                        <Delete
                          onClick={() => handleRemoveTime(date, time)}
                          size={14}
                          className="ml-2 text-red-400 hover:text-red-300 cursor-pointer transition-colors"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={
            addingShow ||
            !selectedMovie ||
            !showPrice ||
            Object.keys(dateTimeSelection).length === 0
          }
          className="bg-primary text-white px-8 py-3 mt-6 rounded-lg hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {addingShow ? "Adding..." : "Add Show"}
        </button>
      </div>
    </div>
  );
};

export default AddShows;
