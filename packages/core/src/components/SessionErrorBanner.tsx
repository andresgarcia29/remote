import React from 'react';
import { Platform } from 'react-native';
import { authAdapter } from '../api/auth';
import { useSessionStore } from '../stores/session-store';
import { ConnectionBanner } from './ConnectionBanner';

export interface SessionErrorBannerProps {
  plane?: string;
  sessionRefreshUrl?: string;
  cellRegion?: string;
  onRefresh?: () => Promise<unknown>;
}

export function SessionErrorBanner({
  plane,
  sessionRefreshUrl = '',
  cellRegion = '',
  onRefresh,
}: SessionErrorBannerProps) {
  const pairedCells = useSessionStore((s) => s.pairedCells);
  const activeCell = useSessionStore((s) => s.getActiveCell());
  const lastError = useSessionStore((s) => s.lastError);
  const setLastError = useSessionStore((s) => s.setLastError);

  const normalizedPlane = plane?.trim().toLowerCase();
  const errorPlane = (lastError?.plane ?? 'converge').trim().toLowerCase();
  const visibleError =
    lastError && (!normalizedPlane || errorPlane === normalizedPlane) ? lastError : null;

  const targetCell = visibleError?.cellUrl
    ? (pairedCells.find((c) => c.apiBaseUrl === visibleError.cellUrl) ?? null)
    : visibleError?.plane
      ? (pairedCells.find(
          (c) => (c.plane ?? 'converge').trim().toLowerCase() === errorPlane,
        ) ?? null)
      : activeCell;

  const handleBannerAction = async () => {
    if (!visibleError) {
      return;
    }
    if (visibleError.requiresStepUp && targetCell) {
      try {
        await authAdapter.stepUp(targetCell);
        const cur = useSessionStore.getState().lastError;
        if (
          cur === visibleError ||
          (cur?.cellUrl && cur.cellUrl === visibleError.cellUrl)
        ) {
          setLastError(null);
        }
        await onRefresh?.();
      } catch {
        // Keep alert visible on failed/canceled step-up.
      }
      return;
    }
    if (visibleError.requiresStepUp && Platform.OS === 'web') {
      void authAdapter.stepUp({
        id: 'web',
        plane: normalizedPlane ?? 'converge',
        apiBaseUrl: typeof window !== 'undefined' ? window.location.origin : '',
        webBaseUrl: visibleError.confirmationUrl ?? sessionRefreshUrl,
        universalLinkHost: '',
        issuer: '',
        mobileClientId: '',
        scopes: [],
        redirectUri: '',
        cellRegion,
        displayName: '',
      });
      return;
    }
    setLastError(null);
    await onRefresh?.();
  };

  return (
    <ConnectionBanner
      error={visibleError}
      onAction={() => void handleBannerAction()}
      onDismiss={() => setLastError(null)}
    />
  );
}
