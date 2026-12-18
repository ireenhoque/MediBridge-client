function resolvePublicUrl(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (trimmed) {
    return trimmed.replace(/\/+$/, '');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(`${name} must be configured for production builds.`);
  }
  return 'http://localhost:5000';
}

export const API_BASE_URL = resolvePublicUrl(
  'NEXT_PUBLIC_API_URL',
  process.env.NEXT_PUBLIC_API_URL,
);

export const BETTER_AUTH_URL = resolvePublicUrl(
  'NEXT_PUBLIC_BETTER_AUTH_URL',
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
);
