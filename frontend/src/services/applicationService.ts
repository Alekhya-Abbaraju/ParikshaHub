
import api from "./api";

export interface Exam {
  id: string;
  title: string;
  code: string;
  description: string;
  examDate: string;
  status: string;
}

export interface Application {
  id: string;
  candidateId: string;
  examId: string;
  status: "SUBMITTED" | "UNDER_REVIEW" | "ACCEPTED" | "REJECTED";
  submittedAt: string;
  candidate: {
    id: string;
    name: string;
    email: string;
  };
  exam: Exam;
}


export const getAllApplications = async (): Promise<Application[]> => {
  const response = await api.get("/applications");
  return response.data.data;
};

export const getApplicationsByCandidateId = async (
  candidateId: string
): Promise<Application[]> => {
  const response = await api.get(
    `/applications/candidate/${candidateId}`
  );
  return response.data.data;
};

export const submitApplication = async (
  candidateId: string,
  examId: string
): Promise<Application> => {
  const response = await api.post("/applications", {
    candidateId,
    examId,
  });

  return response.data.data;
};
export const saveApplicationPreference = async (
  applicationId: string,
  preferredCity: string,
  preferredCentreId: string,
  requiresAccessibility: boolean
) => {
  const response = await api.post("/allocations/preferences", {
    applicationId,
    preferredCity,
    preferredCentreId,
    requiresAccessibility,
  });

  return response.data.data;
};