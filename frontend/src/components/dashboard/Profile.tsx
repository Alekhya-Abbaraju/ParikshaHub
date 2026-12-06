
import { useState } from "react";
import { Camera, Loader2, Upload } from "lucide-react";
import { uploadCandidatePhoto } from "../../services/candidateService";

interface ProfileProps {
  name: string;
  email: string;
  candidateId: string;
  photoUrl: string | null;
  onPhotoUpdated: () => Promise<void>;
}

const API_ORIGIN = "http://localhost:5000";

export default function Profile({
  name,
  email,
  candidateId,
  photoUrl,
  onPhotoUpdated,
}: ProfileProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleUpload = async () => {
    if (!selectedPhoto) {
      setError("Please select a JPG or PNG photo.");
      return;
    }

    if (!["image/jpeg", "image/png"].includes(selectedPhoto.type)) {
      setError("Only JPG and PNG images are supported.");
      return;
    }

    if (selectedPhoto.size > 5 * 1024 * 1024) {
      setError("Photo size must be 5 MB or less.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      await uploadCandidatePhoto(candidateId, selectedPhoto);
      await onPhotoUpdated();

      setSelectedPhoto(null);
      setMessage("Photo updated. Your admit card has been queued for regeneration.");
    } catch (err) {
      console.error("Photo upload failed:", err);
      setError("Unable to update photo. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">My Profile</h2>
        <p className="mt-1 text-sm text-slate-500">
          View and update your registered candidate information.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-100 text-violet-700">
            {photoUrl ? (
              <img
                src={`${API_ORIGIN}${photoUrl}`}
                alt={`${name}'s profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-3xl font-bold">
                {name.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900">{name}</h3>
            <p className="text-sm text-slate-500">Registered Candidate</p>
            <p className="mt-1 text-xs text-emerald-600">
              {photoUrl ? "Profile photo uploaded" : "No profile photo"}
            </p>
          </div>
        </div>

        <div className="mb-7 rounded-xl border border-slate-100 bg-slate-50 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Camera size={18} className="text-violet-600" />
            <h3 className="font-semibold text-slate-800">Update Profile Photo</h3>
          </div>

          <p className="mb-4 text-xs text-slate-500">
            Upload a JPG or PNG image up to 5 MB. Your admit card will be
            regenerated with the updated photo.
          </p>

          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => {
              setSelectedPhoto(event.target.files?.[0] ?? null);
              setError("");
              setMessage("");
            }}
            className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-100 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-violet-700 hover:file:bg-violet-200"
          />

          {selectedPhoto && (
            <p className="mt-2 text-xs text-slate-500">
              Selected: {selectedPhoto.name}
            </p>
          )}

          <button
            type="button"
            onClick={handleUpload}
            disabled={!selectedPhoto || uploading}
            className="mt-4 flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Upload size={16} />
            )}
            {uploading ? "Uploading..." : "Upload Photo"}
          </button>

          {message && (
            <p className="mt-3 text-sm text-emerald-700">{message}</p>
          )}

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Full Name
            </p>
            <p className="mt-1 font-medium text-slate-800">{name}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Email Address
            </p>
            <p className="mt-1 font-medium text-slate-800">{email}</p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Candidate ID
            </p>
            <p className="mt-1 break-all font-medium text-slate-800">
              {candidateId}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase text-slate-400">
              Account Type
            </p>
            <p className="mt-1 font-medium text-slate-800">Candidate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
