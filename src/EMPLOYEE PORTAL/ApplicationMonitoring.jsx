/* eslint-disable react/prop-types */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import dayjs from "dayjs";
import html2pdf from "html2pdf.js";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Ban, CalendarDays, CheckCircle2, ChevronDown, ChevronRight, ChevronsDown, ChevronsUp, CircleX, Clock3, FileSpreadsheet, FileText, FilterX, LayoutGrid, List, RefreshCw, RotateCcw, Search, Table2, Users, X } from "lucide-react";
import API_ENDPOINTS from "../apiConfig";
import { useAuth } from "./AuthContext";
import { getAccessRights } from "./accessRights";
import { useSidebarStore } from "./useSidebarStore";

const text = (v) => String(v ?? "").trim();
const lower = (v) => text(v).toLowerCase();
const number = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;
const fmtNum = (v) => number(v).toFixed(2);
const monthStart = () => dayjs().startOf("month").format("YYYY-MM-DD");
const monthEnd = () => dayjs().endOf("month").format("YYYY-MM-DD");
const date = (v) => v && dayjs(v).isValid() ? dayjs(v).format("MM/DD/YYYY") : "-";
const dateTime = (v) => v && dayjs(v).isValid() ? dayjs(v).format("MM/DD/YYYY hh:mm A") : "-";
const escapeHtml = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
const field = (row, keys) => {
  const obj = row || {};
  for (const name of keys) {
    const key = Object.keys(obj).find((k) => k.toLowerCase() === name.toLowerCase());
    if (key && obj[key] !== null && obj[key] !== undefined && text(obj[key])) return obj[key];
  }
  return "";
};
const deepField = (obj, keys, depth = 0) => {
  if (!obj || typeof obj !== "object" || depth > 5) return "";
  const direct = field(obj, keys);
  if (text(direct)) return direct;
  for (const value of Object.values(obj)) if (value && typeof value === "object") {
    const nested = deepField(value, keys, depth + 1);
    if (text(nested)) return nested;
  }
  return "";
};
const extractRows = (input) => {
  if (typeof input === "string") { try { return extractRows(JSON.parse(input)); } catch { return []; } }
  if (Array.isArray(input)) return input.flatMap((item) => item && typeof item === "object" && ["result", "RESULT", "data", "records"].some((key) => item[key] !== undefined) ? extractRows(item.result ?? item.RESULT ?? item.data ?? item.records) : [item]).filter(Boolean);
  if (input && typeof input === "object") {
    if (input.success === false) throw new Error(input.message || "Inquiry failed.");
    return extractRows(input.data ?? input.records ?? input.result ?? input.RESULT);
  }
  return [];
};
const normalizeStatus = (value) => {
  const v = lower(value);
  if (v.includes("disapprove") || v.includes("reject")) return "Disapproved";
  if (v.includes("cancel")) return "Cancelled";
  if (v.includes("approve")) return "Approved";
  if (!v || v.includes("pending")) return "Pending";
  return text(value);
};
const statusClass = (v) => ({ Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200", Pending: "bg-amber-50 text-amber-700 ring-amber-200", Disapproved: "bg-rose-50 text-rose-700 ring-rose-200", Cancelled: "bg-slate-100 text-slate-700 ring-slate-300" }[v] || "bg-blue-50 text-blue-700 ring-blue-200");
const configs = {
  overtime: {
    title: "Overtime Monitoring", short: "Overtime", rightsKey: "canViewOvertimeMonitoring",
    inquiry: "getOvertimeInquiry", approver: "getOvertimeInquiryApprover", url: "/api/getOTInquiry", approverUrl: "/api/getOTInquiryApprover",
    stamp: ["otStamp", "ot_stamp"], date: ["otDate", "ot_date"], day: ["otDay", "ot_day"],
    type: ["otType", "ot_type"], description: ["otDesc", "ot_desc", "otType"],
    hours: ["otHrs", "ot_hrs"], remarks: ["otRemarks", "ot_remarks"], status: ["otStatus", "ot_status"],
    additional: [{ key: "day", label: "Day", minWidth: 110 }, { key: "type", label: "Overtime Type", minWidth: 130 }, { key: "description", label: "Description", minWidth: 180 }],
    groups: [{ value: "type", label: "Overtime Type" }, { value: "month", label: "Overtime Month" }],
  },
  officialBusiness: {
    title: "Official Business Monitoring", short: "Official Business", rightsKey: "canViewOfficialBusinessMonitoring",
    inquiry: "getOfficialBusinessInquiry", approver: "getOfficialBusinessInquiryApprover", url: "/api/getOBInquiry", approverUrl: "/api/getOBInquiryApprover",
    stamp: ["obStamp", "ob_stamp"], date: ["obDate", "ob_date"], day: ["obDay", "ob_day"],
    type: [], description: [], hours: ["obHrs", "ob_hrs", "duration"],
    remarks: ["obRemarks", "ob_remarks"], status: ["obStatus", "ob_status"],
    additional: [{ key: "day", label: "Day", minWidth: 110 }, { key: "timeIn", label: "Time In", minWidth: 145 }, { key: "timeOut", label: "Time Out", minWidth: 145 }, { key: "approvedTimeIn", label: "Approved Time In", minWidth: 145 }, { key: "approvedTimeOut", label: "Approved Time Out", minWidth: 145 }],
    groups: [{ value: "month", label: "Official Business Month" }],
  },
};
const baseColumns = [
  { key: "empNo", label: "Employee No", minWidth: 110 }, { key: "empName", label: "Employee Name", minWidth: 220 },
  { key: "branchName", label: "Branch", minWidth: 150 }, { key: "department", label: "Department", minWidth: 150 },
  { key: "payGroup", label: "Payroll Group", minWidth: 130 }, { key: "empStat", label: "Employee Status", minWidth: 130 },
  { key: "fileDate", label: "Filed Date", minWidth: 120 }, { key: "applicationDate", label: "Application Date", minWidth: 125 },
];
const endColumns = [
  { key: "requestedHours", label: "Requested Hours", minWidth: 130, numeric: true },
  { key: "approvedHours", label: "Approved Hours", minWidth: 130, numeric: true },
  { key: "status", label: "Status", minWidth: 110 }, { key: "remarks", label: "Employee Remarks", minWidth: 260 },
  { key: "appRemarks", label: "Approval Remarks", minWidth: 260 }, { key: "appUser", label: "Approved By", minWidth: 160 },
  { key: "appDateTime", label: "Approval Date", minWidth: 165 },
];
const normalizeRow = (raw, cfg, index) => {
  const empNo = text(field(raw, ["empNo", "empno", "EMP_NO"]));
  const applicationDate = field(raw, cfg.date);
  return {
    id: `${empNo}-${text(applicationDate)}-${text(field(raw, cfg.stamp))}-${index}`, empNo,
    empName: text(field(raw, ["empName", "emp_name", "employeeName"])),
    branchName: text(field(raw, ["branchName", "branch_name", "branchDescription"])),
    department: text(field(raw, ["deptName", "department", "orgName", "dept_name"])),
    payGroup: text(field(raw, ["payGroup", "pay_group"])), empStat: text(field(raw, ["empStat", "emp_stat"])),
    fileDate: field(raw, ["fileDate", "file_date"]), applicationDate, day: text(field(raw, cfg.day)),
    type: text(field(raw, cfg.type)), description: text(field(raw, cfg.description)),
    requestedHours: number(field(raw, cfg.hours)), approvedHours: number(field(raw, ["appHrs", "app_hrs"])),
    status: normalizeStatus(field(raw, cfg.status)), remarks: text(field(raw, cfg.remarks)),
    appRemarks: text(field(raw, ["appRemarks", "app_remarks"])), appUser: text(field(raw, ["appUser", "app_user"])),
    appDateTime: field(raw, ["appDateTime", "app1_date", "app_datetime"]),
    timeIn: field(raw, ["obStart", "ob_start"]), timeOut: field(raw, ["obEnd", "ob_end"]),
    approvedTimeIn: field(raw, ["appObstart", "app_obstart"]), approvedTimeOut: field(raw, ["appObend", "app_obend"]), raw,
  };
};
const display = (row, key) => {
  if (["fileDate", "applicationDate"].includes(key)) return date(row[key]);
  if (key === "appDateTime") return dateTime(row[key]);
  if (["requestedHours", "approvedHours"].includes(key)) return fmtNum(row[key]);
  if (["timeIn", "timeOut", "approvedTimeIn", "approvedTimeOut"].includes(key)) {
    const value = row[key];
    if (!text(value)) return "-";
    // SQL TIME values and full timestamps are both supported.
    const match = text(value).match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/);
    if (match) return dayjs(`2000-01-01T${match[1].padStart(2, "0")}:${match[2]}:00`).format("hh:mm A");
    return dayjs(value).isValid() ? dayjs(value).format("hh:mm A") : text(value);
  }
  return text(row[key]) || "-";
};
const compareRows = (a, b, key, direction) => {
  let result;
  if (["requestedHours", "approvedHours"].includes(key)) result = number(a[key]) - number(b[key]);
  else if (["fileDate", "applicationDate", "appDateTime"].includes(key)) result = (dayjs(a[key]).isValid() ? dayjs(a[key]).valueOf() : 0) - (dayjs(b[key]).isValid() ? dayjs(b[key]).valueOf() : 0);
  else result = display(a, key).localeCompare(display(b, key), undefined, { numeric: true, sensitivity: "base" });
  return result * (direction === "desc" ? -1 : 1);
};
const Metric = ({ label, value, Icon, accent, onClick, active, subtitle }) => {
  const cls = `rounded-xl border bg-white p-3.5 text-left shadow-sm transition sm:p-4 ${active ? "border-blue-500 ring-2 ring-blue-100" : "border-gray-200 hover:border-blue-200"}`;
  const content = <><div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</span><span className={`rounded-xl p-2 ${accent || "bg-blue-100 text-blue-800"}`}><Icon className="h-4 w-4" /></span></div><div className="text-xl font-bold text-blue-900">{value}</div>{subtitle && <div className="text-[10px] text-gray-500">{subtitle}</div>}</>;
  return onClick ? <button type="button" onClick={onClick} className={cls}>{content}</button> : <div className={cls}>{content}</div>;
};
const MultiSelect = ({ label, items, value, onChange }) => <div><label className="mb-1 block text-[11px] font-semibold text-gray-600">{label}</label><details className="group relative"><summary className="flex h-10 cursor-pointer list-none items-center justify-between rounded-xl border border-gray-200 bg-white px-3 text-xs text-gray-700 [&::-webkit-details-marker]:hidden"><span className="truncate">{value.length ? `${value.length} selected` : `All ${label}s`}</span><ChevronDown className="h-4 w-4" /></summary><div className="absolute z-50 mt-1 w-full min-w-56 rounded-xl border bg-white p-2 shadow-lg"><div className="mb-2 flex justify-between border-b pb-2"><button type="button" onClick={() => onChange([...items])} className="text-xs text-blue-800">Select All</button><button type="button" onClick={() => onChange([])} className="text-xs">Clear</button></div><div className="max-h-56 overflow-y-auto">{items.map((item) => <label key={item} className="flex gap-2 p-1.5 text-xs"><input type="checkbox" checked={value.includes(item)} onChange={() => onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item])} />{item}</label>)}</div></div></details></div>;

