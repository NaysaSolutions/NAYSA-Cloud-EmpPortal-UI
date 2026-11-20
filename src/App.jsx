import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

import { AuthProvider, useAuth } from "./EMPLOYEE PORTAL/AuthContext";
import Sidebar from "./EMPLOYEE PORTAL/Sidebar";
import Navbar from "./EMPLOYEE PORTAL/Navbar";
import Dashboard from "./EMPLOYEE PORTAL/Dashboard";
import LoginPortal from "./EMPLOYEE PORTAL/LoginPortal";
import Timekeeping from "./EMPLOYEE PORTAL/Timekeeping";
import TimekeepingEnrollment from "./EMPLOYEE PORTAL/TimekeepingFaceEnrollment";
import TimekeepingAdjustment from "./EMPLOYEE PORTAL/TimekeepingAdjustment";
import TimekeepingAdjustmentApproval from "./EMPLOYEE PORTAL/TimekeepingAdjustmentApproval";
import TimekeepingAdjustmentReview from "./EMPLOYEE PORTAL/TimekeepingAdjustmentReview";
import DtrApproval from "./EMPLOYEE PORTAL/DtrApproval";
import DTRMonitoring from "./EMPLOYEE PORTAL/DTRMonitoring";
import LeaveMonitoring from "./EMPLOYEE PORTAL/LeaveMonitoring";
import OvertimeMonitoring from "./EMPLOYEE PORTAL/OvertimeMonitoring";
import OfficialBusinessMonitoring from "./EMPLOYEE PORTAL/OfficialBusinessMonitoring";
import OffsetApplication from "./EMPLOYEE PORTAL/OffsetApplication";
import OffsetApproval from "./EMPLOYEE PORTAL/OffsetApproval";
import PayslipViewer from "./EMPLOYEE PORTAL/PayslipViewer";
import Leave from "./EMPLOYEE PORTAL/Leave";
import Overtime from "./EMPLOYEE PORTAL/Overtime";
import LeaveApproval from "./EMPLOYEE PORTAL/LeaveApproval";
import LeaveReview from "./EMPLOYEE PORTAL/LeaveReview";
import OvertimeApproval from "./EMPLOYEE PORTAL/OvertimeApproval";
import OvertimeReview from "./EMPLOYEE PORTAL/OvertimeReview";
import OfficialBusiness from "./EMPLOYEE PORTAL/OfficialBusiness";
import OfficialBusinessApproval from "./EMPLOYEE PORTAL/OfficialBusinessApproval";
import OfficialBusinessReview from "./EMPLOYEE PORTAL/OBReview";
import EmployeeShift from "./EMPLOYEE PORTAL/EmployeeShift";
import EmployeeShiftApproval from "./EMPLOYEE PORTAL/EmployeeShiftApproval";
import EmployeeAccessSettings from "./EMPLOYEE PORTAL/EmployeeAccessSettings";
import Register from "./NAYSA Cloud/Register";
import ForgotPassword from "./Authentication/ForgotPassword";
import ResetPassword from "./Authentication/ResetPassword";
import ScrollToTop from "./components/ScrollToTop";
import { hasAccess } from "./EMPLOYEE PORTAL/accessRights";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      retry: 1,
      staleTime: 1000 * 60 * 5,
    },
  },
});

