const rawBaseUrl = ((import.meta as any).env?.VITE_BACKEND_URL as string | undefined) ?? '';
export const BACKEND_BASE_URL = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

export function backendEnabled(): boolean {
  return BACKEND_BASE_URL.length > 0;
}

async function fetchBackend<T>(path: string): Promise<T> {
  if (!backendEnabled()) {
    throw new Error('Backend URL is not configured. Set VITE_BACKEND_URL in your environment.');
  }

  const response = await fetch(`${BACKEND_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Backend request failed: ${response.status} ${message}`);
  }

  return response.json();
}

export async function fetchSchoolsFromBackend() {
  return fetchBackend<any[]>('/api/schools');
}

export async function fetchSchoolByIdFromBackend(schoolId: string) {
  return fetchBackend<any>(`/api/schools/${schoolId}`);
}

export async function fetchStudentsFromBackend() {
  return fetchBackend<any[]>('/api/students');
}

export async function fetchStudentsByBlockFromBackend(block: string) {
  return fetchBackend<any[]>(`/api/students?block=${encodeURIComponent(block)}`);
}

export async function fetchStudentsBySchoolFromBackend(schoolId: string) {
  return fetchBackend<any[]>(`/api/students?school_id=${encodeURIComponent(schoolId)}`);
}

export async function fetchStudentByIdFromBackend(studentId: string) {
  return fetchBackend<any>(`/api/students/${studentId}`);
}

export async function fetchInterventionsFromBackend() {
  return fetchBackend<any[]>('/api/interventions');
}

export async function fetchInterventionsByStudentFromBackend(studentId: string) {
  return fetchBackend<any[]>(`/api/interventions/student/${studentId}`);
}

export async function fetchRiskPredictionsFromBackend() {
  return fetchBackend<any[]>('/api/risk-predictions');
}
