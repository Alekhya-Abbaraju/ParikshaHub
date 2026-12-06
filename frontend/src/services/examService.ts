import api from "./api";

export interface Examination {
  id: string;
  title: string;
  code: string;
  description?: string;
  applicationStart: string;
  applicationEnd: string;
  examDate: string;
  status: string;
}

export interface ExaminationCentre {
  id: string;
  centre: {
    id: string;
    name: string;
    code: string;
    city: string;
    address: string;
    hasAccessibilityFacilities: boolean;
  };
}

export const getAllExams = async (): Promise<Examination[]> => {
  const response = await api.get("/exams");
  return response.data.data;
};

export const getExamCentres = async (
  examId: string
): Promise<ExaminationCentre[]> => {
  const response = await api.get(`/allocations/exams/${examId}/centres`);
  return response.data.data;
};