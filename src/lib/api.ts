import type { AdminPaginationMeta } from '@/types';
import { API_BASE_URL } from '@/lib/env';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  pagination?: AdminPaginationMeta;
  message?: string;
  errors?: Record<string, string[] | undefined>;
}

function extractErrorMessage(payload: ApiResponse<unknown>, status: number): string {
  const base = payload.message ?? `Request failed with status ${status}`;
  if (!payload.errors || typeof payload.errors !== 'object') {
    return base;
  }
  const details = Object.values(payload.errors)
    .flat()
    .filter((msg): msg is string => typeof msg === 'string' && msg.trim().length > 0);
  if (details.length === 0) {
    return base;
  }
  return `${base} (${details[0]})`;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(extractErrorMessage(payload, response.status));
  }

  return payload;
}

export async function downloadAppointmentInvoice(appointmentId: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/payments/appointment/${encodeURIComponent(appointmentId)}/invoice`,
    {
      method: 'GET',
      credentials: 'include',
    },
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Your session has expired. Please sign in again to download your invoice.');
    }
    let message = `Unable to download invoice (status ${response.status}).`;
    try {
      const errJson = (await response.json()) as { message?: string };
      if (errJson.message) message = errJson.message;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  const disposition = response.headers.get('content-disposition') ?? '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match?.[1] ?? `medibridge-invoice-${appointmentId}.pdf`;

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadProfileImage(file: File): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/users/profile-image`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  });

  let payload: ApiResponse<{ imageUrl: string }> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<{ imageUrl: string }>;
  } catch {
    // Platform-level errors (for example a proxy 413) may not return JSON.
  }

  if (!response.ok || !payload?.data?.imageUrl) {
    if (response.status === 413) {
      throw new Error('Image file size must not exceed 4 MB.');
    }
    throw new Error(payload?.message ?? `Upload failed with status ${response.status}`);
  }

  return payload.data.imageUrl;
}
