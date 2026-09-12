import useAuthStore from '../store/authStore';

async function refreshAccessToken() {
  const res = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
  if (!res.ok) {
    useAuthStore.getState().clearSession();
    return null;
  }
  const data = await res.json();
  useAuthStore.getState().setSession(data.accessToken, data.user);
  return data.accessToken;
}

export async function adminFetch(path, options = {}) {
  const isJsonBody = typeof options.body === 'string';

  const doFetch = (token) => fetch(path, {
    ...options,
    headers: {
      ...(isJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
  });

  let token = useAuthStore.getState().accessToken;
  let res = await doFetch(token);

  if (res.status === 401) {
    token = await refreshAccessToken();
    if (token) {
      res = await doFetch(token);
    }
  }

  return res;
}

export async function adminJson(path, options = {}) {
  const res = await adminFetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data.error || (data.errors && data.errors[0]?.msg) || 'Terjadi kesalahan';
    throw new Error(message);
  }
  return data;
}
