
import {
  FileText,
  Clock,
  CheckCircle2,
  ClipboardList,
  ArrowUpRight,
  Search,
  Download,
} from "lucide-react";

import type { Application } from "../../services/applicationService";
import type { AdmitCard } from "../../services/admitCardService";
import type { Payment } from "../../services/paymentService";

interface DashboardProps {
  applications: Application[];
  admitCards: AdmitCard[];
  payments: Payment[];
  loading: boolean;
  error: string;
  onNavigate: (path: string) => void;
}

export default function Dashboard({
  applications,
  admitCards,
  loading,
  error,
  onNavigate,
}: DashboardProps) {
  const stats = [
    {
      label: "Total Applications",
      value: applications.length,
      note: "Applications submitted",
      icon: FileText,
      color: "bg-violet-100 text-violet-600",
    },
    {
      label: "Under Review",
      value: applications.filter(
        (app) => app.status === "UNDER_REVIEW"
      ).length,
      note: "Awaiting approval",
      icon: Clock,
      color: "bg-orange-100 text-orange-600",
    },
    {
      label: "Accepted",
      value: applications.filter(
        (app) => app.status === "ACCEPTED"
      ).length,
      note: "Approved applications",
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-600",
    },
    {
      label: "Admit Cards",
      value: admitCards.length,
      note: "Generated or processing",
      icon: Download,
      color: "bg-blue-100 text-blue-600",
    },
  ];

  return (
    <>
      <section className="relative mb-7 overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-700 to-violet-500 p-7 text-white md:p-10">
        <div className="relative z-10 max-w-xl">
          <p className="text-[10px] font-bold tracking-[2px] text-violet-200">
            CANDIDATE PORTAL
          </p>
          <h2 className="mt-3 text-2xl font-bold md:text-3xl">
            Your journey starts here.
          </h2>
          <p className="mt-3 text-sm leading-6 text-violet-100">
            Manage applications, track examination updates and download
            your admit cards.
          </p>
          <button
            onClick={() => onNavigate("/examinations")}
            className="mt-6 flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-xs font-bold text-indigo-700 transition hover:bg-violet-50 cursor-pointer"
          >
            Explore Examinations <ArrowUpRight size={16} />
          </button>
        </div>

        <ClipboardList
          size={150}
          strokeWidth={1}
          className="absolute right-12 top-1/2 hidden -translate-y-1/2 text-white/20 md:block"
        />
      </section>

      <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
          >
            <div className={`mb-4 grid h-10 w-10 place-items-center rounded-xl ${stat.color}`}>
              <stat.icon size={20} />
            </div>
            <p className="text-xs text-slate-500">{stat.label}</p>
            <h3 className="my-2 text-2xl font-bold text-slate-900">
              {loading ? "..." : stat.value}
            </h3>
            <p className="text-[11px] text-slate-400">{stat.note}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="mb-7 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">My Applications</h3>
              <p className="mt-1 text-xs text-slate-500">
                Track your examination applications
              </p>
            </div>
            <button
              onClick={() => onNavigate("/applications")}
              className="cursor-pointer text-xs font-bold text-violet-600"
            >
              View All
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading applications...</p>
          ) : error ? (
            <p className="text-sm text-red-500">{error}</p>
          ) : applications.length === 0 ? (
            <p className="text-sm text-slate-500">No applications found.</p>
          ) : (
            <div className="space-y-4">
              {applications.slice(0, 5).map((application) => (
                <div
                  key={application.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600">
                    <FileText size={22} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-slate-800">
                      {application.exam.title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500">
                      {application.exam.code} ·{" "}
                      {new Date(application.exam.examDate).toLocaleDateString()}
                    </p>
                    <p className="mt-2 break-all text-[11px] text-slate-500">
                      Application ID: {application.id}
                    </p>
                  </div>

                  <span className="w-fit rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
                    {application.status.replace("_", " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-slate-900">Quick Actions</h3>
          <p className="mb-5 mt-1 text-xs text-slate-500">
            Frequently used services
          </p>

          {[
            { icon: FileText, label: "View Applications", path: "/applications" },
            { icon: Search, label: "Find Examinations", path: "/examinations" },
            { icon: Download, label: "Download Admit Card", path: "/admit-cards" },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => onNavigate(action.path)}
              className="cursor-pointer flex w-full items-center gap-3 border-t border-slate-100 py-4 text-left text-xs text-slate-600 transition hover:text-violet-600"
            >
              <action.icon size={18} />
              <span className="flex-1">{action.label}</span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
