import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { MdCheckCircle, MdError } from "react-icons/md";
import { authAPI } from "services/api";

export default function AcceptInvitation() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This invitation link is missing its token. Please use the link from your invitation email.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await authAPI.acceptAdminInvitation(token, password);
      setSuccess(true);
      window.setTimeout(() => navigate("/auth/sign-in", { replace: true }), 1800);
    } catch (requestError) {
      setError(requestError.message || "Unable to accept this invitation.");
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = "mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy-700 outline-none transition focus:border-brand-500 dark:border-navy-700 dark:bg-navy-800 dark:text-white";

  return (
    <div className="mb-16 mt-16 flex w-full items-center justify-center px-2 md:mx-0 md:px-0 lg:mb-10 lg:justify-start">
      <div className="mt-[8vh] w-full max-w-[420px] flex-col items-center md:pl-4 lg:pl-0">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-brand-500">Admin invitation</p>
        <h1 className="mb-2 text-4xl font-bold text-navy-700 dark:text-white">Set your password</h1>
        <p className="mb-8 text-base text-gray-600 dark:text-gray-400">Choose a password to activate your admin account.</p>

        {success && <div role="status" className="mb-6 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-700 dark:bg-green-900/30 dark:text-green-300"><MdCheckCircle className="shrink-0 text-lg" />Invitation accepted. Taking you to sign in...</div>}
        {error && <div role="alert" className="mb-6 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300"><MdError className="shrink-0 text-lg" />{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block text-sm font-medium text-navy-700 dark:text-white">
            Password
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" className={fieldClass} placeholder="At least 8 characters" />
          </label>
          <label className="block text-sm font-medium text-navy-700 dark:text-white">
            Confirm password
            <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} autoComplete="new-password" className={fieldClass} placeholder="Re-enter your password" />
          </label>
          <button type="submit" disabled={loading || success} className="w-full rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Accepting invitation..." : "Accept invitation"}
          </button>
        </form>

        <p className="mt-6 text-sm text-gray-600 dark:text-gray-400">Already activated? <Link to="/auth/sign-in" className="font-medium text-brand-500">Sign in</Link></p>
      </div>
    </div>
  );
}
