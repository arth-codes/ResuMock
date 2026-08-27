const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let cachedUser: any = null;
let isInitialized = false;

export function getCachedUser() {
  return cachedUser;
}

export function setCachedUser(user: any) {
  cachedUser = user;
  isInitialized = true;
}

export function clearSession() {
  cachedUser = null;
  isInitialized = true;
}

async function handleResponse(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'An error occurred') as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function signup(email: string, password: string, name?: string) {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
    credentials: 'include',
  });
  const data = await handleResponse(res);
  setCachedUser(data.user);
  return data;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    credentials: 'include',
  });
  const data = await handleResponse(res);
  setCachedUser(data.user);
  return data;
}

export async function logout() {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  const data = await handleResponse(res);
  clearSession();
  return data;
}

export async function getMe() {
  if (isInitialized) {
    return { user: cachedUser };
  }
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      method: 'GET',
      credentials: 'include',
    });
    const data = await handleResponse(res);
    setCachedUser(data.user);
    return data;
  } catch (err) {
    clearSession();
    throw err;
  }
}

// ── Resume API ────────────────────────────────────────────────────────────────

export async function uploadResume(file: File) {
  const form = new FormData();
  form.append('resume', file);
  const res = await fetch(`${API_BASE}/resume/upload`, {
    method: 'POST',
    body: form,
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function getResumes() {
  const res = await fetch(`${API_BASE}/resume`, { credentials: 'include' });
  return handleResponse(res);
}

export async function getResume(id: string) {
  const res = await fetch(`${API_BASE}/resume/${id}`, { credentials: 'include' });
  return handleResponse(res);
}

export async function updateResume(id: string, parsedData: object) {
  const res = await fetch(`${API_BASE}/resume/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parsedData }),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function deleteResume(id: string) {
  const res = await fetch(`${API_BASE}/resume/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  return handleResponse(res);
}

// ── Interview / Test Session API ─────────────────────────────────────────────

export async function startInterview(resumeId: string, role: string, targetCompany: string) {
  const res = await fetch(`${API_BASE}/interview/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeId, role, targetCompany }),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function getSession(sessionId: string) {
  const res = await fetch(`${API_BASE}/interview/${sessionId}`, { credentials: 'include' });
  return handleResponse(res);
}

export async function saveAnswer(sessionId: string, questionId: string, data: { submittedText?: string; pasteFlag?: boolean }) {
  const res = await fetch(`${API_BASE}/interview/${sessionId}/answers/${questionId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function runCode(sessionId: string, questionId: string, sourceCode: string, languageId: number) {
  const res = await fetch(`${API_BASE}/interview/${sessionId}/questions/${questionId}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceCode, languageId }),
    credentials: 'include',
  });
  return handleResponse(res);
}

let activeSubmitPromise: Promise<any> | null = null;

export function getActiveSubmitPromise() {
  return activeSubmitPromise;
}

export function clearActiveSubmitPromise() {
  activeSubmitPromise = null;
}

export async function submitInterview(sessionId: string) {
  const promise = (async () => {
    const res = await fetch(`${API_BASE}/interview/${sessionId}/submit`, {
      method: 'POST',
      credentials: 'include',
    });
    return handleResponse(res);
  })();
  activeSubmitPromise = promise;
  return promise;
}

export async function getReport(sessionId: string) {
  const res = await fetch(`${API_BASE}/interview/${sessionId}/report`, { credentials: 'include' });
  return handleResponse(res);
}

// ── History API ──────────────────────────────────────────────────────────────

export async function getHistory() {
  const res = await fetch(`${API_BASE}/history`, { credentials: 'include' });
  return handleResponse(res);
}

export async function getHistorySession(id: string) {
  const res = await fetch(`${API_BASE}/history/${id}`, { credentials: 'include' });
  return handleResponse(res);
}

// ── Bookmarks API ────────────────────────────────────────────────────────────

export async function addBookmark(questionId: string, note?: string) {
  const res = await fetch(`${API_BASE}/bookmarks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, note }),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function getBookmarks() {
  const res = await fetch(`${API_BASE}/bookmarks`, { credentials: 'include' });
  return handleResponse(res);
}

export async function deleteBookmark(id: string) {
  const res = await fetch(`${API_BASE}/bookmarks/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  return handleResponse(res);
}

// ── Settings / Account API ───────────────────────────────────────────────────

export async function updateAccount(data: { name?: string; email?: string; role?: string; bio?: string }) {
  const res = await fetch(`${API_BASE}/auth/account`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    credentials: 'include',
  });
  const resData = await handleResponse(res);
  // Update the cached user object
  if (resData.user) {
    setCachedUser(resData.user);
  }
  return resData;
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const res = await fetch(`${API_BASE}/auth/password`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function forgotPassword(email: string) {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function resetPassword(token: string, newPassword: string) {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password: newPassword }),
    credentials: 'include',
  });
  return handleResponse(res);
}

export async function deleteAccount() {
  const res = await fetch(`${API_BASE}/auth/account`, {
    method: 'DELETE',
    credentials: 'include',
  });
  const resData = await handleResponse(res);
  clearSession();
  return resData;
}

// ── Chatbot Feedback API ─────────────────────────────────────────────────────

export async function sendChatMessage(sessionId: string, questionId: string, message: string) {
  const res = await fetch(`${API_BASE}/interview/${sessionId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, message }),
    credentials: 'include',
  });
  return handleResponse(res);
}





