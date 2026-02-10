import React from "react";
import { assets } from "../assets/assets";

const Footer = () => {
  return (
    <footer className="px-6 md:px-12 lg:px-24 mt-32 w-full text-zinc-300 border-t border-zinc-800">
      <div className="max-w-[1600px] mx-auto pt-16 pb-8">
        <div className="flex flex-col md:flex-row justify-between w-full gap-12 pb-12 border-b border-zinc-800">
          {/* Brand Section */}
          <div className="md:max-w-md">
            <img alt="QuickShow Logo" className="h-10" src={assets.logo} />
            <p className="mt-6 text-sm text-zinc-400 leading-relaxed">
              Your premier destination for booking movie tickets. Experience the
              best of cinema with QuickShow's seamless booking platform.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <img
                src={assets.googlePlay}
                alt="Get it on Google Play"
                className="h-11 w-auto border border-zinc-700 hover:border-zinc-600 rounded-lg transition cursor-pointer"
              />
              <img
                src={assets.appStore}
                alt="Download on App Store"
                className="h-11 w-auto border border-zinc-700 hover:border-zinc-600 rounded-lg transition cursor-pointer"
              />
            </div>
          </div>

          {/* Links Section */}
          <div className="flex items-start gap-16 md:gap-24">
            <div>
              <h2 className="font-semibold text-white mb-4">Quick Links</h2>
              <ul className="text-sm space-y-3">
                <li>
                  <a href="/" className="hover:text-primary transition">
                    Home
                  </a>
                </li>
                <li>
                  <a href="/movies" className="hover:text-primary transition">
                    Movies
                  </a>
                </li>
                <li>
                  <a href="/" className="hover:text-primary transition">
                    Theaters
                  </a>
                </li>
                <li>
                  <a href="/" className="hover:text-primary transition">
                    About Us
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="font-semibold text-white mb-4">Contact</h2>
              <div className="text-sm space-y-3">
                <p className="hover:text-primary transition cursor-pointer">
                  +1-234-567-890
                </p>
                <p className="hover:text-primary transition cursor-pointer">
                  support@quickshow.com
                </p>
                <p className="text-zinc-400">Mon-Fri: 9AM - 6PM</p>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <p className="pt-8 text-center text-sm text-zinc-500">
          © {new Date().getFullYear()}{" "}
          <a href="/" className="text-primary hover:underline">
            QuickShow
          </a>
          . All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
