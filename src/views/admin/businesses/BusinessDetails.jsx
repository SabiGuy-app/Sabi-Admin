import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdBadge,
  MdBusiness,
  MdCalendarToday,
  MdCheckCircle,
  MdEmail,
  MdPhone,
  MdVerified,
} from "react-icons/md";
import { userAPI } from "services/api";

const formatDateTime = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatBool = (value) => (value ? "Yes" : "No");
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
  if (value === undefined || value === null || value === "") return "Not available";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};

const BusinessDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const [loading, setLoading] = useState(!location.state?.user);
  const [business, setBusiness] = useState(location.state?.user || null);

  useEffect(() => {
    const fetchBusiness = async () => {
      if (location.state?.user) {
        setBusiness(location.state.user);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await userAPI.getUserById(id);
        const data = response?.data || response;
        setBusiness(data || null);
      } catch (error) {
        setBusiness(null);
      } finally {
        setLoading(false);
      }
    };

    fetchBusiness();
  }, [id, location.state]);

  if (!business && !loading) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <Card extra="w-full p-6">
          <h3 className="mb-2 text-xl font-bold text-navy-700 dark:text-white">Business details not available</h3>
          <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
            We could not load details for business ID {id}. Please return to the business list and try again.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-brand-600"
          >
            <MdArrowBack className="h-4 w-4" />
            Back to Businesses
          </button>
        </Card>
      </div>
    );
  }

  const drivers = Array.isArray(business?.drivers) ? business.drivers : [];
  const vehicles = Array.isArray(business?.vehicles) ? business.vehicles : [];
  const services = Array.isArray(business?.service) ? business.service : [];
  const studioImages = Array.isArray(business?.studioImages) ? business.studioImages : [];
  const businessPhotos = Array.isArray(business?.businessPhotos) ? business.businessPhotos : [];
  const isServiceBusiness = services.length > 0 || studioImages.length > 0 || businessPhotos.length > 0;
  const imageUrls = [...businessPhotos, ...studioImages.flatMap((studio) => [
    ...(Array.isArray(studio?.pictures) ? studio.pictures : []),
    ...(Array.isArray(studio?.videos) ? studio.videos : []),
  ])].filter((url) => typeof url === "string" && url);

  return (
    <div className="mx-auto w-full max-w-6xl p-2">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-all hover:text-gray-900 dark:border-gray-700 dark:text-gray-300 dark:hover:text-white"
        >
          <MdArrowBack className="h-4 w-4" />
          Back
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500"></div>
            <p className="text-sm text-gray-600 dark:text-gray-400">Loading business details...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6 rounded-2xl bg-gradient-to-r from-brand-500 via-green-500 to-green-800 p-6 text-white shadow-xl">
            <div className="flex flex-col gap-5 md:flex-row md:items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-white/60 bg-white/15 text-2xl font-bold">
                {business?.fullName?.[0] || "B"}
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold">{business?.fullName || "Business Owner"}</h2>
                <p className="mt-1 text-sm text-white/80">{business?.email || "No email"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">{business?.accountType || "business"}</span>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">{business?.role || "businessOwner"}</span>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium">Active: {formatBool(business?.isActive)}</span>
                </div>
              </div>
              <div className="rounded-xl bg-white/15 px-4 py-3 text-sm font-medium">
                Joined {formatDateTime(business?.createdAt)}
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card extra="w-full p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300">
                  <MdBusiness className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy-700 dark:text-white">Business Profile</h3>
              </div>
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <div className="flex items-center gap-2"><MdBadge className="h-4 w-4 text-blue-500" /><span>Owner: {business?.fullName || "Not available"}</span></div>
                <div className="flex items-center gap-2"><MdEmail className="h-4 w-4 text-blue-500" /><span>Email: {business?.email || "Not available"}</span></div>
                <div className="flex items-center gap-2"><MdPhone className="h-4 w-4 text-blue-500" /><span>Phone: {business?.phoneNumber || "Not available"}</span></div>
                <div className="flex items-center gap-2"><MdCheckCircle className="h-4 w-4 text-blue-500" /><span>Account Type: {business?.accountType || "Not available"}</span></div>
                <div className="flex items-center gap-2"><MdBusiness className="h-4 w-4 text-blue-500" /><span>Business: {business?.BusinessName || "Not available"}</span></div>
                <div className="flex items-center gap-2"><MdBusiness className="h-4 w-4 text-blue-500" /><span>Category: {business?.businessCategory || "Not available"}</span></div>
                <div className="flex items-center gap-2"><MdBusiness className="h-4 w-4 text-blue-500" /><span>Location: {[business?.BusinessAddress, business?.cityOfOperation].filter(Boolean).join(", ") || "Not available"}</span></div>
              </div>
            </Card>

            <Card extra="w-full p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <MdVerified className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-navy-700 dark:text-white">Verification & Status</h3>
              </div>
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <div className="flex items-center gap-2"><MdVerified className="h-4 w-4 text-emerald-500" /><span>Email Verified: {formatBool(business?.emailVerified)}</span></div>
                <div className="flex items-center gap-2"><MdVerified className="h-4 w-4 text-emerald-500" /><span>Account Active: {formatBool(business?.isActive)}</span></div>
                <div className="flex items-center gap-2"><MdVerified className="h-4 w-4 text-emerald-500" /><span>KYC Completed: {formatBool(Number(business?.kycLevel || 0) >= 4)}</span></div>
                <div className="flex items-center gap-2"><MdVerified className="h-4 w-4 text-emerald-500" /><span>KYC Status: {business?.kycVerified ? "Verified" : Number(business?.kycLevel || 0) >= 4 ? "Completed" : Number(business?.kycLevel || 0) === 3 ? "Pending" : "Incomplete"}</span></div>
                <div className="flex items-center gap-2"><MdVerified className="h-4 w-4 text-emerald-500" /><span>KYC Verified: {formatBool(business?.kycVerified)}</span></div>
                <div className="flex items-center gap-2"><MdCalendarToday className="h-4 w-4 text-emerald-500" /><span>KYC Level: {business?.kycLevel ?? "Not available"}</span></div>
              </div>
            </Card>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <Card extra="w-full p-6">
              <h3 className="mb-4 text-lg font-bold text-navy-700 dark:text-white">Account Details</h3>
              <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                <div className="flex justify-between gap-4"><span className="text-gray-500">User ID</span><span className="font-medium">{business?._id || "Not available"}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Role</span><span className="font-medium">{business?.role || "Not available"}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Auth Methods</span><span className="font-medium">{business?.authMethods?.length ? business.authMethods.join(", ") : "None"}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Google User</span><span className="font-medium">{formatBool(business?.isGoogleUser)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Created At</span><span className="font-medium">{formatDateTime(business?.createdAt)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-gray-500">Updated At</span><span className="font-medium">{formatDateTime(business?.updatedAt)}</span></div>
              </div>
            </Card>

            <Card extra="w-full p-6">
              <h3 className="mb-4 text-lg font-bold text-navy-700 dark:text-white">{isServiceBusiness ? "Services & Availability" : "Vehicles & Drivers"}</h3>
              {isServiceBusiness ? (
                <div className="space-y-4">
                  <div className="grid gap-3 text-sm text-gray-700 dark:text-gray-300 sm:grid-cols-2">
                    <p><span className="text-gray-500">Service location:</span> {business?.servicePlace?.join?.(", ") || "Not available"}</p>
                    <p><span className="text-gray-500">Available days:</span> {business?.availableDays?.join?.(", ") || "Not available"}</p>
                    <p><span className="text-gray-500">Business hours:</span> {business?.businessHours?.start && business?.businessHours?.end ? `${business.businessHours.start} – ${business.businessHours.end}` : "Not available"}</p>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Services</p>
                    {services.length ? <div className="space-y-2">{services.map((service, index) => (
                      <div key={service?._id || index} className="flex flex-wrap justify-between gap-2 rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800/50">
                        <span className="font-medium text-gray-700 dark:text-gray-200">{service?.serviceName || `Service ${index + 1}`}</span>
                        <div className="text-right text-gray-500 dark:text-gray-400">
                          {servicePricingEntries(service).length ? (
                            servicePricingEntries(service).map(([model, price]) => (
                              <p key={model}>
                                {pricingLabel(model)}: {pricingValue(price)}
                              </p>
                            ))
                          ) : (
                            <span>Pricing not available</span>
                          )}
                        </div>
                      </div>
                    ))}</div> : <p className="text-sm text-gray-500 dark:text-gray-400">No services listed.</p>}
                  </div>
                </div>
              ) : (
              <div className="space-y-4">
                <div>
                  <p className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Drivers</p>
                  {drivers.length > 0 ? (
                    <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      {drivers.map((driver, index) => (
                        <li key={`${driver?._id || index}`} className="rounded-lg bg-gray-50 p-2 dark:bg-gray-800/50">{driver?.fullName || driver?.name || `Driver ${index + 1}`}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No drivers linked to this business.</p>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Vehicles</p>
                  {vehicles.length > 0 ? (
                    <div className="space-y-3">
                      {vehicles.map((vehicle, index) => (
                        <div key={vehicle?._id || `${vehicle?.plateNumber || index}`} className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
                          {vehicle?.image ? (
                            <img src={vehicle.image} alt={vehicle.name || "Vehicle"} className="h-14 w-14 rounded-xl object-cover" />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100 text-xs font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-300">CAR</div>
                          )}
                          <div className="text-sm text-gray-700 dark:text-gray-300">
                            <p className="font-medium">{vehicle?.name || "Vehicle"}</p>
                            <p className="text-gray-500 dark:text-gray-400">Plate: {vehicle?.plateNumber || "Not available"}</p>
                            <p className="text-gray-500 dark:text-gray-400">Type: {vehicle?.type || "Not available"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No vehicles linked to this business.</p>
                  )}
                </div>
              </div>
              )}
            </Card>
          </div>

          <Card extra="mt-6 w-full p-6">
            <h3 className="mb-4 text-lg font-bold text-navy-700 dark:text-white">KYC Identity Documents</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: "NIN / Identity Document", url: business?.ninImage || business?.ninSlip },
                { label: "Facial Capture", url: business?.facialCapture },
              ].map(({ label, url }) => (
                <div key={label}>
                  <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">{label}</p>
                  {url ? (
                    <a href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt={label} className="h-64 w-full rounded-xl border border-gray-200 bg-gray-50 object-contain dark:border-gray-700 dark:bg-gray-800" loading="lazy" />
                    </a>
                  ) : (
                    <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">Not uploaded</p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {isServiceBusiness && imageUrls.length > 0 && (
            <Card extra="mt-6 w-full p-6">
              <h3 className="mb-4 text-lg font-bold text-navy-700 dark:text-white">Business Photos & Work</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {imageUrls.map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer">
                  <img src={url} alt={`Business work ${index + 1}`} className="h-40 w-full rounded-xl object-cover" loading="lazy" />
                </a>)}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default BusinessDetails;
