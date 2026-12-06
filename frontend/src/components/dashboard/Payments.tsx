
import { useState } from "react";
import type { Application } from "../../services/applicationService";
import {
  APPLICATION_FEE,
  type Payment,
} from "../../services/paymentService";

interface PaymentsProps {
  payments: Payment[];
  applications: Application[];
  loading: boolean;
  onInitiatePayment: (applicationId: string) => Promise<Payment>;
  onRefreshPayments: () => Promise<void>;
  onSimulatePayment: (
    paymentId: string,
    status: "SUCCESS" | "FAILED"
  ) => Promise<void>;
}

export default function Payments({
  payments,
  applications,
  loading,
  onInitiatePayment,
  onRefreshPayments,
  onSimulatePayment,
}: PaymentsProps) {
  const [initiatingId, setInitiatingId] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<
    "SUCCESS" | "FAILED" | ""
  >("");
  const [activePayment, setActivePayment] = useState<Payment | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const successfulPayments = payments.filter(
    (payment) => payment.status === "SUCCESS"
  ).length;

  const failedPayments = payments.filter(
    (payment) =>
      payment.status === "FAILED" || payment.status === "TIMED_OUT"
  ).length;

  const getApplicationPayment = (applicationId: string) =>
    payments
      .filter((payment) => payment.applicationId === applicationId)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )[0];

  const handlePay = async (applicationId: string) => {
    setError("");
    setMessage("");
    setInitiatingId(applicationId);
    setActivePayment(null);

    try {
      const payment = await onInitiatePayment(applicationId);

      setMessage(
        `Payment ${payment.id.slice(0, 8).toUpperCase()} created.`
      );

      if (payment.status === "PENDING") {
        setActivePayment(payment);
      }
    } catch (err) {
      console.error("Payment initiation failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to initiate payment. Please try again."
      );
    } finally {
      setInitiatingId("");
    }
  };

  const handleSimulatePayment = async (
    status: "SUCCESS" | "FAILED"
  ) => {
    if (!activePayment) return;

    setError("");
    setMessage("");
    setProcessingStatus(status);

    try {
      await onSimulatePayment(activePayment.id, status);
      setActivePayment(null);
      setMessage(
        status === "SUCCESS"
          ? "Payment successful! Your transaction has been confirmed."
          : "Payment failed. You can retry the payment."
      );
    } catch (err) {
      console.error("Mock payment callback failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process the mock payment. Please try again."
      );
    } finally {
      setProcessingStatus("");
    }
  };

  const handleRefresh = async () => {
    setError("");
    setMessage("");
    setRefreshing(true);

    try {
      await onRefreshPayments();
      setMessage("Payment history refreshed.");
    } catch (err) {
      console.error("Payment refresh failed:", err);
      setError("Unable to refresh payment history.");
    } finally {
      setRefreshing(false);
    }
  };

  const getStatusStyle = (status: Payment["status"]) => {
    switch (status) {
      case "SUCCESS":
        return "bg-green-100 text-green-700";
      case "FAILED":
        return "bg-red-100 text-red-700";
      case "PENDING":
        return "bg-amber-100 text-amber-700";
      case "TIMED_OUT":
        return "bg-orange-100 text-orange-700";
      case "REFUNDED":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Payments
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pay examination application fees and track your transactions.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing || loading || processingStatus !== ""}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh Status"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700"
        >
          {message}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Payments</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {payments.length}
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Successful</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {successfulPayments}
          </p>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Failed / Timed Out</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {failedPayments}
          </p>
        </div>
      </div>

      {activePayment && (
        <div className="mb-8 rounded-xl border border-blue-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Mock Payment Gateway
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Demo transaction · No real money will be charged
              </p>
            </div>

            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
              PAYMENT PENDING
            </span>
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Application fee</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              ₹{Number(activePayment.amount).toLocaleString("en-IN")}
            </p>

            <p className="mt-3 text-xs text-slate-500">
              Payment ID: {activePayment.id}
            </p>
          </div>

          <p className="my-4 text-sm text-slate-600">
            Choose a simulated gateway response to complete this demo
            transaction.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleSimulatePayment("SUCCESS")}
              disabled={processingStatus !== ""}
              className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processingStatus === "SUCCESS"
                ? "Processing..."
                : "Simulate Successful Payment"}
            </button>

            <button
              onClick={() => handleSimulatePayment("FAILED")}
              disabled={processingStatus !== ""}
              className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processingStatus === "FAILED"
                ? "Processing..."
                : "Simulate Failed Payment"}
            </button>
          </div>
        </div>
      )}

      <div className="mb-8">
        <h3 className="mb-3 text-lg font-semibold text-slate-900">
          Application Fees
        </h3>

        {loading ? (
          <div className="rounded-xl bg-white p-6 text-center text-slate-500">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-xl bg-white p-6 text-center text-slate-500">
            No applications available for payment.
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((application) => {
              const latestPayment = getApplicationPayment(application.id);
              const paid = payments.some(
                (payment) =>
                  payment.applicationId === application.id &&
                  payment.status === "SUCCESS"
              );
              const pending = latestPayment?.status === "PENDING";
              const timedOut = latestPayment?.status === "TIMED_OUT";

              return (
                <div
                  key={application.id}
                  className="flex flex-col justify-between gap-4 rounded-xl bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <h4 className="font-semibold text-slate-800">
                      {application.exam.title}
                    </h4>
                    <p className="mt-1 text-sm text-slate-500">
                      Application: {application.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Application status: {application.status}
                    </p>

                    {latestPayment && (
                      <p className="mt-1 text-sm text-slate-500">
                        Latest payment: {latestPayment.status}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-slate-800">
                      ₹{APPLICATION_FEE.toLocaleString("en-IN")}
                    </span>

                    {paid ? (
                      <span className="rounded-full bg-green-100 px-3 py-2 text-xs font-semibold text-green-700">
                        PAID
                      </span>
                    ) : pending ? (
                      <span className="rounded-full bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-700">
                        PAYMENT PENDING
                      </span>
                    ) : (
                      <button
                        onClick={() => handlePay(application.id)}
                        disabled={
                          initiatingId !== "" || processingStatus !== ""
                        }
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {initiatingId === application.id
                          ? "Initiating..."
                          : timedOut
                            ? "Retry Payment"
                            : "Pay Now"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-900">
          Payment History
        </h3>
      </div>

      {loading ? (
        <div className="rounded-xl bg-white p-6 text-center text-slate-500">
          Loading payment history...
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-xl bg-white p-6 text-center text-slate-500">
          No payment records available.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-4">Payment ID</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Gateway Reference</th>
                <th className="px-5 py-4">Date</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-5 py-4 font-medium text-slate-700">
                    {payment.id.slice(0, 8).toUpperCase()}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {payment.currency}{" "}
                    {Number(payment.amount).toLocaleString("en-IN")}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(payment.status)}`}
                    >
                      {payment.status}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {payment.gatewayReference ?? "—"}
                  </td>

                  <td className="px-5 py-4 text-slate-500">
                    {new Date(payment.createdAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-slate-400">
        Demo environment: payments use a mock gateway. Payment status is
        updated only after the simulated gateway callback is processed.
      </p>
    </section>
  );
}
