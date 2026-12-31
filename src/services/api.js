const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000/api' : '/api');

function getAuthHeaders(token) {
  const activeToken = token || localStorage.getItem('dztech_auth_token');
  return {
    'Content-Type': 'application/json',
    ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
  };
}

async function handleResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      data.message || data.error || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function request(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    return await handleResponse(res);
  } catch (err) {
    if (err instanceof TypeError) {
      const networkErr = new Error(
        `Unable to reach the backend API (${API_BASE_URL}). Please ensure the Express server is running.`
      );
      networkErr.isNetworkError = true;
      networkErr.status = 0;
      throw networkErr;
    }
    throw err;
  }
}

export const api = {
  baseUrl: API_BASE_URL,

  // --- Health ---
  async getHealth() {
    return request('/health');
  },

  // --- Products ---
  async getProducts() {
    return request('/products');
  },

  async getProductById(id) {
    return request(`/products/${id}`);
  },

  async createProduct(productData, token) {
    return request('/products', {
      method: 'POST',
      headers: getAuthHeaders(token),
      body: JSON.stringify(productData),
    });
  },

  async updateProduct(id, productData, token) {
    return request(`/products/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(token),
      body: JSON.stringify(productData),
    });
  },

  async deleteProduct(id, token) {
    return request(`/products/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(token),
    });
  },

  // --- Authentication ---
  async register({ name, email, password }) {
    return request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
  },

  async login({ email, password }) {
    return request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  },

  async getCurrentUser(token) {
    return request('/auth/me', {
      headers: getAuthHeaders(token),
    });
  },
};

export default api;
