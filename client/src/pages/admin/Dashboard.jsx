import { TrendingUp, DollarSign, PlayCircle, Users } from "lucide-react";
import React, { useEffect, useState } from "react";
import { dummyDashboardData } from "../../assets/assets";
import Loading from "../../components/loading";
import Title from "../../components/admin/Title";

const Dashboard = () => {
  const currency = import.meta.env.VITE_CURRENCY;

  const [dashboardData, setDashboardData] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    activeShows: [],
    totalUser: 0,
  });
  const [loading, setLoading] = useState(true);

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
      value: dashboardData.totalUser || 0,
      icon: Users,
    },
  ];

  const fetchDashboardData = async () => {
    try {
      console.log("Dashboard data:", dummyDashboardData);
      setDashboardData(
        dummyDashboardData || {
          totalBookings: 0,
          totalRevenue: 0,
          activeShows: [],
          totalUser: 0,
        }
      );
      setLoading(false);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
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
    </>
  ) : (
    <Loading />
  );
};

export default Dashboard;
