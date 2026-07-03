import { getCookie, removeCookie } from './cookies.js';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000/api';

export const apiFetch = async (endpoint, options = {}) => {
  const token = getCookie('token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  const response = await fetch(`${BACKEND_URL}${endpoint}`, config);

  if (response.status === 401 || response.status === 403) {
    // Si la sesión expiró o es inválida, borrar la cookie y redirigir
    if (typeof window !== 'undefined') {
      removeCookie('token');
      removeCookie('user');
      // Evitamos bucles si ya estamos en la página de login
      if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        window.location.href = '/login?expired=true';
      }
    }
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || 'Ocurrió un error en la solicitud.';
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
};

// API Endpoints
export const authAPI = {
  login: async (email, password) => {
    return apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  register: async (name, email, password) => {
    return apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },
  me: async () => {
    return apiFetch('/auth/me');
  }
};

export const ticketsAPI = {
  getAll: async () => {
    return apiFetch('/tickets');
  },
  getById: async (id) => {
    return apiFetch(`/tickets/${id}`);
  },
  create: async (ticketData) => {
    return apiFetch('/tickets', {
      method: 'POST',
      body: JSON.stringify(ticketData),
    });
  },
  update: async (id, updateData) => {
    return apiFetch(`/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    });
  }
};

export const usersAPI = {
  getAll: async () => {
    return apiFetch('/users');
  },
  updateRole: async (userId, role) => {
    return apiFetch(`/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }
};
