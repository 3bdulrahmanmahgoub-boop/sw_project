const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'grandstay_pms_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const str = search.toString();
  return str ? `?${str}` : '';
}

async function request(path, { method = 'GET', body, headers = {}, skipAuthRedirect = false } = {}) {
  const token = getStoredToken();
  const finalHeaders = { ...headers };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && !skipAuthRedirect) {
    setStoredToken(null);
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : null;

  if (!response.ok) {
    const message = payload?.error || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return payload;
}

export const api = {
  auth: {
    login: (credentials) =>
      request('/auth/login', { method: 'POST', body: credentials, skipAuthRedirect: true }),
    me: () => request('/auth/me', { skipAuthRedirect: true }),
  },

  dashboard: {
    getSummary: () => request('/dashboard/summary'),
  },

  rooms: {
    list: (params) => request(`/rooms${buildQuery(params)}`),
    get: (id) => request(`/rooms/${id}`),
    create: (data) => request('/rooms', { method: 'POST', body: data }),
    update: (id, data) => request(`/rooms/${id}`, { method: 'PUT', body: data }),
    updateStatus: (id, status) =>
      request(`/rooms/${id}/status`, { method: 'PATCH', body: { status } }),
    remove: (id) => request(`/rooms/${id}`, { method: 'DELETE' }),
  },

  bookings: {
    list: (params) => request(`/bookings${buildQuery(params)}`),
    get: (id) => request(`/bookings/${id}`),
    invoice: (id) => request(`/bookings/${id}/invoice`),
    create: (data) => request('/bookings', { method: 'POST', body: data }),
    update: (id, data) => request(`/bookings/${id}`, { method: 'PUT', body: data }),
    checkIn: (id) => request(`/bookings/${id}/check-in`, { method: 'POST' }),
    checkOut: (id) => request(`/bookings/${id}/check-out`, { method: 'POST' }),
    cancel: (id) => request(`/bookings/${id}/cancel`, { method: 'POST' }),
  },

  schedule: {
    getMonthly: (month) => request(`/schedule${buildQuery({ month })}`),
  },

  appointments: {
    list: (params) => request(`/appointments${buildQuery(params)}`),
    create: (data) => request('/appointments', { method: 'POST', body: data }),
    update: (id, data) => request(`/appointments/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/appointments/${id}`, { method: 'DELETE' }),
  },

  reports: {
    getSales: (params) => request(`/reports/sales${buildQuery(params)}`),
    downloadCsv: async (params) => {
      const token = getStoredToken();
      const response = await fetch(`${API_BASE}/reports/export${buildQuery(params)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to export CSV report.');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hotel-sales-${params.startDate || 'report'}-to-${params.endDate || 'export'}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    },
  },

  guests: {
    list: (params) => request(`/guests${buildQuery(params)}`),
    get: (id) => request(`/guests/${id}`),
    create: (data) => request('/guests', { method: 'POST', body: data }),
    update: (id, data) => request(`/guests/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/guests/${id}`, { method: 'DELETE' }),
  },

  settings: {
    get: () => request('/settings'),
    update: (data) => request('/settings', { method: 'PUT', body: data }),
  },

  users: {
    list: () => request('/users'),
    create: (data) => request('/users', { method: 'POST', body: data }),
    update: (id, data) => request(`/users/${id}`, { method: 'PUT', body: data }),
    remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  },

  activityLogs: {
    list: (params) => request(`/activity-logs${buildQuery(params)}`),
  },

  system: {
    notifications: () => request('/notifications'),
    search: (q) => request(`/search${buildQuery({ q })}`),
  },
};
