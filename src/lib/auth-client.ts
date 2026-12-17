import { inferAdditionalFields } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

const BETTER_AUTH_URL =
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? 'http://localhost:5000';

export const authClient = createAuthClient({
  baseURL: BETTER_AUTH_URL,
  fetchOptions: {
    credentials: 'include',
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: 'string',
          required: false,
          input: true,
        },
        verificationStatus: {
          type: 'string',
          required: false,
          input: false,
        },
      },
    }),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
