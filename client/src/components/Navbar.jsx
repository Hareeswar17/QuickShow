import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { Menu, Search, TicketPlus, X } from "lucide-react";
import { useClerk, UserButton, useUser } from "@clerk/clerk-react";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useUser();
  const { openSignIn } = useClerk();
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 left-0 z-50 w-full backdrop-blur-md bg-black/80 border-b border-zinc-800/50 shadow-lg">
      <div className="flex items-center justify-between px-5 md:px-12 lg:px-24 py-4 max-w-[1600px] mx-auto">
        <Link to="/" className="max-md:flex-1">
          <img
            src={assets.logo}
            alt="QuickShow Logo"
            className="w-32 md:w-36 h-auto"
          />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-1">
          <NavLink to="/" label="Home" />
          <NavLink to="/movies" label="Movies" />
          <NavLink to="/" label="Theaters" />
          <NavLink to="/" label="Releases" />
          <NavLink to="/favorite" label="Favorites" />
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-4 md:gap-6">
          <Search className="max-md:hidden w-5 h-5 text-zinc-400 hover:text-white cursor-pointer transition" />
          {!user ? (
            <button
              onClick={openSignIn}
              className="px-5 py-2 md:px-7 md:py-2.5 bg-primary hover:bg-primary-dull text-white text-sm font-medium rounded-lg shadow-lg hover:shadow-primary/25 transition-all"
            >
              Login
            </button>
          ) : (
            <UserButton>
              <UserButton.MenuItems>
                <UserButton.Action
                  label="My Bookings"
                  labelIcon={<TicketPlus width={15} />}
                  onClick={() => navigate("my-bookings")}
                />
              </UserButton.MenuItems>
            </UserButton>
          )}
          <Menu
            className="md:hidden w-7 h-7 text-zinc-300 cursor-pointer hover:text-white transition"
            onClick={() => setIsOpen(!isOpen)}
          />
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden fixed inset-0 bg-black/95 backdrop-blur-lg transition-all duration-300 ${isOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
      >
        <div className="flex flex-col items-center justify-center h-full gap-8 text-lg font-medium">
          <X
            className="absolute top-6 right-6 w-8 h-8 cursor-pointer text-zinc-300 hover:text-white transition"
            onClick={() => setIsOpen(false)}
          />
          <MobileNavLink to="/" label="Home" onClick={() => setIsOpen(false)} />
          <MobileNavLink
            to="/movies"
            label="Movies"
            onClick={() => setIsOpen(false)}
          />
          <MobileNavLink
            to="/"
            label="Theaters"
            onClick={() => setIsOpen(false)}
          />
          <MobileNavLink
            to="/"
            label="Releases"
            onClick={() => setIsOpen(false)}
          />
          <MobileNavLink
            to="/favorite"
            label="Favorites"
            onClick={() => setIsOpen(false)}
          />
        </div>
      </div>
    </nav>
  );
};

const NavLink = ({ to, label }) => (
  <Link
    to={to}
    onClick={() => scrollTo(0, 0)}
    className="px-4 py-2 text-sm text-zinc-300 hover:text-white hover:bg-zinc-800/50 rounded-lg transition"
  >
    {label}
  </Link>
);

const MobileNavLink = ({ to, label, onClick }) => (
  <Link
    to={to}
    onClick={() => {
      scrollTo(0, 0);
      onClick();
    }}
    className="text-zinc-300 hover:text-primary transition"
  >
    {label}
  </Link>
);

export default Navbar;
