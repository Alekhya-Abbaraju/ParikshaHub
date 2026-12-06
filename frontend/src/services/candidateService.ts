
import api from "./api";

export interface Candidate {
  id: string;
  name: string;
  email: string;
  photoUrl: string | null;
  createdAt: string;
}

export const getAllCandidates = async (): Promise<Candidate[]> => {
  const response = await api.get("/candidates");
  return response.data.data;
};

export const getCandidateByEmail = async (
  email: string
): Promise<Candidate | undefined> => {
  const candidates = await getAllCandidates();
  return candidates.find(
    (candidate) => candidate.email.toLowerCase() === email.toLowerCase()
  );
};

export const getCandidateById = async (
  id: string
): Promise<Candidate> => {
  const response = await api.get(`/candidates/${id}`);
  return response.data.data;
};

export const uploadCandidatePhoto = async (
  candidateId: string,
  photo: File
) => {
  const formData = new FormData();
  formData.append("photo", photo);

  const response = await api.patch(
    `/candidates/${candidateId}/photo`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};
