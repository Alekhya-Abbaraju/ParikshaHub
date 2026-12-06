
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  getAllExams,
  type Examination,
} from "./services/examService";

import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import Profile from "./components/dashboard/Profile";
import Dashboard from "./components/dashboard/Dashboard";
import MyApplications from "./components/dashboard/MyApplications";
import Examinations from "./components/dashboard/Examinations";
import Payments from "./components/dashboard/Payments";
import AdmitCards from "./components/dashboard/AdmitCards";
import HubBatchUpload from "./components/dashboard/HubBatchUpload";
import Results from "./components/dashboard/Results";

import {
  getApplicationsByCandidateId,
  type Application,
} from "./services/applicationService";

import {
  getCandidateByEmail,
  getCandidateById,
} from "./services/candidateService";

import {
  getAdmitCard,
  type AdmitCard,
} from "./services/admitCardService";

import {
  getPaymentsByApplicationId,
  initiatePayment,
  simulatePaymentCallback,
  type Payment,
} from "./services/paymentService";

function AppLayout() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [candidatePhotoUrl, setCandidatePhotoUrl] = useState<string | null>(null);
  const [examinations, setExaminations] = useState<Examination[]>([]);
  const [examinationsLoading, setExaminationsLoading] = useState(true);
  const [examinationsError, setExaminationsError] = useState("");

  const [candidateName, setCandidateName] = useState("Candidate");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidateId, setCandidateId] = useState("");

  const [admitCards, setAdmitCards] = useState<AdmitCard[]>([]);
  const [admitCardsLoading, setAdmitCardsLoading] = useState(true);

  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();

  const pageTitles: Record<string, string> = {
    "/dashboard": "Candidate Dashboard",
    "/applications": "My Applications",
    "/examinations": "Examinations",
    "/payments": "Payments",
    "/admit-cards": "Admit Cards",
    "/results": "Examination Results",
    "/profile": "My Profile",
    "/hub-batches": "Hub Batch Upload",
  };

  const pageTitle = pageTitles[location.pathname] ?? "Candidate Dashboard";

  // Fetch demo candidate and their applications
  useEffect(() => {
    const fetchCandidateData = async () => {
      try {
        const candidate = await getCandidateByEmail(
  "scenario4-1796553597906@example.com"
);
        if (!candidate) {
          throw new Error("Demo candidate not found.");
        }

        setCandidateName(candidate.name);
        setCandidateEmail(candidate.email);
        setCandidatePhotoUrl(candidate.photoUrl ?? null);
        setCandidateId(candidate.id);

        const data = await getApplicationsByCandidateId(candidate.id);
        setApplications(data);
      } catch (err) {
        console.error("Failed to fetch candidate data:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load candidate details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCandidateData();
  }, []);


  // Fetch admit cards for this candidate's applications
  useEffect(() => {
    const fetchAdmitCards = async () => {
      if (loading) return;

      if (applications.length === 0) {
        setAdmitCards([]);
        setAdmitCardsLoading(false);
        return;
      }

      try {
        const results = await Promise.all(
          applications.map(async (application) => {
            try {
              return await getAdmitCard(application.id);
            } catch {
              return null;
            }
          })
        );

        setAdmitCards(
          results.filter((card): card is AdmitCard => card !== null)
        );
      } finally {
        setAdmitCardsLoading(false);
      }
    };

    fetchAdmitCards();
  }, [applications, loading]);

  // Fetch payments for this candidate's applications
  useEffect(() => {
    const fetchPayments = async () => {
      if (loading) return;

      if (applications.length === 0) {
        setPayments([]);
        setPaymentsLoading(false);
        return;
      }

      try {
        const results = await Promise.all(
          applications.map((application) =>
            getPaymentsByApplicationId(application.id)
          )
        );

        setPayments(results.flat());
      } catch (err) {
        console.error("Failed to fetch payments:", err);
      } finally {
        setPaymentsLoading(false);
      }
    };

    fetchPayments();
  }, [applications, loading]);

  useEffect(() => {
    const fetchExaminations = async () => {
      try {
        const data = await getAllExams();

        // Candidates should only see published examinations.
        setExaminations(
          data.filter((exam) => exam.status === "PUBLISHED")
        );
      } catch (err) {
        console.error("Failed to fetch examinations:", err);
        setExaminationsError("Unable to load examinations.");
      } finally {
        setExaminationsLoading(false);
      }
    };

    fetchExaminations();
  }, []);
const handleInitiatePayment = async (applicationId: string) => {
  const idempotencyKey = `PARIKSHA-${applicationId}-${Date.now()}`;

  const payment = await initiatePayment(
    applicationId,
    idempotencyKey
  );

  setPayments((current) => [
    payment,
    ...current.filter((item) => item.id !== payment.id),
  ]);

  return payment;
};
const handleSimulatePayment = async (
  paymentId: string,
  status: "SUCCESS" | "FAILED"
) => {
  await simulatePaymentCallback(paymentId, status);
  await refreshPayments();
};

const refreshPayments = async () => {
  const results = await Promise.all(
    applications.map((application) =>
      getPaymentsByApplicationId(application.id)
    )
  );

  setPayments(results.flat());
};
const handlePhotoUpdated = async () => {
  const candidate = await getCandidateById(candidateId);

  setCandidateName(candidate.name);
  setCandidateEmail(candidate.email);
  setCandidatePhotoUrl(candidate.photoUrl ?? null);

  const updatedApplications =
    await getApplicationsByCandidateId(candidateId);

  setApplications(updatedApplications);
  setAdmitCardsLoading(true);
};
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 md:flex">
      <Sidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8 lg:px-10">
        <Header
          title={pageTitle}
          candidateName={candidateName}
          candidateEmail={candidateEmail}
        />

        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route
            path="/dashboard"
            element={
              <Dashboard
                applications={applications}
                admitCards={admitCards}
                payments={payments}
                loading={loading}
                error={error}
                onNavigate={(path) => navigate(path)}
              />
            }
          />

          <Route
            path="/applications"
            element={
              <MyApplications
                applications={applications}
                loading={loading}
                error={error}
              />
            }
          />
            <Route
  path="/examinations"
  element={
    <Examinations
      examinations={examinations}
      applications={applications}
      candidateId={candidateId}
      loading={examinationsLoading}
      error={examinationsError}
      onApplicationSubmitted={async () => {
        const data = await getApplicationsByCandidateId(candidateId);
        setApplications(data);
      }}
    />
  }
/>

          <Route
  path="/payments"
  element={
    <Payments
      payments={payments}
      applications={applications}
      loading={paymentsLoading}
      onInitiatePayment={handleInitiatePayment}
      onRefreshPayments={refreshPayments}
      onSimulatePayment={handleSimulatePayment}
    />
  }
/>

          <Route
            path="/results"
            element={<Results applications={applications} loading={loading} />}
          />

          <Route
            path="/admit-cards"
            element={
              <AdmitCards
                admitCards={admitCards}
                loading={admitCardsLoading}
              />
            }
          />
          <Route
  path="/hub-batches"
  element={<HubBatchUpload />}
/>

          <Route
  path="/profile"
  element={
    <Profile
      name={candidateName}
      email={candidateEmail}
      candidateId={candidateId}
      photoUrl={candidatePhotoUrl}
      onPhotoUpdated={handlePhotoUpdated}
    />
  }
/>

          <Route
            path="*"
            element={<Navigate to="/dashboard" replace />}
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
