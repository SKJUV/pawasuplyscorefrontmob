// src/api.js
import { API_URL } from './config';

function formatApiError(error) {
  if (!error) return 'Erreur';
  if (typeof error === 'string') return error;
  if (typeof error?.message === 'string') return error.message;
  try {
    return JSON.stringify(error);
  } catch {
    return 'Erreur';
  }
}

export async function apiFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        // Désactiver le cache HTTP — évite les 304 qui retournent des données périmées
        'Cache-Control': 'no-cache, no-store',
        'Pragma': 'no-cache',
      },
      ...options,
    });
  } catch (error) {
    throw Object.assign(new Error(error?.message || 'Network request failed'), { status: 0, network: true });
  }

  let data;
  try {
    data = await res.json();
  } catch {
    throw Object.assign(new Error('Invalid server response'), { status: res.status });
  }

  if (!res.ok) {
    const message = formatApiError(data.error || data?.message || 'Erreur');
    throw Object.assign(new Error(message), { status: res.status, data });
  }
  return data;
}
