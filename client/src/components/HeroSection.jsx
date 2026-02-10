import { ArrowRight, CalendarIcon, ClockIcon, Play } from "lucide-react";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <div className="relative flex items-center min-h-screen pt-20 pb-16 px-6 md:px-12 lg:px-24 bg-gradient-to-b from-black/60 via-black/40 to-black">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 -z-10">
        <div className='absolute inset-0 bg-[url("/backgroundImage.png")] bg-cover bg-center'></div>
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/60"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
      </div>

      {/* Content */}
      <div className="flex flex-col items-start justify-center gap-5 max-w-2xl">
        <img
          src={assets.marvelLogo}
          alt="Marvel Logo"
          className="h-10 lg:h-12"
        />

        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight">
          Guardians of
          <br />
          the Galaxy
        </h1>

        <div className="flex flex-wrap items-center gap-3 md:gap-4 text-sm text-zinc-300">
          <span className="px-3 py-1 bg-zinc-800/80 rounded-md">Action</span>
          <span className="px-3 py-1 bg-zinc-800/80 rounded-md">Adventure</span>
          <span className="px-3 py-1 bg-zinc-800/80 rounded-md">Sci-Fi</span>
          <div className="flex items-center gap-1.5">
            <CalendarIcon className="w-4 h-4" />
            <span>2025</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ClockIcon className="w-4 h-4" />
            <span>2h 8m</span>
          </div>
        </div>

        <p className="max-w-xl text-base md:text-lg text-zinc-300 leading-relaxed">
          In a post-apocalyptic world where cities ride on wheels and consume
          each other to survive, two people meet in London and try to stop a
          conspiracy.
        </p>

        <div className="flex flex-wrap items-center gap-4 mt-2">
          <button
            onClick={() => {
              navigate("/movies");
              scrollTo(0, 0);
            }}
            className="flex items-center gap-2 px-7 py-3.5 bg-primary hover:bg-primary-dull text-white font-medium rounded-lg shadow-lg hover:shadow-primary/30 transition-all"
          >
            <Play className="w-5 h-5 fill-white" />
            Explore Movies
          </button>

          <button className="px-7 py-3.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-medium rounded-lg border border-white/20 transition-all">
            Watch Trailer
          </button>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;
