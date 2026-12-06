
import api from "./api";

export interface AdmitCard {
  id: string;
  applicationId: string;
  rollNumber: string;
  status: "PENDING" | "GENERATING" | "GENERATED" | "FAILED" | "INVALIDATED";
  fileUrl: string | null;
  generatedAt: string | null;
}

export const getAdmitCard = async (
  applicationId: string
): Promise<AdmitCard> => {
  const response = await api.get(`/admit-cards/${applicationId}`);
  return response.data.data;
};