const App = () => {
  useEffect(() => {
    const cacheDirectives = [
      ["Cache-Control", "no-store, no-cache, must-revalidate, max-age=0"],
      ["Pragma", "no-cache"],
      ["Expires", "0"],
    ];
    const createdMetaTags = cacheDirectives.map(([httpEquiv, content]) => {
      const meta = document.createElement("meta");
      meta.httpEquiv = httpEquiv;
      meta.content = content;
      document.head.appendChild(meta);
      return meta;
    });

    return () => {
      createdMetaTags.forEach((meta) => meta.remove());
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster
  position="top-right"
  closeButton
  expand={false}
  richColors={false}
  toastOptions={{
    duration: 3000,
    style: {
      background: "rgba(255, 255, 255, 0.98)",
      border: "1px solid rgba(229, 231, 235, 0.95)",
      color: "#1e40ae",
      borderRadius: "16px",
      padding: "14px 16px",
      boxShadow: "0 12px 30px rgba(15, 23, 42, 0.14)",
      width: "400px",
      backdropFilter: "blur(12px)",
    },
    classNames: {
      toast: "toast-modern",
      title: "text-sm font-semibold text-gray-900",
      description: "text-sm text-gray-500 leading-snug",
      closeButton:
        "bg-white border border-gray-200 text-gray-400 hover:text-gray-700",
    },
  }}
/>

      <AuthProvider>
        <Router>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<LoginPortal />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
            <Route path="/timekeeping" element={<ProtectedRoute><Layout><Timekeeping /></Layout></ProtectedRoute>} />
            <Route path="/timekeepingAdj" element={<ProtectedRoute><Layout><TimekeepingAdjustment /></Layout></ProtectedRoute>} />
            <Route path="/timekeepingAdjApproval" element={<RoleRoute right="canApprove"><TimekeepingAdjustmentApproval /></RoleRoute>} />
            <Route path="/timekeepingAdjReview" element={<RoleRoute right="canApprove"><TimekeepingAdjustmentReview /></RoleRoute>} />
            <Route path="/dtrApproval" element={<ProtectedRoute><Layout><DtrApproval /></Layout></ProtectedRoute>} />
            <Route path="/dtrMonitoring" element={<ProtectedRoute><Layout><DTRMonitoring /></Layout></ProtectedRoute>} />
            <Route path="/leaveMonitoring" element={<ProtectedRoute><Layout><LeaveMonitoring /></Layout></ProtectedRoute>} />
            <Route path="/overtimeMonitoring" element={<ProtectedRoute><Layout><OvertimeMonitoring /></Layout></ProtectedRoute>} />
            <Route path="/officialBusinessMonitoring" element={<ProtectedRoute><Layout><OfficialBusinessMonitoring /></Layout></ProtectedRoute>} />
            <Route path="/offsetApplication" element={<ProtectedRoute><Layout><OffsetApplication /></Layout></ProtectedRoute>} />
            <Route path="/offsetApproval" element={<RoleRoute right="canApprove"><OffsetApproval /></RoleRoute>} />
            <Route path="/payslipviewer" element={<ProtectedRoute><Layout><PayslipViewer /></Layout></ProtectedRoute>} />
            <Route path="/leave" element={<ProtectedRoute><Layout><Leave /></Layout></ProtectedRoute>} />
            <Route path="/overtime" element={<ProtectedRoute><Layout><Overtime /></Layout></ProtectedRoute>} />
            <Route path="/overtimeApproval" element={<RoleRoute right="canApprove"><OvertimeApproval /></RoleRoute>} />
            <Route path="/overtime-review" element={<ProtectedRoute><Layout><OvertimeReview /></Layout></ProtectedRoute>} />
            <Route path="/leaveApproval" element={<RoleRoute right="canApprove"><LeaveApproval /></RoleRoute>} />
            <Route path="/leave-review" element={<ProtectedRoute><Layout><LeaveReview /></Layout></ProtectedRoute>} />
            <Route path="/official-business" element={<ProtectedRoute><Layout><OfficialBusiness /></Layout></ProtectedRoute>} />
            <Route path="/OfficialBusinessApproval" element={<RoleRoute right="canApprove"><OfficialBusinessApproval /></RoleRoute>} />
            <Route path="/OfficialBusinessReview" element={<ProtectedRoute><Layout><OfficialBusinessReview /></Layout></ProtectedRoute>} />
            <Route path="/employee-shift" element={<ProtectedRoute><Layout><EmployeeShift /></Layout></ProtectedRoute>} />
            <Route path="/employee-shift-approval" element={<RoleRoute right="canApproveEmployeeShifts"><EmployeeShiftApproval /></RoleRoute>} />
            <Route path="/employee-access-settings" element={<ProtectedRoute><Layout><EmployeeAccessSettings /></Layout></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
};

const Layout = ({ children }) => (
  <div className="flex">
    <Sidebar />
    <div className="min-w-0 flex-grow">
      <Navbar />
      {children}
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/" replace />;
};

const RoleRoute = ({ children, right }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (!hasAccess(user, right)) return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
};

export default App;
