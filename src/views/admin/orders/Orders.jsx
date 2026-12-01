import React, { useEffect, useMemo, useState } from "react";
import Card from "components/card";
import { MdInventory2, MdRefresh, MdSearch } from "react-icons/md";
import { productOrdersAPI } from "services/api";

const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "ready_for_pickup",
  "delivered",
  "disputed",
  "completed",
];

const STATUS_STYLES = {
  pending_payment: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  paid: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  processing: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  shipped: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300",
  ready_for_pickup: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  disputed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  completed: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
};

const titleCase = (value) =>
  value
    ? value
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "—";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

const formatMoney = (amount, currency = "NGN") => {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
};

const personName = (person) =>
  person?.fullName || person?.BusinessName || person?.email || "—";

const unwrapOrders = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response)) return response;
  return [];
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [fulfillmentType, setFulfillmentType] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadOrders = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await productOrdersAPI.getProductOrders(
          { fulfillmentType, status },
          { signal: controller.signal }
        );
        setOrders(unwrapOrders(response));
      } catch (err) {
        if (err.name !== "AbortError") {
          setOrders([]);
          setError(err.message || "Unable to load product orders.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadOrders();
    return () => controller.abort();
  }, [fulfillmentType, status, refreshKey]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [
        order.orderNumber,
        personName(order.buyer),
        order.buyer?.email,
        personName(order.seller),
        order.seller?.email,
        ...((order.items || []).map((item) => item.name)),
      ].some((value) => String(value || "").toLowerCase().includes(query))
    );
  }, [orders, search]);

  return (
    <div className="mt-3 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold text-navy-700 dark:text-white">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600">
              <MdInventory2 className="h-6 w-6 text-white" />
            </span>
            Product Orders
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            View and filter customer orders for marketplace products.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
        >
          <MdRefresh className="h-4 w-4" />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <Card extra="w-full p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 p-5 dark:border-gray-700">
          <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 dark:border-gray-700">
            <MdSearch className="text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search orders, buyers, sellers..."
              className="w-60 bg-transparent py-2 text-sm outline-none dark:text-white"
            />
          </label>
          <select
            value={fulfillmentType}
            onChange={(event) => setFulfillmentType(event.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-navy-800 dark:text-gray-200"
            aria-label="Filter by fulfillment type"
          >
            <option value="">All fulfillment types</option>
            <option value="delivery">Delivery</option>
            <option value="pickup">Pickup</option>
          </select>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-navy-800 dark:text-gray-200"
            aria-label="Filter by order status"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((orderStatus) => (
              <option key={orderStatus} value={orderStatus}>
                {titleCase(orderStatus)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-gray-500">
            Loading product orders...
          </div>
        ) : error ? (
          <div className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            Error loading product orders: {error}
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="py-16 text-center">
            <MdInventory2 className="mx-auto mb-3 h-9 w-9 text-gray-300" />
            <p className="font-medium text-navy-700 dark:text-white">
              No product orders found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your filters or search term.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px]">
              <thead>
                <tr className="bg-gray-50 text-left dark:bg-navy-800">
                  {[
                    "Order",
                    "Items",
                    "Buyer",
                    "Seller",
                    "Fulfillment",
                    "Total",
                    "Status",
                    "Created",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => (
                  <tr
                    key={order._id || order.orderNumber}
                    className="border-t border-gray-100 dark:border-gray-700"
                  >
                    <td className="px-4 py-4">
                      <p className="whitespace-nowrap text-sm font-semibold text-navy-700 dark:text-white">
                        {order.orderNumber || "—"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {order.paymentMethod || "Payment method unavailable"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="max-w-56 space-y-1">
                        {(order.items || []).map((item, index) => (
                          <p
                            key={`${item.product || item.name}-${index}`}
                            className="text-sm text-gray-700 dark:text-gray-300"
                          >
                            {item.name || "Product"}{" "}
                            <span className="text-xs text-gray-500">
                              × {item.quantity || 0}
                            </span>
                          </p>
                        ))}
                        {(!order.items || order.items.length === 0) && (
                          <span className="text-sm text-gray-500">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-navy-700 dark:text-white">
                        {personName(order.buyer)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.buyer?.email || order.buyer?.phoneNumber || ""}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-navy-700 dark:text-white">
                        {personName(order.seller)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.seller?.BusinessName
                          ? `${order.seller.BusinessName} · `
                          : ""}
                        {order.seller?.email || order.seller?.phoneNumber || ""}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-300">
                      <p>{titleCase(order.fulfillmentType)}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {order.fulfillmentType === "pickup"
                          ? order.pickupNote || "Pickup"
                          : order.deliveryAddress?.address ||
                            order.deliveryAddress?.city ||
                            ""}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-navy-700 dark:text-white">
                      {formatMoney(order.totalAmount, order.currency)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                          STATUS_STYLES[order.status] ||
                          "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {titleCase(order.status)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-500">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && visibleOrders.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500 dark:border-gray-700">
            Showing {visibleOrders.length} of {orders.length} orders
          </div>
        )}
      </Card>
    </div>
  );
};

export default Orders;
