
import { useState } from "react";
import {
    CalendarDays,
    BookOpen,
    Clock,
} from "lucide-react";
import {
    getExamCentres,
    type Examination,
    type ExaminationCentre,
} from "../../services/examService";
import {
    submitApplication,
    saveApplicationPreference,
    type Application,
} from "../../services/applicationService";
interface ExaminationsProps {
    examinations: Examination[];
    applications: Application[];
    candidateId: string;
    loading: boolean;
    error: string;
    onApplicationSubmitted: () => Promise<void>;
}

export default function Examinations({
    examinations,
    applications,
    candidateId,
    loading,
    error,
    onApplicationSubmitted,
}: ExaminationsProps) {
        const [selectedExam, setSelectedExam] = useState<Examination | null>(null);
    const [centres, setCentres] = useState<ExaminationCentre[]>([]);
    const [selectedCentreId, setSelectedCentreId] = useState("");
    const [preferredCity, setPreferredCity] = useState("");
    const [requiresAccessibility, setRequiresAccessibility] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const openApplicationForm = async (exam: Examination) => {
        setSelectedExam(exam);
        setCentres([]);
        setSelectedCentreId("");
        setPreferredCity("");
        setRequiresAccessibility(false);
        setFormError("");
        setSuccessMessage("");

        try {
            const data = await getExamCentres(exam.id);
            setCentres(data);
        } catch {
            setFormError("Unable to load examination centres.");
        }
    };
        const handleApplicationSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!selectedExam || !candidateId) {
            setFormError("Candidate or examination information is missing.");
            return;
        }

        if (!selectedCentreId) {
            setFormError("Please select an examination centre.");
            return;
        }

        setFormLoading(true);
        setFormError("");
        setSuccessMessage("");

        try {
            const application = await submitApplication(
                candidateId,
                selectedExam.id
            );

            await saveApplicationPreference(
                application.id,
                preferredCity,
                selectedCentreId,
                requiresAccessibility
            );

            await onApplicationSubmitted();

            setSuccessMessage("Application submitted successfully!");
            setSelectedExam(null);
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Unable to submit application.";

            setFormError(message);
        } finally {
            setFormLoading(false);
        }
    };
    return (
        <section>
            <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">
                    Available Examinations
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    View examination schedules and application details.
                </p>
            </div>

            {loading ? (
                <p className="text-sm text-slate-500">
                    Loading examinations...
                </p>
            ) : error ? (
                <p className="text-sm text-red-500">{error}</p>
            ) : examinations.length === 0 ? (
                <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center">
                    <BookOpen className="mx-auto text-slate-400" size={32} />
                    <p className="mt-3 text-sm text-slate-500">
                        No examinations available.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {examinations.map((exam) => {
                        const now = new Date();
                        const applicationStart = new Date(exam.applicationStart);
                        const applicationEnd = new Date(exam.applicationEnd);
                        const isApplicationOpen =
                            now >= applicationStart && now <= applicationEnd;
                        const hasApplied = applications.some(
                            (application) => application.examId === exam.id
                        );

                        const hasApplicationStarted = now >= applicationStart;

                        return (
                            <div
                                key={exam.id}
                                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
                            >
                                <div className="mb-4 flex items-start justify-between">
                                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-violet-100 text-violet-600">
                                        <BookOpen size={22} />
                                    </div>

                                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                        {exam.status}
                                    </span>
                                </div>
                                <div className="mb-3">
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${hasApplied
                                                ? "bg-blue-100 text-blue-700"
                                                : "bg-slate-100 text-slate-600"
                                            }`}
                                    >
                                        {hasApplied ? "Applied" : "Not Applied"}
                                    </span>
                                </div>

                                <h3 className="text-lg font-bold text-slate-900">
                                    {exam.title}
                                </h3>

                                <p className="mt-2 text-sm text-slate-500">
                                    Examination Code: {exam.code}
                                </p>

                                <div className="mt-5 flex items-center gap-2 text-sm text-slate-600">
                                    <CalendarDays size={17} className="text-violet-600" />
                                    Exam Date:{" "}
                                    {new Date(exam.examDate).toLocaleDateString("en-GB", {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                    })}
                                </div>

                                <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4">
                                    <p className="text-sm font-semibold text-slate-700">
                                        Application Period
                                    </p>

                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                        <CalendarDays size={15} className="text-violet-600" />
                                        Starts:{" "}
                                        {applicationStart.toLocaleDateString("en-GB")}
                                    </div>

                                    <div className="flex items-center gap-2 text-sm text-slate-600">
                                        <CalendarDays size={15} className="text-violet-600" />
                                        Ends:{" "}
                                        {applicationEnd.toLocaleDateString("en-GB")}
                                    </div>
                                </div>

                                <div className="mt-4 flex items-center gap-2">
                                    <Clock
                                        size={17}
                                        className={
                                            isApplicationOpen
                                                ? "text-emerald-600"
                                                : "text-orange-600"
                                        }
                                    />

                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${isApplicationOpen
                                            ? "bg-emerald-100 text-emerald-700"
                                            : "bg-orange-100 text-orange-700"
                                            }`}
                                    >
                                        {isApplicationOpen
                                            ? "Applications Open"
                                            : hasApplicationStarted
                                                ? "Applications Closed"
                                                : "Applications Not Started"}
                                    </span>
                                </div>

                                {exam.description && (
                                    <p className="mt-4 text-sm leading-6 text-slate-500">
                                        {exam.description}
                                    </p>
                                )}
                                {!hasApplied && isApplicationOpen && (
    <button
        type="button"
        onClick={() => openApplicationForm(exam)}
        className="mt-5 w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
    >
        Apply Now
    </button>
)}
                            </div>
                        );
                    })}
                </div>
            )}
                        {successMessage && (
                <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
                    {successMessage}
                </div>
            )}

            {selectedExam && (
                <div className="mt-8 rounded-2xl border border-violet-200 bg-white p-6 shadow-sm">
                    <h3 className="text-xl font-bold text-slate-900">
                        Apply for {selectedExam.title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Complete your examination application details.
                    </p>

                    <form onSubmit={handleApplicationSubmit} className="mt-6 space-y-5">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Examination Centre
                            </label>

                            <select
                                value={selectedCentreId}
                                onChange={(event) => {
                                    const centre = centres.find(
                                        (item) => item.centre.id === event.target.value
                                    );

                                    setSelectedCentreId(event.target.value);
                                    setPreferredCity(centre?.centre.city ?? "");
                                }}
                                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                                required
                            >
                                <option value="">Select a centre</option>
                                {centres.map((item) => (
                                    <option
                                        key={item.id}
                                        value={item.centre.id}
                                    >
                                        {item.centre.name} — {item.centre.city}
                                    </option>
                                ))}
                            </select>

                            {centres.length === 0 && (
                                <p className="mt-2 text-sm text-orange-600">
                                    No configured centres are available for this examination.
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Preferred City
                            </label>

                            <input
                                type="text"
                                value={preferredCity}
                                onChange={(event) => setPreferredCity(event.target.value)}
                                placeholder="Preferred city"
                                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                            />
                        </div>

                        <label className="flex items-center gap-3 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={requiresAccessibility}
                                onChange={(event) =>
                                    setRequiresAccessibility(event.target.checked)
                                }
                                className="h-4 w-4 rounded"
                            />
                            I require accessibility assistance.
                        </label>

                        {formError && (
                            <p className="text-sm text-red-600">{formError}</p>
                        )}

                        <div className="flex flex-wrap gap-3">
                            <button
                                type="submit"
                                disabled={formLoading || centres.length === 0}
                                className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {formLoading ? "Submitting..." : "Submit Application"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedExam(null);
                                    setFormError("");
                                }}
                                className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
}
