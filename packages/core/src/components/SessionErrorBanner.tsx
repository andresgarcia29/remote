import React from 'react';
import { Platform } from 'react-native';
import { authAdapter } from '../api/auth';
import { useSessionStore } from '../stores/session-store';
import { ConnectionBanner } from './ConnectionBanner';

export interface SessionErrorBannerProps {
  sessionRefreshUrl?: string;
  cellRegion?: string;
  onRefresh?: () => Promise<unknown>;
}

export function SessionErrorBanner({
  sessionRefreshUrl = '',
  cellRegion = '',
  onRefresh,
}: SessionErrorBannerProps) {
  const activeCell = useSessionStore((s) => s.getActiveCell());
  const lastError = useSessionStore((s) => s.lastError);
  const setLastError = useSessionStore((s) => s.setLastError);

  const handleBannerAction = async () => {
    if (!lastError) {
      return;
    }
    if (lastError.requiresStepUp && activeCell) {
      try {
        await authAdapter.stepUp(activeCell);
        setLastError(null);
        await onRefresh?.();
      } catch {
        // Keep alert visible on failed/canceled step-up.
      }
      return;
    }
    if (lastError.requiresStepUp && Platform.OS === 'web') {
      void authAdapter.stepUp({
        id: 'web',
        apiBaseUrl: typeof window !== 'undefined' ? window.location.origin : '',
        webBaseUrl: lastError.confirmationUrl ?? sessionRefreshUrl,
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
      error={lastError}
      onAction={() => void handleBannerAction()}
      onDismiss={() => setLastError(null)}
    />
  );
}