export default function ApplicationMonitoring({ kind }) {
  const cfg = configs[kind];
  const columns = useMemo(() => [...baseColumns, ...cfg.additional, ...endColumns], [cfg]);
  const { user } = useAuth();
  const rights = getAccessRights(user);
  const canViewEmployees = Boolean(rights[cfg.rightsKey]);
  const currentEmpNo = text(deepField(user, ["empNo", "empno", "EMP_NO", "employeeNo", "userCode", "USER_CODE"]));
  const currentEmpName = text(deepField(user, ["empName", "emp_name", "employeeName", "name", "userName"])) || currentEmpNo;
  const isSidebarOpen = useSidebarStore((state) => state.isOpen);
  const [viewportWidth, setViewportWidth] = useState(() => typeof window === "undefined" ? 1440 : window.visualViewport?.width || window.innerWidth);
  const [startDate, setStartDate] = useState(monthStart); const [endDate, setEndDate] = useState(monthEnd);
  const [scope, setScope] = useState("MY"); const [employeeNo, setEmployeeNo] = useState("");
  const [rows, setRows] = useState([]); const [directory, setDirectory] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL"); const [typeFilter, setTypeFilter] = useState("ALL");
  const [multiFilters, setMultiFilters] = useState({ branchName: [], department: [], payGroup: [], empStat: [] });
  const [search, setSearch] = useState(""); const [columnFilters, setColumnFilters] = useState({});
  const [showColumnFilters, setShowColumnFilters] = useState(true); const [showFilters, setShowFilters] = useState(false);
  const [groupBy, setGroupBy] = useState("none"); const [expandedGroups, setExpandedGroups] = useState({}); const [expandedRows, setExpandedRows] = useState({});
  const [sort, setSort] = useState({ key: "applicationDate", direction: "desc" });
  const [page, setPage] = useState(1); const [perPage, setPerPage] = useState(20);
  const [visibleKeys, setVisibleKeys] = useState(() => columns.map((c) => c.key));
  const [layoutMode, setLayoutMode] = useState("auto");
  const [loading, setLoading] = useState(false); const [refreshing, setRefreshing] = useState(false); const [error, setError] = useState("");
  const requestRef = useRef(0); const signatureRef = useRef(""); const initializedRef = useRef(false);
  const visibleColumns = useMemo(() => columns.filter((c) => visibleKeys.includes(c.key)), [columns, visibleKeys]);
  useEffect(() => { if (!canViewEmployees) { setScope("MY"); setEmployeeNo(currentEmpNo); } }, [canViewEmployees, currentEmpNo]);
  useEffect(() => { if (scope === "MY") setEmployeeNo(currentEmpNo); }, [scope, currentEmpNo]);
  useEffect(() => {
    const handler = () => setViewportWidth(window.visualViewport?.width || window.innerWidth);
    window.addEventListener("resize", handler); window.visualViewport?.addEventListener("resize", handler);
    return () => { window.removeEventListener("resize", handler); window.visualViewport?.removeEventListener("resize", handler); };
  }, []);
  const width = viewportWidth - (viewportWidth >= 1024 && isSidebarOpen ? 200 : 0);
  const effectiveLayout = layoutMode === "auto" ? (width < 640 ? "card" : width < 1024 ? "accordion" : "table") : layoutMode;
  useEffect(() => {
    if (!canViewEmployees || !currentEmpNo || !API_ENDPOINTS.getAllDTRHR) return undefined;
    let active = true;
    const end = dayjs(endDate).isAfter(dayjs(), "day") ? dayjs().format("YYYY-MM-DD") : endDate;
    axios.get(API_ENDPOINTS.getAllDTRHR, { params: { startDate, endDate: end, START_DATE: startDate, END_DATE: end, empno: currentEmpNo, EMPNO: currentEmpNo, empNo: currentEmpNo, EMP_NO: currentEmpNo } })
      .then((r) => { if (active) setDirectory(extractRows(r.data).map((x) => ({ empNo: text(field(x, ["empNo", "empno", "EMP_NO"])), empName: text(field(x, ["empName", "emp_name", "employeeName"])) })).filter((x) => x.empNo)); })
      .catch(() => { if (active) setDirectory([]); });
    return () => { active = false; };
  }, [canViewEmployees, currentEmpNo, startDate, endDate]);
  const target = scope === "MY" ? currentEmpNo : scope === "EMPLOYEE" && employeeNo ? employeeNo : "ALL";
  const load = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestRef.current;
    if (silent) setRefreshing(true); else { setLoading(true); setError(""); }
    try {
      if (!startDate || !endDate || dayjs(startDate).isAfter(dayjs(endDate), "day")) throw new Error("Please select a valid date range.");
      if (!target) throw new Error("Employee No. is missing from the logged-in user.");
      let endpoint = API_ENDPOINTS[cfg.inquiry] || cfg.url;
      let emp = target; let filterEmployee = false;
      if (scope !== "MY" && !rights.isHr && rights.canApprove) {
        endpoint = API_ENDPOINTS[cfg.approver] || cfg.approverUrl;
        emp = currentEmpNo; filterEmployee = target !== "ALL";
      }
      if (scope !== "MY" && !rights.isHr && !rights.canApprove) throw new Error("Access denied to employee monitoring.");
      const result = await axios.post(endpoint, { EMP_NO: emp, START_DATE: startDate, END_DATE: endDate, STAT: null }, { headers: { Accept: "application/json" } });
      let next = extractRows(result.data).map((item, i) => normalizeRow(item, cfg, i));
      if (filterEmployee) next = next.filter((r) => lower(r.empNo) === lower(target));
      if (requestId === requestRef.current) {
        const signature = JSON.stringify(next);
        if (signature !== signatureRef.current) { setRows(next); signatureRef.current = signature; }
        setPage(1); setError("");
      }
    } catch (e) {
      if (requestId === requestRef.current) {
        if (!silent) { setRows([]); signatureRef.current = ""; setError(e.response?.data?.message || e.message || `Unable to load ${cfg.short} records.`); }
      }
    } finally { if (requestId === requestRef.current) { setLoading(false); setRefreshing(false); } }
  }, [startDate, endDate, scope, target, cfg, rights.isHr, rights.canApprove, currentEmpNo]);
  useEffect(() => { if (currentEmpNo && !initializedRef.current) { initializedRef.current = true; load(); } }, [currentEmpNo, load]);
  const loadRef = useRef(load); useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => {
    const interval = window.setInterval(() => { if (!document.hidden && target) loadRef.current({ silent: true }); }, 60000);
    return () => window.clearInterval(interval);
  }, [target]);
  const employees = useMemo(() => {
    const map = new Map();
    [{ empNo: currentEmpNo, empName: currentEmpName }, ...directory, ...rows].forEach((x) => { if (x.empNo && !map.has(x.empNo)) map.set(x.empNo, { empNo: x.empNo, empName: x.empName || x.empNo }); });
    return [...map.values()].sort((a, b) => a.empName.localeCompare(b.empName, undefined, { numeric: true }));
  }, [currentEmpNo, currentEmpName, directory, rows]);
  const optionFor = (key) => [...new Set(rows.map((r) => text(r[key])).filter(Boolean))].sort();
  const types = useMemo(() => optionFor("type"), [rows]);
  const multiOptions = useMemo(() => Object.fromEntries(Object.keys(multiFilters).map((key) => [key, optionFor(key)])), [rows]);
  const counts = useMemo(() => Object.fromEntries(["Pending", "Approved", "Disapproved", "Cancelled"].map((s) => [s, rows.filter((r) => r.status === s).length])), [rows]);
  const filtered = useMemo(() => rows.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (cfg.short === "Overtime" && typeFilter !== "ALL" && r.type !== typeFilter) return false;
    if (Object.entries(multiFilters).some(([key, values]) => values.length && !values.some((v) => lower(r[key]) === lower(v)))) return false;
    if (search && !columns.map((c) => display(r, c.key)).join(" ").toLowerCase().includes(lower(search))) return false;
    return Object.entries(columnFilters).every(([key, value]) => !text(value) || lower(display(r, key)).includes(lower(value)));
  }), [rows, statusFilter, cfg, typeFilter, multiFilters, search, columns, columnFilters]);
  const sorted = useMemo(() => [...filtered].sort((a, b) => compareRows(a, b, sort.key, sort.direction)), [filtered, sort]);
  const totals = useMemo(() => ({ requestedHours: filtered.reduce((s, r) => s + r.requestedHours, 0), approvedHours: filtered.reduce((s, r) => s + r.approvedHours, 0) }), [filtered]);
  const groups = useMemo(() => {
    const map = new Map();
    sorted.forEach((r) => {
      const label = groupBy === "month" ? (dayjs(r.applicationDate).isValid() ? dayjs(r.applicationDate).format("MMMM YYYY") : "No Month") : groupBy === "empName" ? `${r.empName} (${r.empNo})` : r[groupBy] || "Unknown";
      if (!map.has(label)) map.set(label, []); map.get(label).push(r);
    });
    return [...map].map(([label, items]) => ({ id: `${groupBy}:${label}`, label, items, requestedHours: items.reduce((s, r) => s + r.requestedHours, 0), approvedHours: items.reduce((s, r) => s + r.approvedHours, 0) }));
  }, [sorted, groupBy]);
  const collection = groupBy === "none" ? sorted : groups;
  const pages = Math.max(1, Math.ceil(collection.length / perPage)); const safePage = Math.min(page, pages);
  const items = collection.slice((safePage - 1) * perPage, safePage * perPage);
  useEffect(() => { setPage(1); }, [statusFilter, typeFilter, multiFilters, search, columnFilters, groupBy, perPage]);
  const reset = () => { setStartDate(monthStart()); setEndDate(monthEnd()); setScope("MY"); setEmployeeNo(currentEmpNo); setStatusFilter("ALL"); setTypeFilter("ALL"); setMultiFilters({ branchName: [], department: [], payGroup: [], empStat: [] }); setSearch(""); setColumnFilters({}); setShowColumnFilters(true); setGroupBy("none"); setSort({ key: "applicationDate", direction: "desc" }); setPage(1); setPerPage(20); setLayoutMode("auto"); setExpandedGroups({}); setExpandedRows({}); setError(""); };
  const clearFilters = () => { setStatusFilter("ALL"); setTypeFilter("ALL"); setMultiFilters({ branchName: [], department: [], payGroup: [], empStat: [] }); setSearch(""); setColumnFilters({}); };
  const activeFilters = statusFilter !== "ALL" || typeFilter !== "ALL" || search || Object.values(multiFilters).some((v) => v.length) || Object.values(columnFilters).some((v) => text(v));
  const sortBy = (key) => setSort((prev) => prev.key !== key ? { key, direction: "asc" } : prev.direction === "asc" ? { key, direction: "desc" } : prev.direction === "desc" ? { key: "", direction: "" } : { key, direction: "asc" });
  const toggleGroup = (id) => setExpandedGroups((prev) => ({ ...prev, [id]: prev[id] === false }));
  const exportRows = () => {
    const records = [];
    const addRow = (r) => records.push(Object.fromEntries(columns.map((c) => [c.label, c.key === "empNo" && /^\d+$/.test(r.empNo) ? r.empNo.padStart(10, "0") : ["requestedHours", "approvedHours"].includes(c.key) ? number(r[c.key]) : display(r, c.key)])));
    if (groupBy === "none") sorted.forEach(addRow);
    else groups.forEach((group) => { group.items.forEach(addRow); records.push({ "Employee No": `${group.label} Subtotal`, "Requested Hours": fmtNum(group.requestedHours), "Approved Hours": fmtNum(group.approvedHours) }); });
    records.push({ "Employee No": "Grand Total", "Requested Hours": fmtNum(totals.requestedHours), "Approved Hours": fmtNum(totals.approvedHours) });
    return records;
  };
  const exportReport = (pdf) => {
    if (!sorted.length) return;
    const data = exportRows(); const headers = columns.map((c) => c.label);
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/><style>body{font-family:Arial;color:#0f172a}h1{font-size:18px}p{font-size:11px;font-weight:bold}table{border-collapse:collapse;width:100%;font-size:${pdf ? 7 : 10}px}th{background:#e2e8f0;text-align:left}td,th{padding:4px;border-bottom:1px solid #eee}</style></head><body><h1>${escapeHtml(cfg.title)}</h1><p>${escapeHtml(target === "ALL" ? "All Employees" : target)} - ${escapeHtml(dayjs(startDate).format("MMMM D, YYYY"))} to ${escapeHtml(dayjs(endDate).format("MMMM D, YYYY"))}</p><table><thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${data.map((r) => `<tr>${headers.map((h) => `<td style="${["Employee No", "Approval Date"].includes(h) ? 'mso-number-format:\\@;' : ""}">${escapeHtml(r[h] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
    const name = `${cfg.title.replaceAll(" ", "_")}_${target}_${startDate}_to_${endDate}`;
    if (pdf) { const node = document.createElement("div"); node.innerHTML = html; html2pdf().set({ margin: 8, filename: `${name}.pdf`, image: { type: "jpeg", quality: 1 }, html2canvas: { scale: 2 }, jsPDF: { unit: "pt", format: "letter", orientation: "landscape" }, pagebreak: { mode: ["avoid-all", "css", "legacy"] } }).from(node).save(); }
    else { const url = URL.createObjectURL(new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" })); const a = document.createElement("a"); a.href = url; a.download = `${name}.xls`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
  };
  const summaryCells = (label, result) => {
    const first = visibleColumns.findIndex((c) => c.numeric);
    if (first < 0) return <td colSpan={visibleColumns.length} className="px-3 py-2 text-right font-semibold">{label}</td>;
    return <>{first > 0 && <td colSpan={first} className="px-3 py-2 text-right font-semibold">{label}</td>}{visibleColumns.slice(first).map((c) => <td key={c.key} className={`px-3 py-2 text-right font-bold ${c.key === "approvedHours" ? "text-emerald-800" : "text-blue-900"}`}>{c.numeric ? fmtNum(result[c.key]) : ""}</td>)}</>;
  };
  const recordRow = (r) => <tr key={r.id} className="group bg-white hover:bg-blue-50/70">{visibleColumns.map((c) => <td key={c.key} title={display(r, c.key)} style={{ minWidth: c.minWidth }} className={`whitespace-nowrap border-b border-gray-100 px-3 py-2.5 align-middle text-[11px] text-gray-700 ${c.numeric ? "text-right" : "text-left"} ${c.key === "empName" ? "sticky left-0 z-10 w-[320px] min-w-[320px] max-w-[320px] overflow-hidden bg-white text-ellipsis shadow-sm group-hover:bg-blue-50" : ""}`}>{c.key === "status" ? <span className={`inline-flex w-[92px] justify-center rounded-xl px-2.5 py-1 font-semibold ring-1 ${statusClass(r.status)}`}>{r.status}</span> : c.numeric ? <span className={`font-bold ${c.key === "approvedHours" ? "text-emerald-800" : "text-blue-900"}`}>{display(r, c.key)}</span> : display(r, c.key)}</td>)}</tr>;
  const details = (r) => <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{[["Employee", `${r.empName} (${r.empNo})`], ["Branch / Department", `${r.branchName || "-"} / ${r.department || "-"}`], ["Application Date", date(r.applicationDate)], ["Requested / Approved", `${fmtNum(r.requestedHours)} / ${fmtNum(r.approvedHours)} hours`], ...cfg.additional.map((c) => [c.label, display(r, c.key)]), ["Employee Remarks", r.remarks || "-"], ["Approval Details", `${r.appRemarks || "-"} · ${r.appUser || "No approver"} · ${dateTime(r.appDateTime)}`]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><div className="text-[11px] font-semibold text-slate-500">{label}</div><div className="mt-1 break-words text-sm font-medium text-slate-800">{value}</div></div>)}</div>;
  const recordCard = (r) => <article key={r.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"><div className="flex items-start justify-between gap-2 border-b p-4"><div><div className="font-bold text-slate-800">{r.empName || r.empNo}</div><div className="text-[11px] text-slate-500">{r.empNo} · {r.branchName || "No Branch"}</div></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${statusClass(r.status)}`}>{r.status}</span></div><div className="space-y-3 p-4"><div className="flex justify-between gap-3"><div><div className="text-[11px] text-slate-500">Application Date</div><div className="font-semibold">{date(r.applicationDate)}</div></div><div className="text-right"><div className="text-[11px] text-slate-500">Requested</div><div className="text-xl font-bold text-blue-800">{fmtNum(r.requestedHours)} hrs</div></div></div><div className="rounded-xl bg-emerald-50 p-3"><div className="text-[11px] font-semibold text-emerald-700">Approved</div><div className="font-bold text-emerald-900">{fmtNum(r.approvedHours)} hours</div></div>{cfg.additional.map((c) => <div key={c.key}><div className="text-[11px] text-slate-500">{c.label}</div><div className="text-xs font-medium">{display(r, c.key)}</div></div>)}<div><div className="text-[11px] text-slate-500">Remarks</div><div className="text-xs">{r.remarks || "-"}</div></div><div className="border-t pt-3 text-[11px] text-slate-500">Filed {date(r.fileDate)} · {r.appUser ? `Processed by ${r.appUser}` : "Not yet processed"}</div></div></article>;
  const accordionRow = (r) => <article key={r.id} className="overflow-hidden rounded-xl border bg-white"><button type="button" onClick={() => setExpandedRows((v) => ({ ...v, [r.id]: !v[r.id] }))} className="flex w-full items-center gap-3 p-4 text-left hover:bg-blue-50">{expandedRows[r.id] ? <ChevronDown className="h-4 w-4 text-blue-800" /> : <ChevronRight className="h-4 w-4 text-blue-800" />}<div className="min-w-0 flex-1"><div className="truncate font-semibold">{r.empName || r.empNo}</div><div className="truncate text-[11px] text-slate-500">{date(r.applicationDate)} · {r.status}</div></div><div className="text-right"><div className="font-bold text-blue-800">{fmtNum(r.requestedHours)} hrs</div><div className="text-[10px] font-semibold text-emerald-700">{fmtNum(r.approvedHours)} approved</div></div></button>{expandedRows[r.id] && <div className="border-t p-4">{details(r)}</div>}</article>;
  const renderedGroups = (renderer, mode) => items.map((group) => <section key={group.id} className="overflow-hidden rounded-xl border bg-white"><button type="button" onClick={() => toggleGroup(group.id)} className="flex w-full items-center gap-2 bg-blue-50 px-4 py-3 text-left">{expandedGroups[group.id] !== false ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}<span className="min-w-0 flex-1 font-semibold text-blue-900">{group.label}</span><span className="rounded-full bg-white px-2 text-[11px]">{group.items.length} records</span><span className="text-xs font-bold text-blue-900">{fmtNum(group.requestedHours)} requested · {fmtNum(group.approvedHours)} approved</span></button>{expandedGroups[group.id] !== false && <div className={mode === "card" ? "grid gap-4 p-4 md:grid-cols-2 2xl:grid-cols-3" : "space-y-2 p-3"}>{group.items.map(renderer)}</div>}</section>);
  const renderData = () => {
    if (effectiveLayout !== "table") {
      if (loading) return <div className="p-12 text-center text-xs text-gray-500">Loading {cfg.short} records...</div>;
      if (!items.length) return <div className="p-12 text-center text-xs text-gray-500">No {cfg.short} records found.</div>;
      if (groupBy !== "none") return <div className="space-y-3 p-4">{renderedGroups(effectiveLayout === "card" ? recordCard : accordionRow, effectiveLayout)}</div>;
      return effectiveLayout === "card" ? <div className="grid gap-4 p-4 md:grid-cols-2 2xl:grid-cols-3">{items.map(recordCard)}</div> : <div className="space-y-2 p-4">{items.map(accordionRow)}</div>;
    }
    return <div className="max-h-[500px] w-full max-w-full overflow-auto rounded-xl border border-gray-200"><table className="w-full min-w-[1800px] border-separate border-spacing-0 text-left"><thead className="sticky top-0 z-30 bg-blue-800"><tr>{visibleColumns.map((c) => <th key={c.key} style={{ minWidth: c.minWidth }} className={`whitespace-nowrap border-b border-blue-900 bg-blue-800 px-2 py-2 text-[11px] font-semibold text-white ${c.key === "empName" ? "sticky left-0 z-40 min-w-[320px]" : ""}`}><button type="button" onClick={() => sortBy(c.key)} className="inline-flex w-full items-center gap-1"><span>{c.label}</span>{sort.key !== c.key ? <ArrowUpDown className="h-3 w-3" /> : sort.direction === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}</button></th>)}</tr>{showColumnFilters && <tr>{visibleColumns.map((c) => <th key={c.key} className={`bg-blue-50 px-2 py-2 ${c.key === "empName" ? "sticky left-0 z-40 min-w-[320px]" : ""}`}><input type="text" value={columnFilters[c.key] || ""} onChange={(e) => setColumnFilters((v) => ({ ...v, [c.key]: e.target.value }))} placeholder="Filter" className="h-8 w-full rounded-xl border bg-white px-2 text-[11px] font-normal" /></th>)}</tr>}</thead><tbody>{loading ? <tr><td colSpan={visibleColumns.length} className="p-12 text-center text-xs">Loading {cfg.short} records...</td></tr> : !items.length ? <tr><td colSpan={visibleColumns.length} className="p-12 text-center text-xs">No {cfg.short} records found.</td></tr> : groupBy === "none" ? items.map(recordRow) : items.map((group) => <Fragment key={group.id}><tr className="bg-blue-50"><td className="sticky left-0 z-10 min-w-[320px] bg-blue-50 px-3 py-2"><button type="button" onClick={() => toggleGroup(group.id)} className="flex items-center gap-2 font-semibold text-blue-900">{expandedGroups[group.id] !== false ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}{group.label} ({group.items.length})</button></td><td colSpan={Math.max(1, visibleColumns.length - 1)} className="bg-blue-50 px-3 text-right text-xs font-bold text-blue-900">{fmtNum(group.requestedHours)} requested · {fmtNum(group.approvedHours)} approved hours</td></tr>{expandedGroups[group.id] !== false && group.items.map(recordRow)}<tr className="bg-blue-50/50">{summaryCells("Subtotal:", group)}</tr></Fragment>)}</tbody>{sorted.length > 0 && <tfoot className="sticky bottom-0 z-10 bg-blue-50"><tr>{summaryCells("Total:", totals)}</tr></tfoot>}</table></div>;
  };
  const fieldClass = "h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-xs text-gray-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100";
  return <div className={`ml-0 mt-[80px] min-h-screen w-full min-w-0 max-w-[100vw] overflow-x-hidden bg-gray-100 p-2 sm:p-4 ${isSidebarOpen ? "lg:ml-[200px] lg:w-[calc(99vw-200px)] lg:max-w-[calc(100vw-200px)]" : "lg:ml-0 lg:w-full lg:max-w-[100vw]"}`}><div className="mx-auto w-full min-w-0 max-w-full space-y-4"><div className="global-div-header-ui"><h1 className="global-div-headertext-ui">{cfg.title}</h1></div><section className="min-w-0 max-w-full rounded-xl bg-white p-4 shadow-md sm:p-5"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div><h2 className="text-base font-semibold text-gray-900">Filter {cfg.short} Records</h2><p className="mt-1 text-xs text-gray-500">Review {cfg.short.toLowerCase()} applications, approved hours, aging, and approval status in one responsive view.</p></div><div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap"><button type="button" onClick={() => load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading || refreshing ? "animate-spin" : ""}`} />{loading ? "Loading..." : "Load"}</button>{canViewEmployees ? <button type="button" onClick={() => exportReport(false)} disabled={!sorted.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><FileSpreadsheet className="h-4 w-4" />Export Excel</button> : <button type="button" onClick={() => exportReport(true)} disabled={!sorted.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><FileText className="h-4 w-4" />Export PDF</button>}<button type="button" onClick={reset} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-800 px-3 py-2 text-xs font-semibold text-white"><RotateCcw className="h-4 w-4" />Reset</button></div></div><div className="mt-3 flex justify-end sm:hidden"><button type="button" onClick={() => setShowFilters((v) => !v)} className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">{showFilters ? "Hide Filter Options" : "Show Filter Options"}</button></div><div className={`${showFilters ? "block" : "hidden"} sm:block`}><div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[8rem_8rem_12rem_minmax(14rem,1fr)_9rem_13rem]"><div><label className="mb-1 block text-[11px] font-semibold text-gray-600">Start Date</label><div className="relative"><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={fieldClass} /><CalendarDays className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-blue-700" /></div></div><div><label className="mb-1 block text-[11px] font-semibold text-gray-600">End Date</label><input type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className={fieldClass} /></div><div><label className="mb-1 block text-[11px] font-semibold text-gray-600">{cfg.short} View</label><select value={scope} disabled={!canViewEmployees} onChange={(e) => { setScope(e.target.value); setEmployeeNo(""); setRows([]); signatureRef.current = ""; }} className={fieldClass}><option value="MY">My {cfg.short}</option><option value="EMPLOYEE">Employee {cfg.short}</option></select></div><div><label className="mb-1 block text-[11px] font-semibold text-gray-600">Employee Name</label><select value={scope === "MY" ? currentEmpNo : employeeNo} disabled={scope !== "EMPLOYEE" || !canViewEmployees} onChange={(e) => setEmployeeNo(e.target.value)} className={fieldClass}><option value="">All Employees</option>{employees.map((e) => <option key={e.empNo} value={e.empNo}>({e.empNo}) - {e.empName}</option>)}</select></div><div><label className="mb-1 block text-[11px] font-semibold text-gray-600">Status</label><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={fieldClass}><option value="ALL">All Status</option>{["Pending", "Approved", "Disapproved", "Cancelled"].map((v) => <option key={v}>{v}</option>)}</select></div>{cfg.short === "Overtime" && <div><label className="mb-1 block text-[11px] font-semibold text-gray-600">Overtime Type</label><select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={fieldClass}><option value="ALL">All Overtime Types</option>{types.map((v) => <option key={v}>{v}</option>)}</select></div>}</div><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["branchName", "Branch"], ["department", "Department"], ["payGroup", "Payroll Group"], ["empStat", "Employee Status"]].map(([key, label]) => <MultiSelect key={key} label={label} items={multiOptions[key]} value={multiFilters[key]} onChange={(value) => setMultiFilters((v) => ({ ...v, [key]: value }))} />)}</div><div className="mt-3 flex flex-col gap-3 xl:flex-row xl:items-end"><div className="min-w-0 flex-1"><label className="mb-1 block text-[11px] font-semibold text-gray-600">Search</label><div className="relative"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee, date, status, remarks, or approver..." className={`${fieldClass} pl-9 pr-9`} />{search && <button type="button" onClick={() => setSearch("")} className="absolute right-3 top-3"><X className="h-4 w-4" /></button>}</div></div><div className="grid grid-cols-1 gap-2 sm:grid-cols-4 2xl:flex"><div className="sm:w-[150px]"><label className="mb-1 block text-[11px] font-semibold text-gray-600">Group By</label><select value={groupBy} onChange={(e) => { setGroupBy(e.target.value); setExpandedGroups({}); }} className={fieldClass}>{[{ value: "none", label: "No Grouping" }, { value: "empName", label: "Employee" }, { value: "branchName", label: "Branch" }, { value: "department", label: "Department" }, { value: "payGroup", label: "Payroll Group" }, { value: "empStat", label: "Employee Status" }, { value: "status", label: "Status" }, ...cfg.groups].map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}</select></div><div className="sm:w-[140px]"><label className="mb-1 block text-[11px] font-semibold text-gray-600">Layout</label><select value={layoutMode} onChange={(e) => setLayoutMode(e.target.value)} className={fieldClass}><option value="auto">Auto Responsive</option><option value="table">Table</option><option value="accordion">Accordion</option><option value="card">Card</option></select></div><button type="button" onClick={() => setShowColumnFilters((v) => !v)} className={`mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold ${showColumnFilters ? "border-blue-800 bg-blue-800 text-white" : "bg-white"}`}><Table2 className="h-4 w-4" />Column Filters</button><details className="group relative mt-auto"><summary className="inline-flex h-10 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border bg-white px-3 text-xs font-semibold [&::-webkit-details-marker]:hidden"><LayoutGrid className="h-4 w-4" />Columns <ChevronDown className="h-4 w-4" /></summary><div className="absolute right-0 z-50 mt-1 w-64 rounded-xl border bg-white p-2 shadow-lg"><button type="button" onClick={() => setVisibleKeys(columns.map((c) => c.key))} className="mb-2 text-xs text-blue-800">Show All ({visibleKeys.length}/{columns.length})</button><div className="max-h-72 overflow-y-auto">{columns.map((c) => <label key={c.key} className="flex gap-2 p-1.5 text-xs"><input type="checkbox" checked={visibleKeys.includes(c.key)} onChange={() => setVisibleKeys((v) => v.includes(c.key) ? (v.length > 1 ? v.filter((x) => x !== c.key) : v) : [...v, c.key])} />{c.label}</label>)}</div></div></details><button type="button" disabled={!activeFilters} onClick={clearFilters} className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-white px-3 text-xs font-semibold disabled:opacity-50"><FilterX className="h-4 w-4" />Clear Filters</button></div></div>{showColumnFilters && effectiveLayout !== "table" && <div className="mt-4 rounded-xl bg-gray-50 p-3"><div className="mb-2 text-xs font-semibold">Column Filters</div><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{visibleColumns.map((c) => <label key={c.key} className="text-[11px]">{c.label}<input value={columnFilters[c.key] || ""} onChange={(e) => setColumnFilters((v) => ({ ...v, [c.key]: e.target.value }))} className="mt-1 h-9 w-full rounded-xl border px-2" /></label>)}</div></div>}</div><div className="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-4">{[["Pending", Clock3, "bg-amber-100 text-amber-700"], ["Approved", CheckCircle2, "bg-emerald-100 text-emerald-700"], ["Disapproved", CircleX, "bg-rose-100 text-rose-700"], ["Cancelled", Ban, "bg-slate-100 text-slate-700"]].map(([s, Icon, accent]) => <Metric key={s} label={s} value={counts[s]} Icon={Icon} accent={accent} active={statusFilter === s} onClick={() => setStatusFilter((v) => v === s ? "ALL" : s)} />)}</div><div className="mt-5 grid grid-cols-2 gap-2.5 md:grid-cols-4"><Metric label="Loaded Records" value={rows.length} Icon={Table2} /><Metric label="Displayed Records" value={filtered.length} Icon={Users} accent="bg-violet-100 text-violet-700" /><Metric label="Requested Hours" value={fmtNum(totals.requestedHours)} Icon={Clock3} /><Metric label="Pending 3+ Days" value={rows.filter((r) => r.status === "Pending" && dayjs(r.fileDate).isValid() && dayjs().diff(dayjs(r.fileDate), "day") >= 3).length} Icon={AlertTriangle} accent="bg-rose-100 text-rose-700" subtitle="Needs follow-up" onClick={() => setStatusFilter("Pending")} /></div></section>{error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">{error}</div>}<section className="min-w-0 overflow-hidden rounded-xl bg-white shadow-lg"><div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="text-base font-semibold text-gray-900">{cfg.short} Records</div><div className="mt-0.5 text-[11px] text-gray-500">Status cards are clickable. Data refreshes automatically every 60 seconds while this page is visible.</div></div><div className="flex items-center gap-2">{groupBy !== "none" && <><button type="button" onClick={() => setExpandedGroups(Object.fromEntries(groups.map((g) => [g.id, true])))} className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px]"><ChevronsDown className="h-4 w-4" />Expand All</button><button type="button" onClick={() => setExpandedGroups(Object.fromEntries(groups.map((g) => [g.id, false])))} className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px]"><ChevronsUp className="h-4 w-4" />Collapse All</button></>}<div className="rounded-xl border border-blue-200 bg-blue-50 px-2 py-1.5 text-[11px] font-semibold capitalize text-blue-800">{effectiveLayout === "table" ? <Table2 className="inline h-4 w-4" /> : effectiveLayout === "card" ? <LayoutGrid className="inline h-4 w-4" /> : <List className="inline h-4 w-4" />} {effectiveLayout}</div></div></div>{renderData()}<div className="flex flex-col justify-between gap-3 border-t px-4 py-3 text-[11px] text-gray-600 lg:flex-row lg:items-center"><span>Showing <b>{collection.length ? (safePage - 1) * perPage + 1 : 0}-{Math.min(safePage * perPage, collection.length)}</b> of {collection.length} {groupBy === "none" ? "records" : "groups"}{groupBy !== "none" && ` (${filtered.length} total records)`}</span><div className="flex items-center gap-2"><label>{groupBy === "none" ? "Rows" : "Groups"} per page <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))} className="ml-2 h-8 rounded-xl border px-2">{[10, 20, 50, 100, 200].map((v) => <option key={v}>{v}</option>)}</select></label><button type="button" onClick={() => setPage((v) => Math.max(1, v - 1))} disabled={safePage <= 1} className="rounded-xl border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {safePage} of {pages}</span><button type="button" onClick={() => setPage((v) => Math.min(pages, v + 1))} disabled={safePage >= pages} className="rounded-xl border px-3 py-2 disabled:opacity-40">Next</button></div></div></section></div></div>;
}
