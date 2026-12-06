import { useState } from "react";
import api from "../../services/api";

interface BatchResponse {
  success: boolean;
  message: string;
  data: any;
}

export default function HubBatchUpload() {
  const [hubId, setHubId] = useState("HUB-A");
  const [batchHash, setBatchHash] = useState("SCENARIO7-BATCH-20261206-001");
  const [batchId, setBatchId] = useState("2e54d4cd-ad6a-4ee4-a427-a238f2743b23");
  const [totalChunks, setTotalChunks] = useState(2);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [candidateId, setCandidateId] = useState("4042171e-a875-40e7-9007-03ea93c703d1");
  const [examId, setExamId] = useState("8367dd7e-b333-44cd-ba5e-127901f2e9f5");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<BatchResponse>) => {
    setBusy(true);
    setMessage("");
    try {
      const response = await action();
      setResult(response.data);
      setMessage(response.message || "Operation successful");
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
        error.message ||
        "Request failed"
      );
    } finally {
      setBusy(false);
    }
  };

  const startBatch = () =>
    run(async () => {
      const response = await api.post("/hub-batches", {
        hubId,
        batchHash,
        totalChunks,
      });
      setBatchId(response.data.data.batch.id);
      return response.data;
    });

  const uploadChunk = () =>
    run(async () => {
      const response = await api.post(`/hub-batches/${batchId}/chunks`, {
        chunkIndex,
        records: [{ candidateId, examId }],
      });
      return response.data;
    });

  const completeBatch = () =>
    run(async () => {
      const response = await api.post(`/hub-batches/${batchId}/complete`);
      return response.data;
    });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Hub Operations</h2>
        <p className="mt-1 text-sm text-slate-500">
          Admin workspace for bulk examination application ingestion, resumable uploads and duplicate prevention.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-slate-800">Batch details</h3>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-600">
            Hub ID
            <input value={hubId} onChange={e => setHubId(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3" />
          </label>

          <label className="text-sm font-medium text-slate-600">
            Batch hash / identifier
            <input value={batchHash} onChange={e => setBatchHash(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3" />
          </label>

          <label className="text-sm font-medium text-slate-600">
            Total chunks
            <input type="number" min={1} value={totalChunks}
              onChange={e => setTotalChunks(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border p-3" />
          </label>

          <label className="text-sm font-medium text-slate-600">
            Batch ID
            <input value={batchId} onChange={e => setBatchId(e.target.value)}
              placeholder="Generated when batch starts"
              className="mt-1 w-full rounded-lg border p-3" />
          </label>
        </div>

        <button disabled={busy || !hubId || !batchHash || totalChunks < 1}
          onClick={startBatch}
          className="rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50">
          Start / Resume Batch
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="font-semibold text-slate-800">Upload a chunk</h3>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-600">
            Chunk index
            <input type="number" min={0} max={totalChunks - 1}
              value={chunkIndex}
              onChange={e => setChunkIndex(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border p-3" />
          </label>

          <label className="text-sm font-medium text-slate-600">
            Candidate ID
            <input value={candidateId}
              onChange={e => setCandidateId(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3" />
          </label>

          <label className="text-sm font-medium text-slate-600 md:col-span-2">
            Examination ID
            <input value={examId} onChange={e => setExamId(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3" />
          </label>
        </div>

        <button disabled={busy || !batchId || !candidateId || !examId ||
          chunkIndex < 0 || chunkIndex >= totalChunks}
          onClick={uploadChunk}
          className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
          Upload Chunk
        </button>

        <p className="text-xs text-slate-500">
          Upload one chunk at a time. Change the chunk index and candidate ID for the next chunk.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h3 className="font-semibold text-slate-800">Batch finalization</h3>
        <button disabled={busy || !batchId}
          onClick={completeBatch}
          className="rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
          Complete Batch
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-700">{message}</p>
          {result && (
            <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-emerald-300">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
