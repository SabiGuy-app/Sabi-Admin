import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack, MdBadge, MdBusiness, MdCancel, MdCheckCircle, MdEmail,
  MdFactCheck, MdFileDownload, MdLocationOn, MdPending, MdPhone, MdVerified,
} from "react-icons/md";
import { businessAPI } from "services/api";

const PAGE_SIZE = 10;
const unwrap = (response) => response?.data?.business || response?.data?.user || response?.data || response?.business || response;
const levelOf = (business) => Number(business?.kycLevel || 0);
const isComplete = (business) => levelOf(business) >= 4;
const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "N/A";
const servicePricingEntries = (service) => {
  const model = service?.pricingModel;
  if (model && typeof model === "object" && !Array.isArray(model)) {
    return Object.entries(model);
  }
  if (model) return [[model, service?.price ?? "Not provided"]];
  if (service?.price !== undefined && service?.price !== null) {
    return [["Price", service.price]];
  }
  return [];
};
const pricingLabel = (value) =>
  String(value)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
const pricingValue = (value) => {
  if (typeof value === "number") return `₦${value.toLocaleString("en-NG")}`;
  if (value === undefined || value === null || value === "") return "Not provided";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};

const BusinessKYC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [business, setBusiness] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        if (id) {
          const response = await businessAPI.getBusinessById(id);
          if (active) setBusiness(unwrap(response));
        } else {
          const response = await businessAPI.getAllBusinesses(currentPage, PAGE_SIZE);
          const payload = unwrap(response);
          const list = Array.isArray(payload) ? payload : payload?.businesses || payload?.users || [];
          const meta = payload?.pagination || payload?.meta || response?.pagination || {};
          const total = meta.totalPages || (meta.totalItems || meta.total ? Math.ceil((meta.totalItems || meta.total) / PAGE_SIZE) : 0);
          if (active) {
            setRecords(list);
            setTotalPages(total || 1);
            setHasNext(total ? currentPage < total : list.length === PAGE_SIZE);
          }
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load business KYC records.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [id, currentPage]);

  const counts = useMemo(() => ({
    all: records.length,
    pending: records.filter((item) => levelOf(item) === 3).length,
    completed: records.filter((item) => isComplete(item) && !item.kycVerified).length,
    verified: records.filter((item) => item.kycVerified).length,
    incomplete: records.filter((item) => levelOf(item) < 3).length,
  }), [records]);

  const visibleRecords = useMemo(() => records.filter((item) => {
    if (activeTab === "pending") return levelOf(item) === 3;
    if (activeTab === "completed") return isComplete(item) && !item.kycVerified;
    if (activeTab === "verified") return Boolean(item.kycVerified);
    if (activeTab === "incomplete") return levelOf(item) < 3;
    return true;
  }), [records, activeTab]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2500);
  };

  const handleDecision = async (decision) => {
    setDecisionBusy(true);
    try {
      if (decision === "verify") {
        await businessAPI.verifyBusinessKYC(id);
        setBusiness((current) => ({ ...current, kycVerified: true, kycCompleted: true, kycVerifiedAt: new Date().toISOString() }));
        notify("Business KYC verified successfully.");
      } else {
        await businessAPI.disputeBusinessKYC(id, reason.trim());
        setBusiness((current) => ({ ...current, kycVerified: false, kycRejected: true }));
        setShowDispute(false);
        setReason("");
        notify("Business KYC disputed successfully.");
      }
    } catch (err) {
      notify(err.message || `Unable to ${decision} business KYC.`, "error");
    } finally {
      setDecisionBusy(false);
    }
  };

  if (id) {
    const documents = [
      ["NIN / Identity Document", business?.ninSlip],
      ["CAC / Business Registration", business?.cacFile],
      ["Business Profile Photo", business?.profilePicture],
      ...(Array.isArray(business?.businessPhotos) ? business.businessPhotos.map((url, index) => [`Business Photo ${index + 1}`, url]) : []),
      ...(Array.isArray(business?.studioImages) ? business.studioImages.flatMap((item, groupIndex) => (item?.pictures || []).map((url, index) => [`Work Visual ${groupIndex + 1}.${index + 1}`, url])) : []),
    ].filter(([, url]) => typeof url === "string" && url);
    const status = business?.kycVerified ? "verified" : business?.kycRejected ? "disputed" : isComplete(business || {}) ? "completed" : levelOf(business) === 3 ? "pending" : "incomplete";
    const gradient = status === "verified" ? "from-green-500 to-emerald-700" : status === "completed" || status === "pending" ? "from-amber-500 to-orange-600" : status === "disputed" ? "from-red-500 to-rose-700" : "from-gray-500 to-gray-700";

    return <div className="mx-auto w-full max-w-6xl p-2">
      {toast && <div className="fixed right-6 top-6 z-50"><div className={`rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${toast.type === "error" ? "bg-red-600" : "bg-green-600"}`}>{toast.message}</div></div>}
      <div className="mb-6 flex items-center justify-between">
        <button onClick={() => navigate("/admin/business-kyc")} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"><MdArrowBack className="h-4 w-4" /> Back</button>
        <h1 className="text-2xl font-bold text-navy-700 dark:text-white">Business KYC Verification</h1>
      </div>
      {loading ? <div className="py-12 text-center text-sm text-gray-500">Loading business KYC...</div> : error ? <Card extra="w-full p-6"><p className="text-sm text-red-600">{error}</p></Card> : business ? <>
        <div className={`mb-6 rounded-2xl bg-gradient-to-r ${gradient} p-6 text-white shadow-xl`}>
          <div className="flex flex-col items-start gap-5 md:flex-row md:items-center">
            {business.profilePicture ? <img src={business.profilePicture} alt={business.fullName || "Business"} className="h-20 w-20 rounded-2xl border-2 border-white/60 object-cover" /> : <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-white/60 bg-white/20 text-2xl font-bold">{(business.BusinessName || business.businessCategory || "B")[0]}</div>}
            <div className="flex-1"><h2 className="text-2xl font-bold">{business.businessCategory || "Business"}</h2><p className="mt-1 text-sm text-white/80">{business.businessCategory || "Business Owner"} · {business.email || "No email"}</p>
              <div className="mt-3 flex flex-wrap gap-2"><span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-medium">{status === "verified" ? <MdCheckCircle /> : status === "pending" || status === "completed" ? <MdPending /> : <MdCancel />}{status === "completed" ? "Completed" : status === "pending" ? "Pending" : status[0].toUpperCase() + status.slice(1)}</span><span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">KYC Level {levelOf(business)}</span><span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">{business.businessCategory || "Business"}</span></div>
            </div>
            <div className="rounded-xl bg-white/15 px-4 py-3 text-center text-sm font-medium"><div className="mb-1 text-xs opacity-80">Joined</div>{dateLabel(business.createdAt)}</div>
          </div>
        </div>

        {!business.kycVerified && isComplete(business) && <div className="mb-6 flex flex-wrap gap-3">
          <button onClick={() => handleDecision("verify")} disabled={decisionBusy || !isComplete(business)} className="inline-flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:opacity-50"><MdCheckCircle className="h-4 w-4" />{decisionBusy ? "Saving..." : "Verify KYC"}</button>
          <button onClick={() => setShowDispute(true)} disabled={decisionBusy} className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-50"><MdCancel className="h-4 w-4" />Dispute KYC</button>
        </div>}

        <div className="mb-6 grid gap-6 md:grid-cols-2">
          <Card extra="w-full p-6"><div className="mb-4 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600"><MdVerified className="h-5 w-5" /></div><h3 className="text-lg font-bold text-navy-700 dark:text-white">KYC Status</h3></div><div className="space-y-3 text-sm">
            {[["Status", status === "completed" ? "Completed" : status === "pending" ? "Pending" : status[0].toUpperCase() + status.slice(1)], ["KYC Level", `${levelOf(business)}`], ["Completed", isComplete(business) ? "Yes" : "No"], ["Verified At", dateLabel(business.kycVerifiedAt)]].map(([label, value]) => <div key={label} className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50"><p className="text-xs text-gray-500">{label}</p><p className="font-bold text-navy-700 dark:text-white">{value}</p></div>)}
          </div></Card>
          <Card extra="w-full p-6"><div className="mb-4 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600"><MdEmail className="h-5 w-5" /></div><h3 className="text-lg font-bold text-navy-700 dark:text-white">Contact & Business Information</h3></div><div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
            {[[MdEmail, "Email", business.email], [MdPhone, "Phone", business.phoneNumber], [MdBusiness, "Category", business.businessCategory], [MdLocationOn, "Address", business.BusinessAddress], [MdLocationOn, "City of Operation", business.cityOfOperation]].map(([Icon, label, value]) => <div key={label} className="flex items-start gap-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50"><Icon className="mt-0.5 h-4 w-4 text-blue-500" /><div><p className="text-xs text-gray-500">{label}</p><p className="font-medium">{value || "Not provided"}</p></div></div>)}
          </div></Card>
          <Card extra="w-full p-6 md:col-span-2"><div className="mb-4 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600"><MdBadge className="h-5 w-5" /></div><h3 className="text-lg font-bold text-navy-700 dark:text-white">Services & Availability</h3></div>
            <div className="mb-4 grid gap-3 text-sm text-gray-700 dark:text-gray-300 sm:grid-cols-3"><p><b>Service locations:</b> {business.servicePlace?.join?.(", ") || "Not provided"}</p><p><b>Available days:</b> {business.availableDays?.join?.(", ") || "Not provided"}</p><p><b>Hours:</b> {business.businessHours?.start && business.businessHours?.end ? `${business.businessHours.start} – ${business.businessHours.end}` : "Not provided"}</p></div>
            {business.service?.length ? <div className="grid gap-3 sm:grid-cols-2">{business.service.map((service, index) => {
              const pricing = servicePricingEntries(service);
              return <div key={service._id || index} className="rounded-lg border border-gray-100 p-3 text-sm dark:border-gray-700"><p className="font-semibold text-navy-700 dark:text-white">{service.serviceName || `Service ${index + 1}`}</p>{pricing.length ? <div className="mt-1 space-y-1 text-gray-500">{pricing.map(([model, price]) => <p key={model}>{pricingLabel(model)}: {pricingValue(price)}</p>)}</div> : <p className="mt-1 text-gray-500">Pricing not provided</p>}</div>;
            })}</div> : <p className="text-sm text-gray-500">No services listed.</p>}
          </Card>
        </div>

        <Card extra="mb-6 w-full p-6"><div className="mb-4 flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600"><MdFileDownload className="h-5 w-5" /></div><h3 className="text-lg font-bold text-navy-700 dark:text-white">KYC Documents & Business Visuals</h3></div>
          {documents.length ? <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">{documents.map(([label, url]) => <a key={`${label}-${url}`} href={url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl border-2 border-purple-100 shadow-sm hover:shadow-lg dark:border-purple-900"><img src={url} alt={label} className="h-48 w-full object-cover transition-transform group-hover:scale-105" /><div className="p-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300"><MdFileDownload className="mb-1 inline h-4 w-4" /> {label}</div></a>)}</div> : <div className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">No KYC document links were provided.</div>}
        </Card>
      </> : <Card extra="w-full p-6"><p className="text-sm text-gray-500">Business not found.</p></Card>}

      {showDispute && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><Card extra="relative w-full max-w-md p-6"><button onClick={() => setShowDispute(false)} className="absolute right-4 top-4 text-gray-400">×</button><h3 className="mb-4 text-xl font-bold text-navy-700 dark:text-white">Dispute Business KYC</h3><label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Reason for dispute</label><textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain what needs to be corrected..." className="mb-4 h-28 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-navy-800 dark:text-white" /><div className="flex gap-2"><button onClick={() => setShowDispute(false)} className="flex-1 rounded-lg border px-4 py-2 text-sm">Cancel</button><button onClick={() => handleDecision("dispute")} disabled={decisionBusy || !reason.trim()} className="flex-1 rounded-lg bg-red-500 px-4 py-2 text-sm text-white disabled:opacity-50">{decisionBusy ? "Submitting..." : "Confirm Dispute"}</button></div></Card></div>}
    </div>;
  }

  const tabs = [["all", "All"], ["pending", "Pending (Level 3)"], ["completed", "Completed (Level 4)"], ["verified", "Verified"], ["incomplete", "Incomplete"]];
  const statusFor = (record) => record.kycVerified ? "verified" : isComplete(record) ? "completed" : levelOf(record) === 3 ? "pending" : "incomplete";
  const statusStyle = { verified: "bg-green-100 text-green-700", completed: "bg-emerald-100 text-emerald-700", pending: "bg-yellow-100 text-yellow-700", incomplete: "bg-red-100 text-red-700" };
  const statusIcon = { verified: <MdVerified />, completed: <MdVerified />, pending: <MdPending />, incomplete: <MdCancel /> };

  return <div>
    <h3 className="mb-6 mt-4 flex items-center gap-3 text-3xl font-bold text-navy-700 dark:text-white"><div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600"><MdFactCheck className="h-6 w-6 text-white" /></div>Business KYC & Verification</h3>
    <Card extra="w-full h-full sm:overflow-auto px-2 py-4">
      <p className="mb-5 px-3 text-sm text-gray-500">Business KYC is complete at level 4. Review completed applications and verify or dispute them.</p>
      <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-700">{tabs.map(([key, label]) => <button key={key} onClick={() => setActiveTab(key)} className={`px-4 pb-3 font-medium ${activeTab === key ? "border-b-2 border-brand-500 text-brand-500" : "text-gray-600 dark:text-gray-400"}`}>{label} ({counts[key]})</button>)}</div>
      {loading ? <div className="py-12 text-center text-sm text-gray-500">Loading businesses...</div> : error ? <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Error loading business KYC: {error}</div> : <>
        <div className="overflow-x-auto"><table className="w-full min-w-[780px]"><thead><tr className="bg-gradient-to-r from-brand-50 to-blue-50 text-left dark:from-brand-900/30 dark:to-blue-900/30">{["Business", "Phone", "KYC Status", "Date Joined", "Action"].map((label) => <th key={label} className="border-b border-gray-200 px-4 py-4 dark:border-gray-700"><p className="text-sm font-bold text-navy-700 dark:text-white">{label}</p></th>)}</tr></thead><tbody>
          {visibleRecords.length ? visibleRecords.map((record) => { const status = statusFor(record); return <tr key={record._id || record.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30"><td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700"><div className="flex items-center gap-3">{record.profilePicture ? <img src={record.profilePicture} alt="" className="h-10 w-10 rounded-full object-cover" /> : <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-500"><MdBusiness /></div>}<div><p className="text-sm font-medium text-navy-700 dark:text-white">{record.BusinessName || record.businessName || record.fullName || "Business"}</p><p className="text-xs text-gray-500">{record.fullName} · {record.email}</p></div></div></td><td className="border-b border-gray-200 px-4 py-4 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">{record.phoneNumber || "N/A"}</td><td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700"><p className="mb-1 text-sm font-medium text-navy-700 dark:text-white">Level {levelOf(record)}</p><span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${statusStyle[status]}`}>{statusIcon[status]}{status}</span></td><td className="border-b border-gray-200 px-4 py-4 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-400">{dateLabel(record.createdAt)}</td><td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700"><button onClick={() => navigate(`/admin/business-kyc/${record._id || record.id}`)} className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600">Review KYC</button></td></tr>; }) : <tr><td colSpan="5" className="py-8 text-center text-sm text-gray-500">No businesses found in this status.</td></tr>}
        </tbody></table></div>
        {records.length > 0 && <div className="mt-6 flex flex-wrap items-center justify-between gap-3 px-2"><p className="text-sm text-gray-600 dark:text-gray-400">Showing {(currentPage - 1) * PAGE_SIZE + 1} to {(currentPage - 1) * PAGE_SIZE + records.length} businesses</p><div className="flex items-center gap-2"><button onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1} className="rounded-md border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-gray-700">Previous</button><span className="text-sm">Page {currentPage} of {totalPages}</span><button onClick={() => setCurrentPage((page) => page + 1)} disabled={!hasNext} className="rounded-md border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-gray-700">Next</button></div></div>}
      </>}
    </Card>
  </div>;
};

export default BusinessKYC;
