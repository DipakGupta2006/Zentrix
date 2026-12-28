const CURRENCY_SYMBOLS = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

export const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

export const getCurrencySymbol = (currency = "INR") =>
  CURRENCY_SYMBOLS[currency] || `${currency} `;

export const formatMoney = (amount, currency = "INR") => {
  const num = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${getCurrencySymbol(currency)}${num.toFixed(2)}`;
  }
};

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const shortId = (id) => {
  if (!id) return "—";
  const str = String(id);
  return str.length > 10 ? `${str.slice(0, 6)}…${str.slice(-4)}` : str;
};

export const isValidObjectId = (value) =>
  typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value.trim());

export const generateIdempotencyKey = (prefix = "req") => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const getAuthConfig = (accessToken) => ({
  headers: { Authorization: `Bearer ${accessToken}` },
});
