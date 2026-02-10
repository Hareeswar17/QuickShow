import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const DateSelect = ({ dateTime, id }) => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);

  const onBookHandler = () => {
    if (!selected) {
      return toast.error("Please select a date");
    }
    navigate(`/movies/${id}/${selected}`);
    scrollTo(0, 0);
  };

  return (
    <div id="dateSelect" className="mt-8">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Calendar className="w-6 h-6 text-primary" />
        Select Date & Time
      </h2>

      <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6 p-6 md:p-8 bg-zinc-900 border border-zinc-800 rounded-xl">
        <div className="flex-1 w-full">
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-zinc-800 rounded-lg transition">
              <ChevronLeft className="w-5 h-5 text-zinc-400 hover:text-primary transition" />
            </button>

            <div className="flex-1 overflow-x-auto no-scrollbar">
              <div className="flex gap-3 pb-2">
                {Object.keys(dateTime).map((date) => (
                  <button
                    onClick={() => setSelected(date)}
                    key={date}
                    className={`flex flex-col items-center justify-center min-w-[70px] h-20 rounded-lg font-medium transition-all ${
                      selected === date
                        ? "bg-primary text-white shadow-lg scale-105"
                        : "bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600"
                    }`}
                  >
                    <span className="text-xs text-zinc-400 mb-1">
                      {new Date(date).toLocaleDateString("en-US", {
                        weekday: "short",
                      })}
                    </span>
                    <span className="text-2xl font-bold">
                      {new Date(date).getDate()}
                    </span>
                    <span
                      className={`text-xs ${
                        selected === date ? "text-white" : "text-zinc-500"
                      }`}
                    >
                      {new Date(date).toLocaleDateString("en-US", {
                        month: "short",
                      })}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button className="p-2 hover:bg-zinc-800 rounded-lg transition">
              <ChevronRight className="w-5 h-5 text-zinc-400 hover:text-primary transition" />
            </button>
          </div>
        </div>

        <div className="flex-shrink-0 w-full lg:w-auto">
          <button
            onClick={onBookHandler}
            className="w-full lg:w-auto bg-primary hover:bg-primary-dull text-white px-10 py-3.5 rounded-lg font-medium shadow-lg hover:shadow-primary/25 transition-all"
          >
            Book Tickets
          </button>
        </div>
      </div>
    </div>
  );
};

export default DateSelect;
