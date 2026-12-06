
import { useState } from "react";
import {
  Bell,
  Search,
  UserRound,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface HeaderProps {
  title: string;
  candidateName?: string;
  candidateEmail?: string;
}

export default function Header({
  title,
  candidateName,
  candidateEmail,
}: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome to your candidate portal.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Search"
          className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600"
        >
          <Search size={18} />
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600"
        >
          <Bell size={18} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="cursor-pointer flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-violet-700">
              <UserRound size={20} />
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {candidateName || "Candidate"}
              </p>
              <p className="max-w-36 truncate text-xs text-slate-500">
                {candidateEmail || "Candidate account"}
              </p>
            </div>

            <ChevronDown size={16} className="text-slate-500" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/profile");
                }}
                className="cursor-pointer flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                <UserRound size={17} />
                My Profile
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                disabled
                title="Login and session management are not implemented yet"
                className="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
