
import { useState } from "react";
import { FileText, Search } from "lucide-react";
import type { Application } from "../../services/applicationService";

interface MyApplicationsProps {
    applications: Application[];
    loading: boolean;
    error: string;
}

export default function MyApplications({
    applications,
    loading,
    error,
}: MyApplicationsProps) {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");


    const filteredApplications = applications.filter((application) => {
        const matchesSearch =
            application.exam.title.toLowerCase().includes(search.toLowerCase()) ||
            application.exam.code.toLowerCase().includes(search.toLowerCase());

        const matchesStatus =
            statusFilter === "ALL" || application.status === statusFilter;

        return matchesSearch && matchesStatus;
    });
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    const totalPages = Math.ceil(filteredApplications.length / itemsPerPage);

    const startIndex = (currentPage - 1) * itemsPerPage;

    const paginatedApplications = filteredApplications.slice(
        startIndex,
        startIndex + itemsPerPage
    );


    return (
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">
                    My Applications
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    Track your examination applications and their status.
                </p>
            </div>

            <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        type="text"
                        placeholder="Search by exam name or code..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(e) => {
  setStatusFilter(e.target.value);
  setCurrentPage(1);
}}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                >
                    <option value="ALL">All Statuses</option>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="REJECTED">Rejected</option>
                </select>
            </div>

            {loading ? (
                <p className="text-sm text-slate-500">Loading applications...</p>
            ) : error ? (
                <p className="text-sm text-red-500">{error}</p>
            ) : filteredApplications.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                    No applications match your search or filter.
                </p>
            ) : (
                <div className="space-y-4">
                    {paginatedApplications.map((application) => (
                        <div
                            key={application.id}
                            className="flex flex-col gap-4 rounded-xl border border-slate-100 p-5 sm:flex-row sm:items-center"
                        >
                            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600">
                                <FileText size={22} />
                            </div>

                            <div className="min-w-0 flex-1">
                                <h3 className="font-semibold text-slate-900">
                                    {application.exam.title}
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Exam Code: {application.exam.code}
                                </p>

                                <p className="mt-1 text-sm text-slate-500">
                                    Exam Date:{" "}
                                    {new Date(application.exam.examDate).toLocaleDateString("en-GB")}
                                </p>

                                <p className="mt-2 break-all text-xs text-slate-400">
                                    Application ID: {application.id}
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                    Submitted:{" "}
                                    {new Date(application.submittedAt).toLocaleDateString("en-GB")}
                                </p>
                            </div>

                            <span
                                className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${application.status === "ACCEPTED"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : application.status === "REJECTED"
                                        ? "bg-red-100 text-red-700"
                                        : application.status === "UNDER_REVIEW"
                                            ? "bg-orange-100 text-orange-700"
                                            : "bg-blue-100 text-blue-700"
                                    }`}
                            >
                                {application.status.replace("_", " ")}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            {!loading && !error && (
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-slate-400">
                        Showing {filteredApplications.length === 0 ? 0 : startIndex + 1}
                        {" - "}
                        {Math.min(startIndex + itemsPerPage, filteredApplications.length)}
                        {" of "}
                        {filteredApplications.length} applications
                    </p>

                    {totalPages > 1 && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                                disabled={currentPage === 1}
                                className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Previous
                            </button>

                            <span className="text-sm text-slate-600">
                                Page {currentPage} of {totalPages}
                            </span>

                            <button
                                onClick={() =>
                                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                                }
                                disabled={currentPage === totalPages}
                                className="rounded-lg border border-slate-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}