// Detect environment
const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

export const API_BASE_URL = isDev 
  ? 'http://localhost:5000/api'
  : 'https://civic-portal-api.up.railway.app/api';  // Replace with your Railway URL

export const API_ENDPOINTS = {
  login: `${API_BASE_URL}/login`,
  signup: `${API_BASE_URL}/signup`,
  reports: `${API_BASE_URL}/reports`,
  feed: `${API_BASE_URL}/feed`,
  admin: `${API_BASE_URL}/admin`
};

export const getAuthToken = () => {
  try {
    const session = JSON.parse(localStorage.getItem('civic_session') || '{}');
    return session.token;
  } catch (e) {
    return null;
  }
};

export const makeRequest = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(endpoint, {
    ...options,
    headers,
  });
  
  if (!response.ok) {
    throw new Error(`API Error: ${response.statusText}`);
  }
  
  return response.json();
};
