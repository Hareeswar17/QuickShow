import React, { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { dateFormat } from "../../lib/dateFormat";
import { useAppContext } from "../../context/AppContext.js";
import toast from "react-hot-toast";

const ShowsTable = ({ shows, currency }) => (
  <div className="max-w-4xl mt-4 overflow-x-auto">
    <table className="w-full border-collapse rounded-md overflow-hidden">
      <thead>
        <tr className="bg-primary/20 text-left text-white">
          <th className="p-2 font-medium pl-5">Movie Name</th>
          <th className="p-2 font-medium">Show Time</th>
          <th className="p-2 font-medium">Total Bookings</th>
          <th className="p-2 font-medium">Earnings</th>
        </tr>
      </thead>
      <tbody className="text-sm font-light">
        {shows.map((show, index) => (
          <tr
            key={
              show._id ||
              `${show.movie?._id || "movie"}-${show.showDateTime}-${index}`
            }
            className="border-b border-primary/10 bg-primary/5 even:bg-primary/10"
          >
            <td className="p-2 min-w-45 pl-5">{show.movie?.title || "-"}</td>
            <td className="p-2">{dateFormat(show.showDateTime)}</td>
            <td className="p-2">
              {Object.keys(show.occupiedSeats || {}).length}
            </td>
            <td className="p-2">
              {currency}{" "}
              {Object.keys(show.occupiedSeats || {}).length *
                (show.showPrice || 0)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const ListShows = () => {
  const { axios, getToken } = useAppContext();
  const currency = import.meta.env.VITE_CURRENCY;
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);

  const getAllShows = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const { data } = await axios.get("/api/admin/all-shows", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setShows(data.shows || []);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    getAllShows(true);

    const intervalId = setInterval(() => getAllShows(false), 10000);

    const onShowsUpdated = () => {
      getAllShows(false);
    };
    window.addEventListener("quickshow:shows-updated", onShowsUpdated);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("quickshow:shows-updated", onShowsUpdated);
    };
  }, []);

  const nowTimestamp = Date.now();
  const nowPlayingShows = shows.filter(
    (show) => new Date(show.showDateTime).getTime() >= nowTimestamp,
  );
  const expiredShows = shows.filter(
    (show) => new Date(show.showDateTime).getTime() < nowTimestamp,
  );

  return !loading ? (
    <>
      <Title text1="List" text2="Shows" />

      <div className="mt-6">
        <h3 className="text-lg font-semibold">
          Now Playing Shows ({nowPlayingShows.length})
        </h3>
        {nowPlayingShows.length > 0 ? (
          <ShowsTable shows={nowPlayingShows} currency={currency} />
        ) : (
          <p className="text-sm text-zinc-400 mt-3">No now playing shows.</p>
        )}
      </div>

      <div className="mt-10">
        <h3 className="text-lg font-semibold">
          Expired Shows ({expiredShows.length})
        </h3>
        {expiredShows.length > 0 ? (
          <ShowsTable shows={expiredShows} currency={currency} />
        ) : (
          <p className="text-sm text-zinc-400 mt-3">No expired shows.</p>
        )}
      </div>
    </>
  ) : (
    <Loading />
  );
};

export default ListShows;
