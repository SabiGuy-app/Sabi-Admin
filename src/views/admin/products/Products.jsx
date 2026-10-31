import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import { MdArrowBack, MdCheckCircle, MdClose, MdImage, MdInventory2, MdSearch } from "react-icons/md";
import { productsAPI } from "services/api";

const STATUSES = ["all", "pending", "approved", "rejected"];
const unwrapProducts = (response) => {
  const payload = response?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(response?.products)) return response.products;
  return [];
};
const dateLabel = (value) => value ? new Date(value).toLocaleString() : "—";
const ownerLabel = (owner) => {
  if (!owner || typeof owner !== "object") return owner || "—";
  return owner.fullName || owner.BusinessName || owner.businessName || owner.name || owner.email || owner._id || "—";
};
const money = (product) => {
  const amount = Number(product?.price);
  if (!Number.isFinite(amount)) return "—";
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency: product.currency || "NGN", maximumFractionDigits: 2 }).format(amount); }
  catch { return `${product.currency || "NGN"} ${amount.toLocaleString()}`; }
};
const statusStyle = (status) => ({
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  approved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
}[status] || "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200");

const Products = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const loadProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await productsAPI.getAllProducts();
      setProducts(unwrapProducts(response));
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally { setLoading(false); }
  };

  useEffect(() => { loadProducts(); }, []);

  const product = products.find((item) => item._id === id);
  const counts = useMemo(() => Object.fromEntries(
    ["all", "pending", "approved", "rejected"].map((status) => [status,
      status === "all" ? products.length : products.filter((item) => item.status === status).length])
  ), [products]);
  const visibleProducts = useMemo(() => products.filter((item) => {
    const matchesTab = activeTab === "all" || item.status === activeTab;
    const query = search.trim().toLowerCase();
    return matchesTab && (!query || [item.name, item.description, item.ownerType, item.status, ownerLabel(item.owner)].some((value) => String(value || "").toLowerCase().includes(query)));
  }), [products, activeTab, search]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };
  const submitReview = async () => {
    if (!product || !decision) return;
    setBusy(true);
    try {
      await productsAPI.reviewProduct(product._id, decision, note);
      setProducts((current) => current.map((item) => item._id === product._id
        ? { ...item, status: decision, reviewNote: note.trim() || item.reviewNote, reviewedAt: new Date().toISOString() }
        : item));
      setDecision("");
      setNote("");
      notify(`Product ${decision} successfully.`);
    } catch (err) {
      notify(err.message || `Unable to ${decision} product.`, "error");
    } finally { setBusy(false); }
  };

  const back = () => navigate("/admin/products");
  if (id) return <div className="mt-3 flex flex-col gap-5">
    <button onClick={back} className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"><MdArrowBack /> Back to Products</button>
    {loading ? <Card extra="p-8 text-center text-sm text-gray-500">Loading product...</Card> : error ? <Card extra="p-6"><p className="text-sm text-red-600">{error}</p></Card> : !product ? <Card extra="p-8 text-center"><p className="font-medium text-navy-700 dark:text-white">Product not found</p><p className="mt-1 text-sm text-gray-500">It may have been removed or is not included in the products response.</p></Card> : <>
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold text-navy-700 dark:text-white">Product Review</h1><p className="mt-1 text-sm text-gray-500">Review the product details and decide whether it can be listed.</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(product.status)}`}>{product.status}</span></div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)]">
        <Card extra="overflow-hidden p-0"><div className="flex min-h-64 items-center justify-center bg-gray-50 dark:bg-navy-800">{product.productImage ? <a href={product.productImage} target="_blank" rel="noreferrer"><img src={product.productImage} alt={product.name} className="max-h-[420px] w-full object-contain" /></a> : <MdImage className="h-16 w-16 text-gray-300" />}</div><div className="p-6"><p className="text-sm text-gray-500">Product description</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700 dark:text-gray-300">{product.description || "No description provided."}</p></div></Card>
        <div className="flex flex-col gap-5"><Card extra="p-6"><h2 className="mb-4 text-lg font-bold text-navy-700 dark:text-white">{product.name || "Unnamed product"}</h2><p className="mb-5 text-2xl font-bold text-brand-500">{money(product)}</p><div className="space-y-4 text-sm">{[["Owner type", product.ownerType], ["Owner", ownerLabel(product.owner)], ["Owner email", typeof product.owner === "object" ? product.owner.email : ""], ["Owner ID", typeof product.owner === "object" ? product.owner._id : product.owner], ["Created", dateLabel(product.createdAt)], ["Last updated", dateLabel(product.updatedAt)], ["Reviewed", dateLabel(product.reviewedAt)], ["Review note", product.reviewNote || "—"]].map(([label, value]) => <div key={label}><p className="text-xs text-gray-500">{label}</p><p className="mt-1 break-words font-medium text-navy-700 dark:text-gray-200">{value || "—"}</p></div>)}</div></Card>
          {product.status === "pending" && <Card extra="p-6"><h2 className="mb-3 font-bold text-navy-700 dark:text-white">Review decision</h2><label className="mb-2 block text-sm text-gray-600 dark:text-gray-300">Note <span className="text-gray-400">(optional)</span></label><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder="Add a note for the product owner..." className="mb-4 w-full rounded-lg border border-gray-200 bg-white p-3 text-sm dark:border-gray-700 dark:bg-navy-800 dark:text-white" /><div className="flex flex-wrap gap-2"><button onClick={() => setDecision("approved")} disabled={busy} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-500 px-3 py-2.5 text-sm font-semibold text-white hover:bg-green-600 disabled:opacity-50"><MdCheckCircle /> Approve</button><button onClick={() => setDecision("rejected")} disabled={busy} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-500 px-3 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"><MdClose /> Reject</button></div></Card>}
        </div>
      </div>
    </>}
    {decision && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><Card extra="w-full max-w-md p-6"><h3 className="text-lg font-bold capitalize text-navy-700 dark:text-white">Confirm {decision}</h3><p className="my-3 text-sm text-gray-600 dark:text-gray-300">{decision === "approved" ? "This product will be marked as approved." : "This product will be marked as rejected."}</p><div className="flex gap-3"><button onClick={() => setDecision("")} disabled={busy} className="flex-1 rounded-lg border border-gray-200 px-4 py-2 text-sm dark:border-gray-700 dark:text-gray-300">Cancel</button><button onClick={submitReview} disabled={busy} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${decision === "approved" ? "bg-green-500" : "bg-red-500"}`}>{busy ? "Saving..." : `Confirm ${decision}`}</button></div></Card></div>}
    {toast && <div className={`fixed bottom-5 right-5 z-[60] rounded-lg px-4 py-3 text-sm text-white shadow-lg ${toast.type === "error" ? "bg-red-600" : "bg-green-600"}`}>{toast.message}</div>}
  </div>;

  return <div className="mt-3 flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="flex items-center gap-3 text-3xl font-bold text-navy-700 dark:text-white"><span className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600"><MdInventory2 className="h-6 w-6 text-white" /></span>Products</h1><p className="mt-2 text-sm text-gray-500">Review products submitted by providers and manage their listing status.</p></div><button onClick={loadProducts} disabled={loading} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300">{loading ? "Refreshing..." : "Refresh"}</button></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{STATUSES.map((status) => <button key={status} onClick={() => setActiveTab(status)} className={`rounded-xl border p-4 text-left transition ${activeTab === status ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20" : "border-gray-200 bg-white dark:border-gray-700 dark:bg-navy-800"}`}><p className="text-xs font-medium capitalize text-gray-500">{status === "all" ? "All products" : status}</p><p className="mt-1 text-2xl font-bold text-navy-700 dark:text-white">{counts[status] || 0}</p></button>)}</div>
    <Card extra="w-full p-0"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5 dark:border-gray-700"><div className="flex flex-wrap gap-2">{STATUSES.map((status) => <button key={status} onClick={() => setActiveTab(status)} className={`rounded-lg px-3 py-2 text-sm font-medium capitalize ${activeTab === status ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 dark:bg-navy-700 dark:text-gray-300"}`}>{status} <span className="opacity-75">({counts[status] || 0})</span></button>)}</div><label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 dark:border-gray-700"><MdSearch className="text-gray-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" className="w-44 bg-transparent py-2 text-sm outline-none dark:text-white" /></label></div>
      {loading ? <div className="py-16 text-center text-sm text-gray-500">Loading products...</div> : error ? <div className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div> : visibleProducts.length === 0 ? <div className="py-16 text-center"><MdInventory2 className="mx-auto mb-3 h-9 w-9 text-gray-300" /><p className="font-medium text-navy-700 dark:text-white">No products found</p><p className="mt-1 text-sm text-gray-500">Try another status or search term.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px]"><thead><tr className="bg-gray-50 text-left dark:bg-navy-800">{["Product", "Owner", "Price", "Status", "Submitted", ""].map((label) => <th key={label} className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</th>)}</tr></thead><tbody>{visibleProducts.map((item) => <tr key={item._id} className="border-t border-gray-100 dark:border-gray-700"><td className="px-5 py-4"><div className="flex items-center gap-3">{item.productImage ? <img src={item.productImage} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 dark:bg-navy-700"><MdImage className="text-gray-400" /></span>}<div className="max-w-xs"><p className="truncate font-semibold text-navy-700 dark:text-white">{item.name || "Unnamed product"}</p><p className="truncate text-xs text-gray-500">{item.description || "No description"}</p></div></div></td><td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300"><span className="capitalize">{item.ownerType || "—"}</span><p className="max-w-32 truncate text-xs text-gray-400">{ownerLabel(item.owner)}</p></td><td className="px-5 py-4 text-sm font-semibold text-navy-700 dark:text-white">{money(item)}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(item.status)}`}>{item.status || "unknown"}</span></td><td className="px-5 py-4 text-sm text-gray-500">{dateLabel(item.createdAt)}</td><td className="px-5 py-4"><button onClick={() => navigate(`/admin/products/${item._id}`)} className="rounded-lg border border-brand-500 px-3 py-2 text-sm font-medium text-brand-500 hover:bg-brand-50">Review</button></td></tr>)}</tbody></table></div>}
    </Card>
    {toast && <div className={`fixed bottom-5 right-5 z-[60] rounded-lg px-4 py-3 text-sm text-white shadow-lg ${toast.type === "error" ? "bg-red-600" : "bg-green-600"}`}>{toast.message}</div>}
  </div>;
};

export default Products;
