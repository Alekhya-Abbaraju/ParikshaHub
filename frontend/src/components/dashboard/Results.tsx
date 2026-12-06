import { useEffect, useState } from "react";
import api from "../../services/api";
import type { Application } from "../../services/applicationService";

type Revision = {
  revision: number; publishedAt: string; reason: string;
  rawMarks: number; normalizedMarks: number;
  correctCount: number; wrongCount: number; blankCount: number; droppedCount: number;
};
type CandidateResult = { applicationId: string; revisions: Revision[] };

export default function Results({ applications, loading }: {
  applications: Application[]; loading: boolean;
}) {
  const [results, setResults] = useState<CandidateResult[]>([]);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setFetching(true);
      const found = await Promise.all(applications.map(async (application) => {
        try {
          const response = await api.get(`/scoring/answer-sheets/${application.id}/results`);
          return response.data.data as CandidateResult;
        } catch { return null; }
      }));
      if (active) {
        setResults(found.filter((item): item is CandidateResult => item !== null && item.revisions.length > 0));
        setFetching(false);
      }
    };
    if (!loading) void load();
    return () => { active = false; };
  }, [applications, loading]);

  if (loading || fetching) return <p className="rounded-xl bg-white p-6 text-sm text-slate-500">Loading published results...</p>;
  return <section>
    <div className="mb-6">
      <h2 className="text-xl font-bold text-slate-900">My Examination Results</h2>
      <p className="mt-1 text-sm text-slate-500">Only officially published result revisions are shown here.</p>
    </div>
    {results.length === 0 ? <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-medium text-slate-700">No results published yet.</p>
      <p className="mt-2 text-xs text-slate-500">Your result will appear here after the examination authority publishes it.</p>
    </div> : results.map((item) => {
      const latest = item.revisions[item.revisions.length - 1];
      return <article key={item.applicationId} className="mb-4 rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900">{applications.find((a) => a.id === item.applicationId)?.exam.title ?? "Examination"}</h3>
            <p className="mt-1 text-xs text-slate-500">Published {new Date(latest.publishedAt).toLocaleString("en-IN")}</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Published · Revision {latest.revision}</span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Normalized marks</p><p className="mt-1 text-xl font-bold">{latest.normalizedMarks}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Correct</p><p className="mt-1 text-xl font-bold">{latest.correctCount}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Wrong</p><p className="mt-1 text-xl font-bold">{latest.wrongCount}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Blank</p><p className="mt-1 text-xl font-bold">{latest.blankCount}</p></div>
        </div>
        {item.revisions.length > 1 && <div className="mt-4 border-t pt-3"><p className="text-xs font-semibold text-slate-600">Revision history</p>{item.revisions.map((revision) => <p key={revision.revision} className="mt-1 text-xs text-slate-500">Revision {revision.revision}: {revision.reason} · {revision.normalizedMarks} marks</p>)}</div>}
      </article>;
    })}
  </section>;
}
