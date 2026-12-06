
import {
  LayoutDashboard,
  FileText,
  CalendarDays,
  CreditCard,
  Download,
  Upload,
  Award,
} from "lucide-react";
import { NavLink } from "react-router-dom";

const navigationItems = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "My Applications", path: "/applications", icon: FileText },
  { label: "Examinations", path: "/examinations", icon: CalendarDays },
  { label: "Payments", path: "/payments", icon: CreditCard },
  { label: "Admit Cards", path: "/admit-cards", icon: Download },
  { label: "Results", path: "/results", icon: Award },
  { label: "Hub Batch Operations", path: "/hub-batches", icon: Upload },
];

export default function Sidebar() {
  return (
    <aside className="hidden min-h-screen w-64 shrink-0 flex-col bg-[#171c35] p-5 text-white md:flex">
      <div className="mb-10">
        <h1 className="text-2xl font-bold tracking-wide">PARIKSHAHUB</h1>
        <p className="mt-1 text-xs text-slate-400">
          Examination Portal
        </p>
      </div>

      <nav className="space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  isActive
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
