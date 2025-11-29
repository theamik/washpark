import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ClickOutside from "../ClickOutside";

// ⬇️ এখান থেকে ইমপোর্ট করুন
import { logout } from "../../store/authSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";

export default function DropdownUser() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { userInfo } = useAppSelector((s) => s.auth);

  const onLogout = () => {
    dispatch(logout());
    navigate("/login", { replace: true });
  };

  const avatarUrl =
    userInfo?.image ||
    "https://api.dicebear.com/7.x/initials/svg?seed=" + (userInfo?.name || "U");

  return (
    <ClickOutside onClick={() => setOpen(false)} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-3"
      >
        <span className="hidden text-right md:block">
          <span className="block text-sm font-semibold text-gray-900 dark:text-white">
            {userInfo?.name || "User"}
          </span>
          <span className="block text-xs text-gray-500">{userInfo?.role}</span>
        </span>
        <img
          className="h-10 w-10 rounded-full object-cover"
          src={avatarUrl}
          alt="avatar"
        />
        <svg
          className="hidden md:block h-3 w-3"
          viewBox="0 0 12 8"
          fill="currentColor"
        >
          <path d="M0.41 0.91c.33-.33.86-.33 1.18 0L6 5.32 10.41.91c.33-.33.86-.33 1.18 0 .33.33.33.86 0 1.18l-5 5a.83.83 0 01-1.18 0l-5-5A.83.83 0 010.41.91z" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-3 w-64 rounded-md border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-neutral-800">
          <button
            onClick={() => {
              setOpen(false);
              navigate("/profile");
            }}
            className="block w-full text-left px-5 py-3 text-sm hover:bg-gray-50 dark:hover:bg-neutral-700"
          >
            My Profile
          </button>
          <button
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="block w-full text-left px-5 py-3 text-sm hover:bg-gray-50 dark:hover:bg-neutral-700"
          >
            Log Out
          </button>
        </div>
      )}
    </ClickOutside>
  );
}
