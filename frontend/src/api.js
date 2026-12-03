// All calls to the FastAPI backend live here.
const BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "tripledger_token";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(t) {
  try { localStorage.setItem(TOKEN_KEY, t); } catch { /* private mode: stay logged in for this tab only */ }
}
export function clearToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

function messageFrom(data, status) {
  const d = data && data.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d) && d.length) {
    // FastAPI validation errors: [{loc: [...], msg: "..."}]
    return d.map((e) => `${(e.loc || []).slice(1).join(" ")}: ${e.msg}`.replace(/^: /, "")).join(". ");
  }
  if (status === 429) return "The server is busy. Please try again in a minute.";
  return `Something went wrong (error ${status}).`;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError("Can't reach the server. Check that the backend is running.", 0);
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && auth) {
      clearToken();
      window.dispatchEvent(new Event("auth-expired"));
    }
    throw new ApiError(messageFrom(data, res.status), res.status);
  }
  return data;
}

export const api = {
  async signup(body) {
    const r = await request("/auth/signup", { method: "POST", body, auth: false });
    setToken(r.token);
    return r.user;
  },
  async login(body) {
    const r = await request("/auth/login", { method: "POST", body, auth: false });
    setToken(r.token);
    return r.user;
  },
  me: () => request("/auth/me"),
  parse: (text, previous) => request("/parse", { method: "POST", body: { text, previous: previous || null } }),
  createPlan: (req) => request("/plan", { method: "POST", body: req }),
  getPlan: (id) => request(`/plan/${id}`),
  listPlans: () => request("/plans"),
  approve: (id) => request(`/plan/${id}/approve`, { method: "POST" }),
  revise: (id, feedback) => request(`/plan/${id}/revise`, { method: "POST", body: { feedback } }),
};
