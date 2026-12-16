import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "components/card";
import avatar from "assets/img/avatars/avatar.png";
import { MdBusiness, MdChevronLeft, MdChevronRight, MdVisibility } from "react-icons/md";
import { businessAPI } from "services/api";

const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getBusinessCategory = (business) => {
  const services = Array.isArray(business?.service)
    ? business.service
    : business?.service
      ? [business.service]
      : [];
  const serviceNames = services
    .map((service) =>
      typeof service === "string" ? service : service?.serviceName
    )
    .filter(Boolean);

  if (serviceNames.length > 0) return serviceNames.join(", ");
  if (typeof business?.businessCategory === "string") {
    return business.businessCategory;
  }
  return business?.businessCategory?.name || "Business";
};

const Businesses = () => {
  const navigate = useNavigate();
  const [businesses, setBusinesses] = useState([]);
  const [activeTab, setActiveTab] = useState("businesses");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState({ name: "", email: "" });
  const [appliedSearch, setAppliedSearch] = useState({ name: "", email: "" });
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchBusinesses = async () => {
      try {
        setLoading(true);
        const fetcher =
          activeTab === "online"
            ? businessAPI.getOnlineBusinesses
            : businessAPI.getAllBusinesses;
        const data = await fetcher(currentPage, itemsPerPage, appliedSearch);
        const payload = data?.data ?? data ?? {};
        const list = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(payload?.businesses)
            ? payload.businesses
            : Array.isArray(payload)
              ? payload
              : [];

        const mappedBusinesses = list.map((business) => {
          if (activeTab === "online") {
            return {
              id: business._id || business.id,
              raw: business,
              name: business.BusinessName || business.fullName || "Business",
              email: business.email || "No email",
              phone: business.phoneNumber || "No phone",
              category: getBusinessCategory(business),
              status: business.online ? "Online" : business.isOnline ? "Online" : "Offline",
              kycStatus: business.kycVerified ? "Verified" : "Pending",
              kycVerified: business.kycVerified ? "Verified" : "Pending",
              dateJoined: formatDate(business.lastLocationUpdate || business.createdAt),
              avatar: business.profilePicture || avatar,
              currentLocation: business.currentLocation,
              availability: business.availability,
              lastLocationUpdate: business.lastLocationUpdate,
              locationFresh: business.locationFresh,
              locationAgeMinutes: business.locationAgeMinutes,
            };
          }
          return {
            id: business._id || business.id,
            raw: business,
            name: business.fullName || business.name || "Business Owner",
            email: business.email || "No email",
            phone: business.phoneNumber || business.phone || "No phone",
            category: business.businessCategory || "businessOwner",
            status: business.isActive === false ? "Inactive" : "Active",
            kycStatus: business.kycVerified ? "Verified" : Number(business.kycLevel || 0) >= 4 ? "Completed" : Number(business.kycLevel || 0) === 3 ? "Pending" : "Incomplete",
            kycVerified: business.kycVerified ? "Verified" : "Pending",
            dateJoined: formatDate(business.createdAt),
            avatar: business.profilePicture || avatar,
          };
        });

        const meta =
          payload?.pagination ||
          data?.pagination ||
          data?.meta ||
          payload?.meta ||
          {};

        const totalItems =
          meta?.totalItems ??
          meta?.total ??
          meta?.count ??
          payload?.totalItems ??
          payload?.total ??
          payload?.count ??
          list.length;

        const totalPagesFromApi =
          data?.totalPages ?? payload?.totalPages ?? meta?.totalPages ?? null;

        const computedTotalPages =
          totalPagesFromApi ||
          meta?.totalPages ||
          (typeof totalItems === "number"
            ? Math.ceil(totalItems / itemsPerPage)
            : Math.max(1, Math.ceil(list.length / itemsPerPage)));

        setBusinesses(mappedBusinesses);
        setTotalPages(computedTotalPages || 1);
        setError(null);
      } catch (err) {
        setError(err.message || "Failed to load businesses");
        setBusinesses([]);
        setTotalPages(0);
      } finally {
        setLoading(false);
      }
    };

    fetchBusinesses();
  }, [activeTab, currentPage, appliedSearch]);

  const handleViewDetails = (business) => {
    navigate(`/admin/business-details/${business.id}`, { state: { user: business.raw } });
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const formatCoordinates = (coordinates) => {
    if (!Array.isArray(coordinates) || coordinates.length < 2) return "N/A";
    const [lng, lat] = coordinates;
    return `${lat}, ${lng}`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300";
      case "Inactive":
        return "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300";
      case "Pending":
        return "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300";
      case "Completed":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
      case "Online":
        return "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300";
      case "Offline":
        return "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-300";
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg">
          <MdBusiness className="h-6 w-6" />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-navy-700 dark:text-white">{activeTab === "online" ? "Online Businesses" : "Businesses"}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">Business owners and business accounts</p>
        </div>
      </div>

      <Card extra="w-full h-full sm:overflow-auto px-2 py-4">
        {activeTab === "businesses" && <form onSubmit={(event) => { event.preventDefault(); setCurrentPage(1); setAppliedSearch(search); }} className="mb-5 flex flex-wrap gap-3 px-2">
          <input aria-label="Search businesses by name" value={search.name} onChange={(event) => setSearch({ ...search, name: event.target.value })} placeholder="Search by name" className="min-w-[200px] rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-navy-800 dark:text-white" />
          <input aria-label="Search businesses by email" value={search.email} onChange={(event) => setSearch({ ...search, email: event.target.value })} placeholder="Search by email" className="min-w-[200px] rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-navy-800 dark:text-white" />
          <button type="submit" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white">Search</button>
        </form>}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Loading {activeTab === "online" ? "online businesses" : "businesses"}...</p>
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-lg bg-red-50 p-4 dark:bg-red-900/30">
            <p className="text-sm text-red-700 dark:text-red-400">Error loading {activeTab === "online" ? "online businesses" : "businesses"}: {error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="mb-6 flex gap-2 border-b border-gray-200 dark:border-gray-700">
              <button
                onClick={() => handleTabChange("businesses")}
                className={`px-4 pb-3 font-medium transition-all ${activeTab === "businesses" ? "border-b-2 border-brand-500 text-brand-500" : "text-gray-600 dark:text-gray-400"}`}
              >
                Businesses
              </button>
              <button
                onClick={() => handleTabChange("online")}
                className={`px-4 pb-3 font-medium transition-all ${activeTab === "online" ? "border-b-2 border-brand-500 text-brand-500" : "text-gray-600 dark:text-gray-400"}`}
              >
                Online Businesses
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr>
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Business Owner</th>
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Email</th>
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Phone</th>
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">KYC</th>
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Status</th>
                    {activeTab === "online" && (
                      <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Location</th>
                    )}
                    {activeTab === "online" && (
                      <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Availability</th>
                    )}
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">{activeTab === "online" ? "Last Location Update" : "Joined"}</th>
                    <th className="border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {businesses.length > 0 ? (
                    businesses.map((business) => (
                      <tr key={business.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <div className="flex items-center gap-3">
                            <img src={business.avatar} alt={business.name} className="h-10 w-10 rounded-full object-cover" />
                            <div>
                              <p className="text-sm font-medium text-navy-700 dark:text-white">{business.name}</p>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{business.category}</span>
                            </div>
                          </div>
                        </td>
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <p className="text-sm text-gray-600 dark:text-gray-400">{business.email}</p>
                        </td>
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <p className="text-sm text-gray-600 dark:text-gray-400">{business.phone}</p>
                        </td>
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusColor(business.kycStatus)}`}>
                            {activeTab === "online" ? business.kycStatus : `${business.kycStatus} · Level ${Number(business.raw?.kycLevel || 0)}/4`}
                          </span>
                        </td>
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getStatusColor(business.status)}`}>
                            {business.status}
                          </span>
                        </td>
                        {activeTab === "online" && (
                          <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                            <div className="max-w-xs">
                              <p className="text-sm font-medium text-navy-700 dark:text-white">
                                {business.currentLocation?.address || business.raw?.BusinessAddress || business.raw?.cityOfOperation || "N/A"}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                Coordinates: {formatCoordinates(business.currentLocation?.coordinates)}
                              </p>
                            </div>
                          </td>
                        )}
                        {activeTab === "online" && (
                          <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                            <div className="text-sm">
                              <p className="text-navy-700 dark:text-white">
                                {business.availability?.isAvailable ? "Available" : "Unavailable"}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                Updated: {formatDate(business.availability?.lastUpdated)}
                              </p>
                            </div>
                          </td>
                        )}
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <p className="text-sm text-gray-600 dark:text-gray-400">{business.dateJoined}</p>
                        </td>
                        <td className="border-b border-gray-200 px-4 py-4 dark:border-gray-700">
                          <button
                            onClick={() => handleViewDetails(business)}
                            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-3 py-2 text-sm font-medium text-white transition-all hover:bg-brand-600"
                          >
                            <MdVisibility className="h-4 w-4" />
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={activeTab === "online" ? 9 : 7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        No businesses found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {businesses.length > 0 && (
              <div className="mt-6 flex items-center justify-between gap-3 px-2">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Page {currentPage} of {Math.max(totalPages, 1)}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-all disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
                  >
                    <MdChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  <button
                    onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages || prev))}
                    disabled={currentPage >= totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-all disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
                  >
                    Next
                    <MdChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};

export default Businesses;
