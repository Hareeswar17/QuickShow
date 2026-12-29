import {
  TrendingUp,
  DollarSign,
  PlayCircle,
  Users,
  StarIcon,
  ThumbsUp,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { dateFormat } from "../../lib/dateFormat";
import { useAppContext } from "../../context/AppContext.js";
import toast from "react-hot-toast";

const Dashboard = () => {
  const { axios, getToken } = useAppContext();
  const currency = import.meta.env.VITE_CURRENCY;

  const [dashboardData, setDashboardData] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    activeShows: [],
    totalUsers: 0,
  });
  const [loading, setLoading] = useState(true);

  const getPosterUrl = (path) => {
    if (!path) return "";
    return path.startsWith("http")
      ? path
      : `https://image.tmdb.org/t/p/w500${path}`;
  };

  const dashboardCards = [
    {
      title: "Total Bookings",
      value: dashboardData.totalBookings || 0,
      icon: TrendingUp,
    },
    {
      title: "Total Revenue",
      value: `${currency || "$"}${dashboardData.totalRevenue || 0}`,
      icon: DollarSign,
    },
    {
      title: "Active Shows",
      value: Array.isArray(dashboardData.activeShows)
        ? dashboardData.activeShows.length
        : dashboardData.activeShows || 0,
      icon: PlayCircle,
    },
    {
      title: "Total Users",
      value: dashboardData.totalUsers || 0,
      icon: Users,
    },
  ];

  const fetchDashboardData = async (showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      const { data } = await axios.get("/api/admin/dashboard", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (!data.success) {
        throw new Error(data.message || "Failed to fetch dashboard data");
      }

      setDashboardData({
        totalBookings: data.dashBoardData?.totalBookings || 0,
        totalRevenue: data.dashBoardData?.totalRevenue || 0,
        activeShows: Array.isArray(data.dashBoardData?.activeShows)
          ? data.dashBoardData.activeShows
          : [],
        totalUsers: data.dashBoardData?.totalUsers || 0,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error(error.message || "Unable to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(true);
    const intervalId = setInterval(() => fetchDashboardData(false), 30000);
    const onShowsUpdated = () => fetchDashboardData(false);
    window.addEventListener("quickshow:shows-updated", onShowsUpdated);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("quickshow:shows-updated", onShowsUpdated);
    };
  }, []);

  return !loading ? (
    <>
      <Title text1="Admin" text2="Dashboard" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {dashboardCards.map((card, index) => (
          <div
            key={index}
            className="flex items-center justify-between px-4 py-4 bg-primary/10 border border-primary/20 rounded-lg hover:bg-primary/15 transition-colors"
          >
            <div>
              <h1 className="text-sm">{card.title}</h1>
              <p className="text-xl font-medium mt-1">{card.value}</p>
            </div>
            <card.icon className="w-6 h-6" />
          </div>
        ))}
      </div>
      <p className="mt-10 text-lg font-medium">Active Shows</p>
      <div className="relative flex flex-wrap gap-6 mt-4 max-w-5xl">
        {dashboardData.activeShows.map((show) => (
          <div
            key={show._id}
            className="w-55 rounded-lg overflow-hidden h-full pb-3 bg-primary/10 border border-primary/20 hover:-translate-y-1 transition duration-300"
          >
            <img
              src={getPosterUrl(show.movie.poster_path)}
              alt=""
              className="h-60 w-full object-cover"
            />
            <p className="font-medium p-2 truncate"> {show.movie.title}</p>
            <div className="flex items-center justify-between px-2">
              <p className="text-lg font-medium">
                {currency} {show.showPrice}
              </p>
              <p className="flex items-center gap-1 text-sm text-gray-400 mt-1 pr-1">
                <StarIcon className="w-4 h-4 text-primary fill-primary" />
                {Number(show.movie.vote_average || 0).toFixed(1)}
              </p>
            </div>
            <div className="px-2 pt-1 flex items-center justify-between text-xs text-zinc-400">
              <p>Age: {show.movie.ageRating || "U/A 13+"}</p>
              <p className="flex items-center gap-1">
                <ThumbsUp className="w-3 h-3" />
                {Number(show.movie.likesCount || 0)}
              </p>
            </div>
            <p className="px-2 pt-2 text-sm text-gray-500">
              {dateFormat(show.showDateTime)}
            </p>
          </div>
        ))}
      </div>
    </>
  ) : (
    <Loading />
  );
};

export default Dashboard;
