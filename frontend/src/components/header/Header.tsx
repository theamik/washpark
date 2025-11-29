// src/components/header/Header.tsx
import { Link } from "react-router-dom";
import DarkModeSwitcher from "./DarkModeSwitcher";
import DropdownMessage from "./DropdownMessage";
import DropdownNotification from "./DropdownNotification";
import DropdownUser from "./DropdownUser";
import Logo from "../../images/logo/logo.svg";

type HeaderProps = {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
};

export default function Header({ sidebarOpen, setSidebarOpen }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-700 dark:bg-neutral-900">
      <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-3 px-4 py-3">
        {/* Left: hamburger + brand (lg: hamburger hidden) */}
        <div className="flex items-center gap-2">
          {/* Hamburger Toggle (shows on <lg) */}
          <button
            aria-label="Toggle sidebar"
            aria-controls="sidebar"
            aria-expanded={sidebarOpen}
            onClick={(e) => {
              e.stopPropagation();
              setSidebarOpen(!sidebarOpen);
            }}
            className="lg:hidden rounded-md border border-gray-300 bg-white p-2 shadow-sm hover:bg-gray-50 dark:border-gray-700 dark:bg-neutral-800"
          >
            {/* simple 3-bar icon that morphs a bit */}
            <span className="block h-4 w-4">
              <span
                className={`block h-[2px] w-4 bg-gray-800 transition-all dark:bg-white ${
                  sidebarOpen ? "translate-y-[6px] rotate-45" : ""
                }`}
              />
              <span
                className={`mt-[4px] block h-[2px] w-4 bg-gray-800 transition-opacity dark:bg-white ${
                  sidebarOpen ? "opacity-0" : "opacity-100"
                }`}
              />
              <span
                className={`mt-[4px] block h-[2px] w-4 bg-gray-800 transition-all dark:bg-white ${
                  sidebarOpen ? "-translate-y-[6px] -rotate-45" : ""
                }`}
              />
            </span>
          </button>

          {/* Compact logo on mobile */}
          <Link to="/" className="lg:hidden">
            <img src={Logo} alt="SoftMariyam" className="h-7 w-auto" />
          </Link>
        </div>

        {/* Center: search */}
        <div className="relative flex-1 max-w-[720px]">
          <input
            className="w-full rounded-lg border border-gray-300 bg-white px-10 py-2.5 text-sm outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-brand/30 dark:border-gray-700 dark:bg-neutral-800 dark:text-white"
            placeholder="Type to search..."
          />
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M12.9 14.32a8 8 0 111.41-1.41l4.39 4.38-1.41 1.42-4.39-4.39zM8 14a6 6 0 100-12 6 6 0 000 12z"
              clipRule="evenodd"
            />
          </svg>
        </div>

        {/* Right: actions */}
        <nav className="flex items-center gap-3">
          <DarkModeSwitcher />
          <DropdownNotification />
          <DropdownMessage />
          <DropdownUser />
        </nav>
      </div>
    </header>
  );
}
