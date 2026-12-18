'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { AdminPaginationMeta } from '@/types';

type QueryValue = string | number | undefined;

export function useAdminList<T>(
  endpoint: string,
  query: Record<string, QueryValue>,
  refreshTick = 0,
) {
  const [items, setItems] = useState<T[]>([]);
  const [pagination, setPagination] = useState<AdminPaginationMeta | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const queryKey = JSON.stringify(query);
  const requestKey = `${endpoint}?${queryKey}#${refreshTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const currentKey = `${endpoint}?${queryKey}#${refreshTick}`;

    const parsedQuery = JSON.parse(queryKey) as Record<string, QueryValue>;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(parsedQuery)) {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    }
    const queryString = params.toString();

    apiFetch<T[]>(`${endpoint}${queryString ? `?${queryString}` : ''}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!active) return;
        setItems(res.data ?? []);
        setPagination(res.pagination ?? null);
        setError(null);
        setLoadedKey(currentKey);
      })
      .catch((err: unknown) => {
        if (!active || controller.signal.aborted) return;
        setItems([]);
        setPagination(null);
        setError(err instanceof Error ? err.message : 'Unable to load records.');
        setLoadedKey(currentKey);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [endpoint, queryKey, refreshTick]);

  return { items, pagination, isLoading, error };
}
