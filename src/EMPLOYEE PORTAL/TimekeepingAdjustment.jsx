import React, { useEffect, useMemo, useState, useRef } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import dayjs from "dayjs";
import { toast } from "sonner";
import { useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import API_ENDPOINTS from "@/apiConfig.jsx";
import { FaEye, FaPaperclip } from "react-icons/fa";
import { approvalUser, approvalDateTime, approvalRemarks, applicationFileDate, approvalLabels } from "./approvalDisplayUtils";


// Attachment helpers (compatible with existing DTR API response fields).
const getAttachmentPath = (row) =>
  row?.attachment ?? row?.attachment_path ?? row?.ATTACHMENT_PATH ?? row?.attachmentPath ?? null;

const hasValidAttachment = (path) =>
  typeof path === "string" && path.trim().length > 0 &&
  !["null", "undefined", "n/a"].includes(path.trim().toLowerCase());

const getAttachmentName = (path) => {
  if (!hasValidAttachment(path)) return "";
  try {
    return decodeURIComponent(path.split(/[?#]/)[0].replace(/\\/g, "/").split("/").pop());
  } catch {
    return path.replace(/\\/g, "/").split("/").pop();
  }
};

const AttachmentViewer = ({ row, compact = false }) => {
  const path = getAttachmentPath(row);
  if (!hasValidAttachment(path)) {
    return compact
      ? <span className="text-xs text-slate-400">No attachment</span>
      : <div className="rounded-xl border border-dashed border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-500">No supporting file uploaded.</div>;
  }

  const name = getAttachmentName(path);
  const href = getAttachmentUrl(path);

  if (compact) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={name}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
      >
        <FaEye className="shrink-0" aria-hidden="true" />
        <span>View File</span>
      </a>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
            <FaPaperclip className="shrink-0" aria-hidden="true" />
            <span>Supporting document</span>
          </div>
          <div className="mt-1 truncate text-sm text-blue-800" title={name}>{name}</div>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          title={name}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          <FaEye className="shrink-0" aria-hidden="true" />
          <span>View File</span>
        </a>
      </div>
    </div>
  );
};

const getAttachmentUrl = (path) => {
  if (!hasValidAttachment(path)) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = path.replace(/\\/g, "/").replace(/^\/?public\//i, "").replace(/^\/?images\//i, "");
  const backendUrl = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "").replace(/\/api$/i, "");
  return `${backendUrl}/images/${cleanPath}`;
};

const TimekeepingAdjustment = () => {
  const { user } = useAuth();
  const { state } = useLocation();
  const record = state?.record || null;

  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [error, setError] = useState(null);

  // form
  const [dtrType, setDtrType] = useState("timeIn");
  const [shiftDate, setShiftDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [actualDateTime, setActualDateTime] = useState(dayjs().format("YYYY-MM-DDTHH:mm"));
  const [remarks, setRemarks] = useState("");
  const [attachment, setAttachment] = useState(null);
  // PAYPARM.DTR_ATTACHMENT_ENABLED (0=hidden, 1=enabled).
  // Keep hidden until the setting has been loaded successfully.
  const [attachmentEnabled, setAttachmentEnabled] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const url = API_ENDPOINTS.upsertDTR.replace(/\/?upsertDTR\/?(?=[?#]|$)/i, '/dtr/attachment-settings');
    fetch(url, { signal: controller.signal, cache: 'no-store' })
      .then((res) => { if (!res.ok) throw new Error('Unable to retrieve attachment setting'); return res.json(); })
      .then((result) => { if (!controller.signal.aborted) setAttachmentEnabled(result.attachmentEnabled === true || result.attachmentEnabled === 1); })
      .catch((error) => { if (error.name !== 'AbortError') setAttachmentEnabled(false); });
    return () => controller.abort();
  }, []);


  // view / pagination
  const [viewMode, setViewMode] = useState("card");
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  // filters / sorting
  const monthStart = dayjs().startOf("month").format("YYYY-MM-DD");
  const monthEnd = dayjs().endOf("month").format("YYYY-MM-DD");
  const [filters, setFilters] = useState({
    dateStart: monthStart,
    dateEnd: monthEnd,
    type: "",
    status: "",
    empRemarks: "",
    appRemarks: "",
  });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const hasId = (r) => r?.dtrId ?? r?.id ?? r?.requestId ?? null;

  const parseHistoryRows = (payload) => {
    let source = payload;
    if (payload?.data?.[0]?.result !== undefined) source = payload.data[0].result;
    else if (payload?.data?.result !== undefined) source = payload.data.result;
    else if (payload?.result !== undefined) source = payload.result;

    if (typeof source === "string") {
      try { return parseHistoryRows(JSON.parse(source)); } catch { return []; }
    }
    if (Array.isArray(source)) return source;
    if (Array.isArray(source?.data)) return source.data;
    if (Array.isArray(source?.records)) return source.records;
    if (Array.isArray(source?.result)) return source.result;
    return [];
  };

  const normalizeHistoryRow = (row) => {
    const read = (...names) => {
      const key = Object.keys(row || {}).find((candidate) => names.includes(candidate.toLowerCase()));
      return key ? row[key] : undefined;
    };
    return {
      ...row,
      dtrDate: read("dtrdate", "dtr_date", "shiftdate", "shift_date", "date"),
      dtrType: read("dtrtype", "dtr_type", "type"),
      dtrStart: read("dtrstart", "dtr_start", "actualdatetime", "actual_datetime", "actualdateTime", "actualtime", "actual_time"),
      dtrRemarks: read("dtrremarks", "dtr_remarks", "remarks"),
      dtrStatus: String(read("dtrstatus", "dtr_status", "status") ?? "").trim(),
      appRemarks: read("appremarks", "app_remarks"),
      fileDate: read("filedate", "file_date"),
      attachment: read("attachment", "attachment_path", "attachmentpath"),
      dtrStamp: read("dtrstamp", "dtr_stamp", "stamp"),
    };
  };

  const fetchHistory = async () => {
    try {
      const body = JSON.stringify({
        EMP_NO: user.empNo,
        START_DATE: filters.dateStart,
        END_DATE: filters.dateEnd,
      });
      const res = await fetch(API_ENDPOINTS.getDTRAppHistory, { method: "POST", headers: { "Content-Type": "application/json" }, body });
      if (!res.ok) throw new Error(`History request failed (${res.status})`);
      const j = await res.json();
      const rows = parseHistoryRows(j).map(normalizeHistoryRow);
      setError(null);
      setData(rows);
      setFiltered(rows);
    } catch (e) { setError("Failed to load history."); console.error(e); }
  };

  useEffect(() => { if (user?.empNo) fetchHistory(); }, [user?.empNo, filters.dateStart, filters.dateEnd]);

  // Auto update actualDateTime when shiftDate changes
  // useEffect(() => {
  //   const currentTime = dayjs(actualDateTime).format("HH:mm");
  //   const newDateTime = dayjs(`${shiftDate}T${currentTime}`).format("YYYY-MM-DDTHH:mm");
  //   setActualDateTime(newDateTime);
  // }, [shiftDate]); // runs every time shiftDate changes

  useEffect(() => {
    if (!shiftDate || !actualDateTime) return;
    const currentTime = dayjs(actualDateTime).format("HH:mm");
    setActualDateTime(dayjs(`${shiftDate}T${currentTime}`).format("YYYY-MM-DDTHH:mm"));
  }, [shiftDate]);

  // Match Timekeeping.jsx: Sonner notifications use the Toaster in App.jsx.
  const showSuccessToast = (title, description = "") =>
    toast.success(title, { description, duration: 3000 });

  const showErrorToast = (title, description = "") =>
    toast.error(title, { description, duration: 4000 });

  const showWarningToast = (title, description = "") =>
    toast.warning(title, { description, duration: 4000 });

  const showConfirmToast = ({ title, description, confirmText = "Yes", cancelText = "Cancel" }) =>
    new Promise((resolve) => {
      let resolved = false;
      const id = toast.warning(title, {
        description,
        duration: Infinity,
        action: {
          label: confirmText,
          onClick: () => {
            resolved = true;
            toast.dismiss(id);
            resolve(true);
          },
        },
        cancel: {
          label: cancelText,
          onClick: () => {
            resolved = true;
            toast.dismiss(id);
            resolve(false);
          },
        },
        onDismiss: () => {
          if (!resolved) resolve(false);
        },
      });
    });

  const handleSubmit = async () => {
    const missing = [
      !shiftDate ? "Shift Date" : null,
      !actualDateTime ? "Actual Date & Time" : null,
      !remarks.trim() ? "Remarks" : null,
    ].filter(Boolean);

    if (missing.length) {
      showWarningToast("Incomplete Fields", `Please complete: ${missing.join(", ")}.`);
      return;
    }

    if (attachmentEnabled && !(attachment instanceof File)) {
      showWarningToast(
        "Attachment Required",
        "Please upload a supporting attachment before submitting your DTR Adjustment."
      );
      document.getElementById("dtr-attachment")?.focus();
      return;
    }

    const payload = {
      json_data: {
        empNo: user.empNo,
        detail: [{
          shiftDate: dayjs(shiftDate).format("YYYY-MM-DD"),
          actualDatetime: dayjs(actualDateTime).format("YYYY-MM-DDTHH:mm:ss"),
          dtrRemarks: remarks.trim(),
          dtrType,
        }],
      },
    };

    const dtrTypeText = (dtrType || "")
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (c) => c.toUpperCase());

    const confirmed = await showConfirmToast({
      title: "Confirm DTR Adjustment",
      description: (
        <div className="mt-1 space-y-1 text-xs leading-snug">
          <div><strong>Type:</strong> {dtrTypeText}</div>
          <div><strong>Shift Date:</strong> {dayjs(shiftDate).format("MM/DD/YYYY")}</div>
          <div><strong>Actual Date & Time:</strong> {dayjs(actualDateTime).format("MM/DD/YYYY hh:mm A")}</div>
          <div><strong>Remarks:</strong> {remarks.trim()}</div>
          {attachmentEnabled && attachment && <div><strong>Attachment:</strong> {attachment.name}</div>}
        </div>
      ),
      confirmText: "Yes, submit",
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    const toastId = toast.loading("Submitting DTR Adjustment...", {
      description: "Please keep this screen open while the request is being saved.",
    });

    try {
      const formData = new FormData();
      formData.append("json_data", JSON.stringify(payload.json_data));
      if (attachmentEnabled && attachment) formData.append("attachment", attachment);

      const res = await fetch(API_ENDPOINTS.upsertDTR, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || "Request failed");

      toast.dismiss(toastId);
      showSuccessToast(
        "DTR Adjustment Submitted",
        `${dtrTypeText} for ${dayjs(shiftDate).format("MM/DD/YYYY")} was submitted successfully.`
      );

      setRemarks("");
      setActualDateTime(dayjs().format("YYYY-MM-DDTHH:mm"));
      setDtrType("timeIn");
      setAttachment(null);
      const attachmentInput = document.getElementById("dtr-attachment");
      if (attachmentInput) attachmentInput.value = "";
      fetchHistory();
    } catch (e) {
      toast.dismiss(toastId);
      showErrorToast("Submission Failed", e?.message || "Something went wrong.");
    }
  };


  // CANCEL

  // Stamp helper for precise cancellation payload
  const getDtrStamp = (r) =>
  r?.dtrStamp || r?.DTR_STAMP || r?.stamp || r?.Stamp || r?.guid || null;


  const cancelApplication = async (row) => {
    if (!(row?.dtrStatus) || !["Pending", "Approved"].includes(row.dtrStatus)) return;

    const dtrStamp = getDtrStamp(row);
    if (!dtrStamp) {
      showErrorToast("Missing Identifier", "Cannot cancel: DTR stamp was not found in this record.");
      return;
    }

    const confirmed = await showConfirmToast({
      title: "Cancel DTR Adjustment?",
      description: "This will mark your DTR adjustment as cancelled.",
      confirmText: "Yes, cancel",
      cancelText: "No, keep it",
    });
    if (!confirmed) return;

    try {
      const res = await fetch(API_ENDPOINTS.cancelDTR, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          json_data: { empNo: user.empNo, dtrStamp },
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || j?.status !== "success") {
        throw new Error(j?.message || "Cancel failed");
      }

      showSuccessToast("DTR Adjustment Cancelled", "Your DTR application was cancelled.");
      // Reuse your existing loader
      fetchHistory();
    } catch (e) {
      showErrorToast("Cancellation Failed", e?.message || "Unable to cancel the application.");
    }
  };


  // filter + sort
  useEffect(() => {
    let rows = [...data];
    const hasStart = !!filters.dateStart; const hasEnd = !!filters.dateEnd;
    if (hasStart || hasEnd) rows = rows.filter((r) => { const d = dayjs(r.dtrDate).format("YYYY-MM-DD"); return (!hasStart || d >= filters.dateStart) && (!hasEnd || d <= filters.dateEnd); });
    if (filters.type) rows = rows.filter((r) => (r?.dtrType || "").toLowerCase() === filters.type.toLowerCase());
    if (filters.status) rows = rows.filter((r) => (r?.dtrStatus || "") === filters.status);
    if (filters.empRemarks) rows = rows.filter((r) => String(r.dtrRemarks || "").toLowerCase().includes(filters.empRemarks.toLowerCase()));
    if (filters.appRemarks) rows = rows.filter((r) => String(r.appRemarks || "").toLowerCase().includes(filters.appRemarks.toLowerCase()));

    if (sortConfig.key) {
      const key = sortConfig.key; const dir = sortConfig.direction === "asc" ? 1 : -1;
      rows.sort((a, b) => {
        if (key === "dtrDate") return (dayjs(a.dtrDate).valueOf() - dayjs(b.dtrDate).valueOf()) * dir;
        return String(a[key] ?? "").localeCompare(String(b[key] ?? "")) * dir;
      });
    }

    setFiltered(rows); setCurrentPage(1);
  }, [filters, sortConfig, data]);

  // options
  const typeOptions = useMemo(() => Array.from(new Set(data.map((r) => r?.dtrType).filter(Boolean))).sort(), [data]);
  const statusOptions = useMemo(() => Array.from(new Set(data.map((r) => r?.dtrStatus?.trim()).filter(Boolean))).sort(), [data]);

  // pagination
  const totalPages = Math.ceil(filtered.length / recordsPerPage) || 1;
  const indexOfLast = currentPage * recordsPerPage;
  const indexOfFirst = indexOfLast - recordsPerPage;
  const current = filtered.slice(indexOfFirst, indexOfLast);

  // helper: compose YYYY-MM-DDTHH:mm from date + HH:mm:ss
  const composeLocal = (dateStr, timeStr) =>
    dayjs(`${dateStr} ${timeStr}`, "YYYY-MM-DD HH:mm:ss").format("YYYY-MM-DDTHH:mm");

  // Prefill when navigating from a row (missing IN/OUT)
  useEffect(() => {
    if (!record) return;

    // Shift date from record.date / r.dtrDate if present
    const sourceDate = record.date || record.dtrDate;
    if (sourceDate) {
      const sd = dayjs(sourceDate).format("YYYY-MM-DD");
      setShiftDate(sd);

      const missingIn = !record.time_in && !record.dtrTimeIn;   // support alt field names
      const missingOut = !record.time_out && !record.dtrTimeOut;

      // Prefer scheduled times if available
      const schedIn = record.sched_in || record.schedIn || "08:00:00";
      const schedOut = record.sched_out || record.schedOut || "17:00:00";

      if (missingIn && !missingOut) {
        setDtrType("timeIn");
        setActualDateTime(composeLocal(sd, schedIn));
      } else if (!missingIn && missingOut) {
        setDtrType("timeOut");
        setActualDateTime(composeLocal(sd, schedOut));
      } else if (missingIn && missingOut) {
        setDtrType("timeIn");
        setActualDateTime(composeLocal(sd, schedIn));
      } else {
        // If both exist (manual navigation), default to timeIn using recorded time if present
        const actualIn = record.time_in || record.dtrTimeIn || schedIn;
        setDtrType("timeIn");
        setActualDateTime(composeLocal(sd, actualIn));
      }
    }
  }, [record]);


  return (
    <div className="ml-0 lg:ml-[200px] mt-[80px] p-4 bg-gray-100 min-h-screen">
      <div className="global-div-header-ui"><h1 className="global-div-headertext-ui">My Timekeeping Adjustments</h1></div>

      {/* FORM */}
      <div className="mt-4 bg-white p-4 sm:p-6 shadow-md rounded-xl text-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex flex-col">
            <label className="font-semibold mb-1">Type</label>
            <select className="w-full p-2 border rounded-xl" value={dtrType} onChange={(e) => setDtrType(e.target.value)}>
              <option value="timeIn">Time In</option>
              <option value="timeOut">Time Out</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className="block font-semibold mb-1">Shift Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={shiftDate}
                  onChange={(e) => setShiftDate(e.target.value)}
                  className="w-full min-w-0 text-sm h-10 px-3 pr-10 border border-gray-200 rounded-xl focus:ring-blue-500 focus:border-blue-500 appearance-none"
                />
              </div>
          </div>
          <div className="min-w-0">
            <label className="block font-semibold mb-1">Actual Date & Time</label>
              <div className="relative">
                <input
                  type="datetime-local"
                  value={actualDateTime}
                  onChange={(e) => setActualDateTime(e.target.value)}
                  className="w-full min-w-0 text-sm h-10 px-3 pr-10 border border-gray-200 rounded-xl focus:ring-blue-500 focus:border-blue-500 appearance-none"
                />
              </div>
          </div>
        </div>
        <div className={`mt-6 grid grid-cols-1 ${attachmentEnabled ? "md:grid-cols-2" : ""} gap-4`}>
          <div>
            <label className="font-semibold mb-1 block">Remarks</label>
            <textarea rows="4" className="w-full p-2 border rounded-xl resize-none" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </div>
          {attachmentEnabled && <div>
            <label htmlFor="dtr-attachment" className="font-semibold mb-1 block">
              Attachment <span className="text-red-600" aria-hidden="true">*</span>
              <span className="sr-only"> (required)</span>
            </label>
            <div className="flex flex-col justify-center min-h-[106px] p-3 border border-dashed border-gray-300 rounded-xl bg-gray-50">
              <input id="dtr-attachment" type="file" required={attachmentEnabled} aria-required={attachmentEnabled} onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                className="w-full text-sm text-gray-500 file:mr-3 file:rounded-xl file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-700" />
              {attachment ? (
                <p className="mt-2 text-xs text-green-700 break-all">Selected: {attachment.name}</p>
              ) : (
                <p className="mt-2 text-xs text-red-600">A supporting attachment is required.</p>
              )}
            </div>
          </div>}
        </div>
        <div className="mt-4 flex justify-center">
          <button className="bg-blue-800 text-white px-12 py-2 rounded-xl hover:bg-blue-700" onClick={handleSubmit}>Submit</button>
        </div>
      </div>

      {/* FILTERS */}
      <div className="mt-4 bg-white p-4 shadow-md rounded-xl">
        <h2 className="text-base font-semibold">Filter Timekeeping Adjustments</h2>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-2">
        <div className="relative">
            <input
              type="date"
              value={filters.dateStart}
              onChange={(e) => setFilters((p) => ({ ...p, dateStart: e.target.value }))}
              className="w-full min-w-0 text-sm h-10 px-3 pr-10 border border-gray-200 rounded-xl focus:ring-blue-500 focus:border-blue-500 appearance-none"
            />
          </div>
          <div className="relative">
            <input
              type="date"
              value={filters.dateEnd}
              onChange={(e) => setFilters((p) => ({ ...p, dateEnd: e.target.value }))}
              className="w-full min-w-0 text-sm h-10 px-3 pr-10 border border-gray-200 rounded-xl focus:ring-blue-500 focus:border-blue-500 appearance-none"
            />
          </div>
        
        
        <select value={filters.type} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))} className="w-full px-2 py-2 border rounded-xl text-sm bg-white">
          <option value="">All Types</option>
          {typeOptions.map((t) => (<option key={t} value={t}>{t}</option>))}
        </select>
        <select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className="w-full px-2 py-2 border rounded-xl text-sm bg-white">
          <option value="">All Status</option>
          {statusOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <input type="text" placeholder="Search remarks" value={filters.empRemarks} onChange={(e) => setFilters((p) => ({ ...p, empRemarks: e.target.value }))} className="w-full px-2 py-2 border rounded-xl text-sm" />
      </div>
      </div>

      {/* HISTORY */}
       <div className="mt-4 bg-white p-4 shadow-lg rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-base font-semibold">Timekeeping Application History</h2>
          <div className="inline-flex rounded-xl border overflow-hidden self-start">
            <button className={`px-8 py-2 text-sm ${viewMode === "card" ? "bg-blue-800 text-white" : "bg-white"}`} onClick={() => setViewMode("card")}>Card</button>
            <button className={`px-8 py-2 text-sm border-l ${viewMode === "accordion" ? "bg-blue-800 text-white" : "bg-white"}`} onClick={() => setViewMode("accordion")}>Accordion</button>
            <button className={`px-8 py-2 text-sm border-l ${viewMode === "table" ? "bg-blue-800 text-white" : "bg-white"}`} onClick={() => setViewMode("table")}>Table</button>
          </div>
        </div>

        {/* CARD */}
        {viewMode === "card" && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {current.length ? current.map((r, i) => {
              const badge = r.dtrStatus === "Pending" ? "text-yellow-700 bg-yellow-100 font-semibold" : r.dtrStatus === "Approved" ? "text-blue-700 bg-blue-100 font-semibold" : r.dtrStatus === "Cancelled" ? "text-gray-700 bg-gray-200 font-semibold" : "text-red-700 bg-red-100 font-semibold";
              return (
                <div key={i} className="border rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-2 gap-2">
                    <div className="text-sm sm:text-base font-semibold">{applicationFileDate(r)}</div>
                    <div className="flex items-center gap-2">
                      {(["Pending", "Approved"].includes(r?.dtrStatus)) && <button className="inline-flex justify-center items-center text-xs sm:text-sm w-[90px] sm:w-[100px] py-1.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors" onClick={() => cancelApplication(r)}>Cancel</button>}
                      <span className={`inline-flex justify-center items-center text-xs sm:text-sm w-[90px] sm:w-[100px] py-1.5 rounded-xl ${badge}`}>{r.dtrStatus || "N/A"}</span>
                    </div>
                  </div>
                  <div className="space-y-1 text-[12px] md:text-sm">
                    <div className="flex justify-between"><span className="text-gray-500 font-semibold">Filing Date</span><span>{applicationFileDate(r)}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500 font-semibold">Type</span><span className="font-medium">{r.dtrType}</span></div>
                    <div className="flex justify-between"><span className="text-gray-500 font-semibold">Actual</span><span className="font-medium">{dayjs(r.dtrStart).format("MM/DD/YYYY hh:mm a")}</span></div>
                    {attachmentEnabled && (
                      <div className="mt-3">
                        <div className="mb-2 text-gray-500 font-semibold">Supporting Attachment</div>
                        <AttachmentViewer row={r} />
                      </div>
                    )}
                    <div>
                        <br />
                      <div className="text-gray-500 font-semibold">Employee Remarks</div><div className="font-normal break-words text-black">{r.dtrRemarks || "N/A"}</div></div>
                    <br />
                        <div>
                          <div className="text-gray-500 font-semibold">{approvalLabels(r.dtrStatus).remarks}</div>
                          <div className="font-normal break-words text-blue-700">{approvalRemarks(r) || "N/A"}</div>
                          <div className="text-gray-500 font-semibold mt-2">{approvalLabels(r.dtrStatus).actor}</div>
                          <div className="font-normal break-words text-blue-700">{approvalUser(r)}</div>
                          <div className="text-gray-500 font-semibold mt-2">{approvalLabels(r.dtrStatus).date}</div>
                          <div className="font-normal break-words text-blue-700">{approvalDateTime(r)}</div>
                        </div>

                     </div>
                </div>
              );
            }) : (<div className="col-span-full text-center text-gray-500 py-6">No applications found.</div>)}
          </div>
        )}

        {/* ACCORDION */}
        {viewMode === "accordion" && (
          <div className="mt-4 divide-y border rounded-xl">
            {current.length ? current.map((r, i) => {
              const badge = r.dtrStatus === "Pending" ? "text-yellow-700 bg-yellow-100 font-semibold" : r.dtrStatus === "Approved" ? "text-blue-700 bg-blue-100 font-semibold" : r.dtrStatus === "Cancelled" ? "text-gray-700 bg-gray-200 font-semibold" : "text-red-700 bg-red-100 font-semibold";
              return (
                <details key={i} className="group p-2 text-[12px] md:text-sm">
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <div className="font-medium">{dayjs(r.dtrDate).format("MM/DD/YYYY")} • {r.dtrType} • {dayjs(r.dtrStart).format("hh:mm a")}</div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`inline-flex justify-center items-center w-28 py-1 rounded-xl ${badge}`}>{r.dtrStatus || "N/A"}</span>
                      {(["Pending", "Approved"].includes(r?.dtrStatus)) && <button className="inline-flex justify-center items-center text-sm w-28 py-1 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors" onClick={() => cancelApplication(r)}>Cancel</button>}
                    </div>
                  </summary>
                  <div className="mt-3 space-y-2">
                    <div><div className="text-gray-500 font-semibold">Filing Date</div><div>{applicationFileDate(r)}</div></div>
                    {attachmentEnabled && <div><div className="mb-1.5 text-gray-500 font-semibold">Supporting Attachment</div><AttachmentViewer row={r} /></div>}
                    <div><div className="text-gray-500 font-semibold">Remarks</div><div>{r.dtrRemarks || "N/A"}</div></div>
                    <div><div className="text-gray-500 font-semibold">{approvalLabels(r.dtrStatus).remarks}</div><div className="font-normal break-words text-blue-700">{approvalRemarks(r) || "N/A"}</div></div>
                    <div><div className="text-gray-500 font-semibold">{approvalLabels(r.dtrStatus).actor}</div><div className="font-normal break-words text-blue-700">{approvalUser(r)}</div></div>
                    <div><div className="text-gray-500 font-semibold">{approvalLabels(r.dtrStatus).date}</div><div className="font-normal break-words text-blue-700">{approvalDateTime(r)}</div></div>
                  </div>
                </details>
              );
            }) : (<div className="text-center text-gray-500 py-6">No applications found.</div>)}
          </div>
        )}

        {/* TABLE */}
        {viewMode === "table" && (
          <div className="w-full overflow-x-auto mt-4 rounded-xl">
            <table className="w-full text-sm text-center border ">
              <thead className="sticky top-0 z-10 bg-blue-800 text-white text-xs sm:text-sm lg:text-sm ">
                <tr>
                  {[{ key: "fileDate", label: "Filing Date" }, { key: "dtrDate", label: "Shift Date" }, { key: "dtrType", label: "Type" }, { key: "dtrStart", label: "Actual Time" }, { key: "dtrRemarks", label: "Employee's Remarks" }, { key: "appRemarks", label: "Approver's Remarks" }, ...(attachmentEnabled ? [{ key: "attachment", label: "Attachment" }] : []), { key: "dtrStatus", label: "Status" }].map(({ key, label }) => (
                    <th key={key} className="py-2 px-3 whitespace-nowrap cursor-pointer" onClick={() => key !== "actions" && key !== "attachment" && setSortConfig((s) => ({ key, direction: s.key === key && s.direction === "asc" ? "desc" : "asc" }))}>{label} {sortConfig.key === key ? (sortConfig.direction === "asc" ? "↑" : "↓") : ""}</th>
                  ))}
                </tr>
                <tr>
                  <td className="px-1 py-2 bg-white whitespace-nowrap"><input className="w-full px-1 py-1 border border-blue-200 rounded-xl text-xs text-gray-800 bg-gray-100 select-none cursor-pointer" placeholder="N/A..." disabled readOnly /></td>
                  <td className="px-1 py-2 bg-white"></td>
                  <td className="px-1 py-2 bg-white text-gray-800"><select value={filters.type} onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))} className="w-full px-1 py-1 border border-blue-200 rounded-xl text-xs bg-white"><option value="">All</option>{typeOptions.map((t) => (<option key={t} value={t}>{t}</option>))}</select></td>
                  <td className="px-1 py-2 bg-white"></td>
                  <td className="px-1 py-2 bg-white"><input type="text" value={filters.empRemarks} onChange={(e) => setFilters((p) => ({ ...p, empRemarks: e.target.value }))} className="w-full px-1 py-1 border border-blue-200 rounded-xl text-xs" placeholder="Filter..." /></td>
                  <td className="px-1 py-2 bg-white"><input type="text" value={filters.appRemarks} onChange={(e) => setFilters((p) => ({ ...p, appRemarks: e.target.value }))} className="w-full px-1 py-1 border border-blue-200 rounded-xl text-xs" placeholder="Filter..." /></td>
                  {attachmentEnabled && <td className="px-1 py-2 bg-white"></td>}
                  <td className="px-1 py-2 bg-white text-gray-800"><select value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))} className="w-full px-1 py-1 border border-blue-200 rounded-xl text-xs bg-white"><option value="">All</option>{statusOptions.map((s) => (<option key={s} value={s}>{s}</option>))}</select></td>
                </tr>
              </thead>
              <tbody className="global-tbody">
                {current.length ? current.map((r, i) => {
              const badge = r.dtrStatus === "Pending" ? "text-yellow-700 bg-yellow-100 font-semibold" : r.dtrStatus === "Approved" ? "text-blue-700 bg-blue-100 font-semibold" : r.dtrStatus === "Cancelled" ? "text-gray-700 bg-gray-200 font-semibold" : "text-red-700 bg-red-100 font-semibold";
                  return (
                    <tr key={i} className="global-tr">
                      <td className="global-td whitespace-nowrap w-[50px]">{applicationFileDate(r)}</td>
                      <td className="global-td whitespace-nowrap w-[50px]">{dayjs(r.dtrDate).format("MM/DD/YYYY")}</td>
                      <td className="global-td whitespace-nowrap w-[100px]">{r.dtrType}</td>
                      <td className="global-td whitespace-nowrap w-[100px]">{dayjs(r.dtrStart).format("MM/DD/YYYY hh:mm a")}</td>
                      <td className="global-td text-left max-w-[240px]"><div className="truncate">{r.dtrRemarks || "N/A"}</div></td>
                      <td className="global-td text-left max-w-[240px]" title={r.appRemarks || "N/A"}><div className="global-td text-slate-600 font-semibold">{approvalLabels(r.dtrStatus).remarks} </div><div className="global-td text-blue-700">{r.appRemarks || "N/A"} </div><div className="global-td text-slate-600 font-semibold">{approvalLabels(r.dtrStatus).actor} </div><div className="global-td text-xs text-blue-700">{approvalUser(r)} </div><div className="global-td text-xs text-slate-600 font-semibold">{approvalLabels(r.dtrStatus).date} </div><div className="global-td text-xs text-blue-700">{approvalDateTime(r)} </div></td>
                      {attachmentEnabled && <td className="global-td text-center whitespace-nowrap"><AttachmentViewer row={r} compact /></td>}
                      <td className="global-td text-center whitespace-nowrap w-[100px] p-2"><div className="inline-flex flex-col items-center gap-2"><span className={`inline-flex justify-center items-center text-xs w-[85px] py-1.5 rounded-xl ${badge}`}>{r.dtrStatus || "N/A"}</span>{(["Pending", "Approved"].includes(r?.dtrStatus)) ? <button className="inline-flex justify-center items-center text-xs w-[85px] py-1.5 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors" onClick={() => cancelApplication(r)}>Cancel</button> : ""}</div></td>
                    </tr>
                  );
                }) : (<tr><td colSpan={attachmentEnabled ? 8 : 7} className="px-4 py-6 text-center text-gray-500">No applications found.</td></tr>)}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        <div className="flex justify-between items-center mt-2 pt-2">
          <div className="text-xs text-gray-600">Showing <b>{filtered.length === 0 ? 0 : indexOfFirst + 1}-{Math.min(indexOfLast, filtered.length)}</b> of {filtered.length} entries</div>
          <div className="flex items-center text-sm border rounded-xl overflow-hidden">
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-1 border-r text-gray-700 hover:bg-blue-200 disabled:text-gray-400 disabled:cursor-not-allowed">&lt;</button>
            {[...Array(totalPages)].map((_, i) => (
              <button key={i} onClick={() => setCurrentPage(i + 1)} className={`px-3 py-1 border-r ${currentPage === i + 1 ? "bg-blue-800 text-white" : "text-gray-700 hover:bg-gray-200"}`}>{i + 1}</button>
            ))}
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-1 text-gray-700 hover:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed">&gt;</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimekeepingAdjustment;
