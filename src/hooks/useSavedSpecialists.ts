'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { apiFetch } from '@/lib/api';
import type { DoctorProfile } from '@/types';

export function useSavedSpecialists() {
  const { user, isLoading: authLoading } = useAuth();
  const [savedDoctors, setSavedDoctors] = useState<DoctorProfile[]>([]);
  const [loadedForUserId, setLoadedForUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const isPatient = Boolean(user && user.role === 'patient');
  const currentUserId = isPatient && user ? user.id : null;

  useEffect(() => {
    if (authLoading || !currentUserId) {
      return;
    }

    let active = true;
    apiFetch<DoctorProfile[]>('/api/saved-specialists')
      .then((res) => {
        if (!active) return;
        setSavedDoctors(res.data ?? []);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load saved specialists.');
      })
      .finally(() => {
        if (active) setLoadedForUserId(currentUserId);
      });

    return () => {
      active = false;
    };
  }, [authLoading, currentUserId, refreshTick]);

  const activeDoctors = useMemo(
    () => (currentUserId && loadedForUserId === currentUserId ? savedDoctors : []),
    [currentUserId, loadedForUserId, savedDoctors],
  );

  const savedIds = useMemo(
    () => new Set(activeDoctors.map((doc) => doc._id)),
    [activeDoctors],
  );

  const toggleSave = useCallback(
    async (doctor: DoctorProfile) => {
      if (!isPatient || pendingId === doctor._id) return;

      const currentlySaved = savedIds.has(doctor._id);
      setPendingId(doctor._id);

      try {
        if (currentlySaved) {
          await apiFetch(`/api/saved-specialists/${doctor._id}`, {
            method: 'DELETE',
          });
          setSavedDoctors((prev) => prev.filter((d) => d._id !== doctor._id));
          toast.success(`${doctor.fullName} removed from saved specialists.`);
        } else {
          const res = await apiFetch<DoctorProfile>(
            `/api/saved-specialists/${doctor._id}`,
            { method: 'POST' },
          );
          const added = res.data ?? doctor;
          setSavedDoctors((prev) =>
            prev.some((d) => d._id === added._id) ? prev : [added, ...prev],
          );
          toast.success(`${doctor.fullName} saved to your wishlist.`);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to update wishlist.');
      } finally {
        setPendingId(null);
      }
    },
    [isPatient, pendingId, savedIds],
  );

  const reload = useCallback(() => {
    setLoadedForUserId(null);
    setError(null);
    setRefreshTick((t) => t + 1);
  }, []);

  return {
    isPatient,
    savedDoctors: activeDoctors,
    savedIds,
    isLoading: Boolean(currentUserId && loadedForUserId !== currentUserId),
    error: isPatient ? error : null,
    pendingId,
    toggleSave,
    reload,
  };
}
