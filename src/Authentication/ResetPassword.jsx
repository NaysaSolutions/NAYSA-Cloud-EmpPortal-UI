import React, { useEffect, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import axios from "axios";
import API_ENDPOINTS from "@/apiConfig.jsx";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEnvelope,
  faLock,
  faEye,
  faEyeSlash,
  faKey,
  faPaperPlane,
  faArrowLeft,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const empNoFromUrl = searchParams.get("empNo") || "";
  const [tempPassword, setTempPassword] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showTemp, setShowTemp] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [companyName, setCompanyName] = useState("Employee Portal");
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    axios.get(API_ENDPOINTS.companyName)
      .then(({data}) => { if (mounted && data?.companyName?.trim()) setCompanyName(data.companyName.trim()); })
      .catch(() => { if (mounted) setCompanyName("Employee Portal"); });
    return () => { mounted = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!empNoFromUrl) {
      toast.warning("Employee No. Required", {
        description: "Please request a new temporary password from Forgot Password.",
        duration: 4000,
      });
      return;
    }
    if (!tempPassword.trim()) {
      toast.warning("Temporary Password Required", {
        description: "Enter the temporary password sent to your registered email.",
        duration: 4000,
      });
      return;
    }
    if (password.length < 8) {
      toast.warning("Invalid New Password", {
        description: "Your new password must contain at least 8 characters.",
        duration: 4000,
      });
      return;
    }
    if (password !== passwordConfirm) {
      toast.warning("Passwords Do Not Match", {
        description: "Please make sure your new password and confirmation are identical.",
        duration: 4000,
      });
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading("Resetting password...", {
      description: "Verifying your temporary password.",
    });
    try {
      const { data } = await axios.post(API_ENDPOINTS.updateTempPassword, {
        empNo: empNoFromUrl,
        temp_password: tempPassword,
        new_password: password,
        new_password_confirmation: passwordConfirm,
      });
      toast.dismiss(loadingToast);
      if (data?.status === "success") {
        toast.success("Password Reset Successful", {
          description: "Your password has been updated. You can now sign in using your new password.",
          duration: 6000,
        });
        navigate("/");
      } else {
        toast.error("Password Reset Failed", {
          description: data?.message || "Unable to reset the password.",
          duration: 5000,
        });
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Password Reset Failed", {
        description: error.response?.data?.message || "Invalid temporary password or server error.",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const passwordInput = (id, label, value, setter, visible, setVisible, placeholder) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-slate-700">{label}</label>
      <div className="relative">
        <FontAwesomeIcon icon={faLock} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
        <input id={id} type={visible ? "text" : "password"} value={value} onChange={(e) => setter(e.target.value)}
          required minLength={id === "temp-password" ? undefined : 8} autoComplete={id === "temp-password" ? "one-time-code" : "new-password"}
          disabled={loading} placeholder={placeholder}
          className="w-full rounded-xl border border-slate-200 bg-white h-10 py-2 pl-10 pr-12 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-sky-400 focus:ring-4 focus:ring-sky-400/20 disabled:opacity-60" />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-sky-700">
          <FontAwesomeIcon icon={visible ? faEyeSlash : faEye} />
        </button>
      </div>
    </div>
  );
  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-slate-950 text-slate-900 lg:min-h-[100dvh]">
      <style>{`
        @keyframes naysaFloat {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-7px) scale(1.015); }
        }
        @keyframes naysaGlow {
          0%, 100% { opacity: .30; transform: scale(.94); }
          50% { opacity: .58; transform: scale(1.08); }
        }
        .naysa-logo-float { animation: naysaFloat 4.8s ease-in-out infinite; }
        .naysa-logo-glow { animation: naysaGlow 4.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .naysa-logo-float, .naysa-logo-glow { animation: none !important; }
        }
      `}</style>

      <div
        className="absolute inset-0 bg-cover bg-no-repeat"
        style={{
          backgroundImage: "url('/NAYSABG.png')",
          backgroundPosition: "center bottom",
        }}
      />
      <div className="pointer-events-none absolute inset-0 bg-slate-950/20" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(2,6,23,.16) 0%, rgba(2,6,23,.24) 34%, rgba(2,6,23,.50) 68%, rgba(2,6,23,.76) 100%)",
        }}
      />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-48px)] w-full max-w-7xl grid-cols-1 items-center gap-6 px-4 py-7 sm:px-6 lg:grid-cols-[1.08fr_.92fr] lg:gap-10 lg:px-8 lg:py-5">
        <section className="hidden lg:order-1 lg:block lg:self-center lg:pr-6 xl:pr-10">
          <div className="mb-4 inline-flex items-center rounded-full border border-white/30 bg-white/10 px-5 py-2 text-[11px] font-extrabold uppercase tracking-[0.22em] text-white shadow-xl backdrop-blur-md">
            {companyName}
          </div>
          <h1 className="max-w-3xl text-4xl font-black uppercase leading-[1.02] tracking-[0.04em] text-white drop-shadow-[0_6px_20px_rgba(0,0,0,.45)] xl:text-5xl 2xl:text-6xl">
            RESET YOUR
            <br />
            ACCOUNT PASSWORD.
          </h1>
          <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/90 drop-shadow-md xl:text-base">
            Use the temporary password sent to your email to create
            a new password for your Employee Portal account.
          </p>
          <div className="my-4 h-1 w-24 rounded-full bg-sky-400 shadow-[0_0_22px_rgba(56,189,248,.85)]" />
          <div className="flex max-w-lg items-start gap-3 rounded-2xl border border-white/20 bg-white/10 p-4 text-white/80 backdrop-blur-sm">
            <FontAwesomeIcon icon={faShieldHalved} className="mt-0.5 text-sky-300" />
            <p className="text-xs leading-5">
              For your security, never share your temporary or permanent password.
            </p>
          </div>
        </section>

        <section className="flex items-center justify-center lg:order-2 lg:justify-end lg:self-center">
          <div className="w-full max-w-md">
            <div className="mb-3 flex flex-col items-center text-center">
              <div className="relative flex h-[76px] w-44 items-center justify-center sm:h-[84px] sm:w-48">
                <div className="naysa-logo-glow absolute inset-x-8 bottom-2 h-8 rounded-full bg-sky-300/30 blur-2xl" />
                <img
                  src="/naysa_logo.png"
                  alt="NAYSA Logo"
                  className="naysa-logo-float relative z-10 w-24 select-none drop-shadow-[0_10px_24px_rgba(0,0,0,.35)] sm:w-28"
                  draggable="false"
                />
              </div>

              <h1 className="-mt-1 mb-0.5 text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_15px_rgba(0,0,0,.5)] sm:text-[28px]">
                Employee Portal
              </h1>

              <div className="mt-1.5 mb-0 inline-flex items-center rounded-full border border-white/30 bg-white/10 px-5 py-2 text-[11px] font-extrabold uppercase tracking-[0.22em] text-white shadow-xl backdrop-blur-md">
                {companyName}
              </div>
            </div>

            <div
              className="relative w-full overflow-hidden rounded-[24px] border border-white/70 p-4 shadow-2xl backdrop-blur-xl sm:p-5"
              style={{
                backgroundColor: "rgba(255,255,255,.96)",
                boxShadow:
                  "0 24px 70px rgba(2,6,23,.34), inset 0 1px 0 rgba(255,255,255,.96)",
              }}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500" />

              <div className="mb-3">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-sky-700">Account Recovery</p>
                <h2 className="mt-1 text-xl font-black tracking-tight text-slate-900">Reset password</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">Enter your temporary password and choose a new permanent password.</p>
              </div>
              <form onSubmit={handleSubmit} className="space-y-3">
                {!empNoFromUrl && (
                  <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                    No employee number was provided. Return to Forgot Password to request a new temporary password.
                  </p>
                )}
                <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-900">Employee No.: <span className="font-bold">{empNoFromUrl || "Not provided"}</span></div>
                {passwordInput("temp-password", "Temporary Password", tempPassword, setTempPassword, showTemp, setShowTemp, "Enter password from email")}
                {passwordInput("new-password", "New Permanent Password", password, setPassword, showNew, setShowNew, "Minimum 8 characters")}
                {passwordInput("confirm-password", "Confirm New Password", passwordConfirm, setPasswordConfirm, showConfirm, setShowConfirm, "Re-enter your new password")}
                <button type="submit" disabled={loading || !empNoFromUrl || !tempPassword || password.length < 8 || !passwordConfirm}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-sky-700 to-blue-700 px-3 py-2.5 text-sm font-extrabold text-white shadow-md transition duration-200 hover:from-sky-600 hover:to-blue-600 disabled:cursor-not-allowed disabled:opacity-50">
                  {loading ? "Resetting..." : <><FontAwesomeIcon icon={faKey} className="text-xs" /> Reset Password</>}
                </button>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs font-bold">
                  <Link to="/forgot-password" className="text-sky-700 hover:underline">Request new password</Link>
                  <Link to="/" className="inline-flex items-center gap-1.5 text-sky-700 hover:underline"><FontAwesomeIcon icon={faArrowLeft} className="text-[10px]" /> Back to Login</Link>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 flex h-12 items-center justify-center border-t border-white/20 bg-slate-950/75 px-4 backdrop-blur-md">
        <p className="text-center text-[11px] font-semibold tracking-wide text-white/90 sm:text-xs">
          © {new Date().getFullYear()} NAYSA-SOLUTIONS, INC. All rights reserved.
        </p>
      </footer>
    </div>
  );
}

export default ResetPassword;
