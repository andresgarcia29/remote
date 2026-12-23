import React, { createContext, useContext, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { createPluginRegistry, type PluginRegistry } from './registry';
import type { PluginSlotId, RemotePlugin } from './types';

interface RemoteAppContextValue {
  appName: string;
  registry: PluginRegistry;
}

const RemoteAppContext = createContext<RemoteAppContextValue | null>(null);

export interface RemoteAppProviderProps {
  appName: string;
  plugins: RemotePlugin[];
  children: ReactNode;
}

export function RemoteAppProvider({ appName, plugins, children }: RemoteAppProviderProps) {
  const registry = useMemo(() => createPluginRegistry(plugins), [plugins]);
  const value = useMemo(() => ({ appName, registry }), [appName, registry]);
  return <RemoteAppContext.Provider value={value}>{children}</RemoteAppContext.Provider>;
}

export function useRemoteApp(): RemoteAppContextValue {
  const ctx = useContext(RemoteAppContext);
  if (!ctx) {
    throw new Error('useRemoteApp must be used inside <RemoteAppProvider>.');
  }
  return ctx;
}

export function usePluginRegistry(): PluginRegistry {
  const ctx = useContext(RemoteAppContext);
  if (!ctx) {
    return createPluginRegistry([]);
  }
  return ctx.registry;
}

export function PluginSlots({
  slot,
  context = {},
}: {
  slot: PluginSlotId;
  context?: Record<string, unknown>;
}) {
  const registry = usePluginRegistry();
  const entries = registry.getSlots(slot);
  if (entries.length === 0) {
    return null;
  }
  return (
    <>
      {entries.map((entry) => {
        const Comp = entry.component;
        return <Comp key={entry.id} context={context} />;
      })}
    </>
  );
}

export function PluginRouteHost({ pluginId, path }: { pluginId: string; path: string }) {
  const theme = useTheme();
  const registry = usePluginRegistry();
  const match = registry.matchRoute(pluginId, path);

  if (!match) {
    return (
      <View style={[styles.fallback, { backgroundColor: theme.bg }]}>
        <Text style={[styles.fallbackTitle, { color: theme.text }]}>Route not found</Text>
        <Text style={[styles.fallbackText, { color: theme.textMuted }]}>
          No plugin route matches /p/{pluginId}/{path}.
        </Text>
      </View>
    );
  }

  const Screen = match.route.component;
  return <Screen pluginId={pluginId} path={match.path} params={match.params} />;
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  fallbackTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  fallbackText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
