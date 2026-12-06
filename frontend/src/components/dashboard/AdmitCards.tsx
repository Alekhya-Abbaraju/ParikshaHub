
import { Download, FileText } from "lucide-react";
import type { AdmitCard } from "../../services/admitCardService";

interface AdmitCardsProps {
  admitCards: AdmitCard[];
  loading: boolean;
}

export default function AdmitCards({
  admitCards,
  loading,
}: AdmitCardsProps) {
  return (
    <section>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">
          My Admit Cards
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          View your admit card generation status and download PDFs.
        </p>
      </div>

      {loading ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500 shadow-sm">
          Loading admit cards...
        </p>
      ) : admitCards.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
          <FileText className="mx-auto text-slate-400" size={32} />
          <p className="mt-3 text-sm text-slate-500">
            No admit cards available yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {admitCards.map((card) => (
            <div
              key={card.id}
              className="flex flex-col gap-4 rounded-xl border border-slate-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Roll Number: {card.rollNumber}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Status: {card.status}
                </p>

                {card.generatedAt && (
                  <p className="mt-1 text-xs text-slate-400">
                    Generated:{" "}
                    {new Date(card.generatedAt).toLocaleDateString("en-GB")}
                  </p>
                )}
              </div>

              {card.status === "GENERATED" && card.fileUrl ? (
                <a
                  href={`http://localhost:5000${card.fileUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-fit items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700"
                >
                  <Download size={16} />
                  Download Admit Card
                </a>
              ) : (
                <span
                  className={`w-fit rounded-full px-3 py-1.5 text-xs font-medium ${
                    card.status === "FAILED"
                      ? "bg-red-100 text-red-700"
                      : "bg-orange-100 text-orange-700"
                  }`}
                >
                  {card.status === "FAILED"
                    ? "Generation Failed"
                    : "Generating..."}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
