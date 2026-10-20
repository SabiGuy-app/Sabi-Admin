import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { MdCheckCircle, MdError, MdPersonAddAlt1 } from "react-icons/md";
import { authAPI } from "services/api";

const roles = [
  { label: "Verification Admin", value: "verification_admin" },
  { label: "Finance Admin", value: "finance_admin" },
  { label: "Support Admin", value: "support_admin" },
  { label: "Operations Admin", value: "operations_admin" },
];

const getStoredRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user.adminRole ;
  } catch {
    return "";
  }
};

export default function InviteAdmin() {
  const isSuperAdmin = getStoredRole() === "super_admin";
  const [form, setForm] = useState({ email: "", adminRole: "", fullName: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!isSuperAdmin) return <Navigate to="/admin/default" replace />;

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const response = await authAPI.inviteAdmin({
        email: form.email.trim(),
        adminRole: form.adminRole,
        fullName: form.fullName.trim(),
      });
      setSuccess(response?.message || "Invitation sent successfully.");
      setForm({ email: "", adminRole: "", fullName: "" });
    } catch (requestError) {
      setError(requestError.message || "Unable to send the invitation.");
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy-700 outline-none transition focus:border-brand-500 dark:border-navy-700 dark:bg-navy-800 dark:text-white";

  return (
    <div className="mx-auto max-w-3xl py-6">
      <div className="mb-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl text-brand-500 dark:bg-navy-800">
          <MdPersonAddAlt1 />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy-700 dark:text-white">Invite an admin</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Send an invitation to join the Sabi admin team.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-6 shadow-sm dark:bg-navy-800 md:p-8">
        {success && <div role="status" className="mb-5 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-300"><MdCheckCircle className="shrink-0 text-lg" />{success}</div>}
        {error && <div role="alert" className="mb-5 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300"><MdError className="shrink-0 text-lg" />{error}</div>}

        <div className="space-y-5">
          <label className="block text-sm font-medium text-navy-700 dark:text-white">
            Full name
            <input name="fullName" value={form.fullName} onChange={handleChange} required autoComplete="name" className={`${fieldClass} mt-2`} placeholder="Jane Admin" />
          </label>
          <label className="block text-sm font-medium text-navy-700 dark:text-white">
            Email address
            <input name="email" type="email" value={form.email} onChange={handleChange} required autoComplete="email" className={`${fieldClass} mt-2`} placeholder="jane@example.com" />
          </label>
          <label className="block text-sm font-medium text-navy-700 dark:text-white">
            Admin role
            <select name="adminRole" value={form.adminRole} onChange={handleChange} required className={`${fieldClass} mt-2`}>
              <option value="" disabled>Select a role</option>
              {roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
          </label>
        </div>

        <button type="submit" disabled={loading} className="mt-7 w-full rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto">
          {loading ? "Sending invitation..." : "Send invitation"}
        </button>
      </form>
    </div>
  );
}
