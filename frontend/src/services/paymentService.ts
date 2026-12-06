
import api from "./api";

export interface Payment {
  id: string;
  applicationId: string;
  amount: string;
  currency: string;
  status:
    | "PENDING"
    | "SUCCESS"
    | "FAILED"
    | "TIMED_OUT"
    | "REFUNDED";
  provider: string;
  idempotencyKey: string;
  gatewayReference: string | null;
  createdAt: string;
  updatedAt: string;
}

export const APPLICATION_FEE = 500;

export const initiatePayment = async (
  applicationId: string,
  idempotencyKey: string
): Promise<Payment> => {
  const response = await api.post("/payments", {
    applicationId,
    amount: APPLICATION_FEE,
    idempotencyKey,
  });

  return response.data.data;
};

export const getPaymentById = async (
  paymentId: string
): Promise<Payment> => {
  const response = await api.get(`/payments/${paymentId}`);
  return response.data.data;
};

export const getPaymentsByApplicationId = async (
  applicationId: string
): Promise<Payment[]> => {
  const response = await api.get(
    `/payments/application/${applicationId}`
  );

  return response.data.data;
};
export const simulatePaymentCallback = async (
  paymentId: string,
  status: "SUCCESS" | "FAILED"
): Promise<Payment> => {
  const response = await api.post("/payments/callback", {
    paymentId,
    gatewayReference: `MOCK-${paymentId.slice(0, 8)}-${Date.now()}`,
    status,
  });

  return response.data.data;
};