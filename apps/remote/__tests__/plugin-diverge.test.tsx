import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  authAdapter,
  createPluginRegistry,
  PluginSlots,
  RemoteAppProvider,
  SessionErrorBanner,
  useSessionStore,
  validateAuthDiscovery,
} from '@divergedev/remote-core';
import { convergePlugin } from '@divergedev/remote-plugin-converge';
import {
  divergePlugin,
  DivergeHubScreen,
  useDivergeAgentTasks,
  useDivergeClusterInfo,
  useDivergeCostSummary,
  useDivergeEnvironments,
  useDivergePreviewGroups,
  useGuideDivergeTask,
  usePauseDivergeTask,
} from '@divergedev/remote-plugin-diverge';
import { AgentTaskPhase } from '@divergedev/remote-plugin-diverge/gen/diverge/v1alpha1/agenttask_pb';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }),
}));

jest.mock('@divergedev/remote-plugin-diverge/api/queries', () => {
  const actual = jest.requireActual('@divergedev/remote-plugin-diverge/api/queries');
  return {
    ...actual,
    useDivergeClusterInfo: jest.fn(),
    useDivergeCostSummary: jest.fn(),
    useDivergeEnvironments: jest.fn(),
    useDivergePreviewGroups: jest.fn(),
    useDivergeAgentTasks: jest.fn(),
    useExtendEnvironmentTTL: () => ({ isPending: false, mutateAsync: jest.fn() }),
    useDeleteEnvironment: () => ({ isPending: false, mutateAsync: jest.fn() }),
    usePauseDivergeTask: jest.fn(() => ({ isPending: false, mutateAsync: jest.fn() })),
    useResumeDivergeTask: () => ({ isPending: false, mutateAsync: jest.fn() }),
    useGuideDivergeTask: jest.fn(() => ({ isPending: false, mutateAsync: jest.fn() })),
  };
});

const CONVERGE_CELL = {
  id: 'https://converge-api.example.com',
  plane: 'converge',
  apiBaseUrl: 'https://converge-api.example.com',
  webBaseUrl: 'https://converge.example.com',
  universalLinkHost: 'events.example.com',
  issuer: 'https://id.example.com',
  mobileClientId: 'converge-mobile',
  scopes: ['openid'],
  redirectUri: 'https://events.example.com/auth/mobile/callback',
  cellRegion: 'us',
  displayName: 'Converge US',
};

const DIVERGE_CELL = {
  id: 'https://diverge.example.com',
  plane: 'diverge',
  apiBaseUrl: 'https://diverge.example.com',
  webBaseUrl: 'https://diverge.example.com',
  universalLinkHost: 'diverge.example.com',
  issuer: 'https://id.example.com',
  mobileClientId: 'diverge-cli',
  scopes: ['openid', 'profile', 'email'],
  redirectUri: 'https://diverge.example.com/auth/mobile/callback',
  cellRegion: 'us',
  displayName: 'Diverge US',
};

function makeQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  jest.clearAllMocks();
  const qc = makeQueryClient();
  useSessionStore.setState({
    pairedCells: [],
    activeCellUrl: null,
    principalId: null,
    sessionEpoch: 0,
    lastError: null,
  });
  qc.clear();

  (useDivergeClusterInfo as jest.Mock).mockReturnValue({
    data: {
      controllerHealthy: true,
      controllerVersion: 'v0.42.0',
      environmentCount: 2,
      previewGroupCount: 1,
    },
    isLoading: false,
  });
  (useDivergeCostSummary as jest.Mock).mockReturnValue({
    data: {
      totalHourlyCostUsd: 1.25,
      monthlyRunRateUsd: 900,
      hibernationSavingsHourlyUsd: 0.75,
      totalAccruedCostUsd: 18.5,
      agentTaskCostUsd: 2.1,
      activeEnvironments: 1,
      hibernatedEnvironments: 1,
      totalEnvironments: 2,
      byNamespace: [
        {
          namespace: 'team-alpha',
          activeEnvironments: 1,
          hibernatedEnvironments: 1,
          hourlyCostUsd: 1.25,
          budgetUtilizationPercent: 62,
          budgetWarning: false,
          warningReason: '',
        },
      ],
    },
    isLoading: false,
  });
  (useDivergeEnvironments as jest.Mock).mockReturnValue({
    data: {
      environments: [
        {
          name: 'env-mr-42',
          namespace: 'team-alpha',
          spec: { source: { branch: 'feat/demo', mr: 42 } },
          status: { phase: 'Ready', services: ['api', 'web'], url: 'https://mr-42.preview.example.com' },
        },
      ],
    },
    isLoading: false,
  });
  (useDivergePreviewGroups as jest.Mock).mockReturnValue({
    data: {
      previewGroups: [
        {
          name: 'grp-checkout',
          namespace: 'team-alpha',
          spec: { owner: 'alice' },
          status: {
            phase: 'Ready',
            serviceCount: 2,
            services: [{ name: 'api', phase: 'Ready', url: 'https://api.grp.example.com' }],
          },
        },
      ],
    },
    isLoading: false,
  });
  (useDivergeAgentTasks as jest.Mock).mockReturnValue({
    data: {
      tasks: [
        {
          name: 'task-fix-1',
          namespace: 'team-alpha',
          spec: { objective: 'Fix retry timeout' },
          status: { phase: AgentTaskPhase.ACTIVE, iteration: 3, costUsd: '0.42' },
        },
      ],
    },
    isLoading: false,
  });
});

describe('multi-plane discovery & session store', () => {
  it('parses Diverge /auth/config discovery and keeps Converge fail-closed', () => {
    const divergeCfg = validateAuthDiscovery(
      {
        oidcEnabled: true,
        issuerUrl: 'https://id.example.com',
        cliClientId: 'diverge-cli-public',
        scopes: ['openid', 'profile', 'email'],
      },
      'https://diverge.example.com',
    );
    expect(divergeCfg.plane).toBe('diverge');
    expect(divergeCfg.issuer).toBe('https://id.example.com');
    expect(divergeCfg.mobileClientId).toBe('diverge-cli-public');
    expect(divergeCfg.redirectUri).toBe('https://diverge.example.com/auth/mobile/callback');

    expect(() =>
      validateAuthDiscovery(
        {
          issuer: 'https://id.example.com',
          cliClientId: 'should-not-fallback-for-converge',
        },
        'https://converge.example.com',
      ),
    ).toThrow(/mobileClientId/);

    expect(() =>
      validateAuthDiscovery(
        {
          plane: 'converge',
          oidcEnabled: true,
          issuerUrl: 'https://id.example.com',
          cliClientId: 'should-not-fallback-for-explicit-converge',
        },
        'https://converge.example.com',
      ),
    ).toThrow(/Server URL is required/);

    expect(() =>
      validateAuthDiscovery(
        {
          plane: 'converge',
          oidcEnabled: true,
          issuer: 'https://id.example.com',
          issuerUrl: 'https://id.example.com',
          cliClientId: 'should-not-fallback-for-explicit-converge',
        },
        'https://converge.example.com',
      ),
    ).toThrow(/mobileClientId/);

    expect(() =>
      validateAuthDiscovery(
        {
          plane: 'converge',
          oidcEnabled: true,
          issuer: 'https://id.example.com',
          issuerUrl: 'https://id.example.com',
          mobileClientId: 'converge-mobile',
        },
        'https://converge.example.com',
      ),
    ).toThrow(/redirectUri/);
  });

  it('skips Converge push unregistration when unpairing a Diverge cell', async () => {
    await expect(convergePlugin.onCellUnpair?.(DIVERGE_CELL)).resolves.toBeUndefined();
  });

  it('attributes Diverge session errors to the failing Diverge cell and clears on removal', async () => {
    const qc = makeQueryClient();
    const store = useSessionStore.getState();
    store.addOrUpdateCell(CONVERGE_CELL, qc, true);
    store.addOrUpdateCell(DIVERGE_CELL, qc, false);
    const stepUpSpy = jest.spyOn(authAdapter, 'stepUp').mockResolvedValue(null);

    useSessionStore.getState().setLastError({
      kind: 'UNAUTHENTICATED',
      code: 'UNAUTHENTICATED',
      message: 'Your Diverge session has expired.',
      cellUrl: DIVERGE_CELL.apiBaseUrl,
      plane: 'diverge',
      retryable: false,
      requiresStepUp: true,
      requiresPasskey: false,
    });

    await render(
      <QueryClientProvider client={qc}>
        <RemoteAppProvider appName="Diverge Remote" plugins={[divergePlugin]}>
          <SessionErrorBanner plane="converge" />
          <SessionErrorBanner plane="diverge" />
        </RemoteAppProvider>
      </QueryClientProvider>,
    );

    expect(screen.getAllByText('Your Diverge session has expired.')).toHaveLength(1);
    await fireEvent.press(screen.getByLabelText('Re-authenticate'));
    expect(stepUpSpy).toHaveBeenCalledWith(DIVERGE_CELL);
    stepUpSpy.mockRestore();

    useSessionStore.getState().setLastError({
      kind: 'UNAUTHENTICATED',
      code: 'UNAUTHENTICATED',
      message: 'Expired again.',
      cellUrl: DIVERGE_CELL.apiBaseUrl,
      plane: 'diverge',
      retryable: false,
      requiresStepUp: true,
      requiresPasskey: false,
    });
    useSessionStore.getState().removeCell(DIVERGE_CELL.apiBaseUrl, qc);
    expect(useSessionStore.getState().lastError).toBeNull();
  });

  it('allows coexisting converge and diverge cells in the same region', () => {
    const qc = makeQueryClient();
    const store = useSessionStore.getState();
    store.addOrUpdateCell(CONVERGE_CELL, qc, true);
    store.addOrUpdateCell(DIVERGE_CELL, qc, false);

    expect(useSessionStore.getState().getActiveCellForPlane('converge')?.apiBaseUrl).toBe(
      CONVERGE_CELL.apiBaseUrl,
    );
    expect(useSessionStore.getState().getActiveCellForPlane('diverge')?.apiBaseUrl).toBe(
      DIVERGE_CELL.apiBaseUrl,
    );
  });

  it('hides Diverge tab until a Diverge endpoint is paired', () => {
    const registry = createPluginRegistry([divergePlugin]);
    expect(
      registry.getTabs({ activeCell: CONVERGE_CELL, pairedCells: [CONVERGE_CELL], isWeb: false }),
    ).toEqual([]);
    expect(
      registry
        .getTabs({
          activeCell: CONVERGE_CELL,
          pairedCells: [CONVERGE_CELL, DIVERGE_CELL],
          isWeb: false,
        })
        .map((t) => t.id),
    ).toEqual(['diverge']);
  });
});

describe('DivergeHubScreen & cross-plane run slot', () => {
  it('renders empty state and hides cross-plane slot when no Diverge endpoint is paired', async () => {
    const qc = makeQueryClient();
    await render(
      <QueryClientProvider client={qc}>
        <RemoteAppProvider appName="Diverge Remote" plugins={[divergePlugin]}>
          <DivergeHubScreen />
          <PluginSlots slot="run.detail.links" context={{ runId: 'wf-1' }} />
        </RemoteAppProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('No Diverge Endpoint Paired')).toBeTruthy();
    expect(screen.queryByText('DIVERGE SANDBOXES & PREVIEWS')).toBeNull();
  });

  it('renders Environments, PreviewGroups, AgentTasks, FinOps, and cross-plane slot when paired', async () => {
    const pauseAsync = jest.fn(async () => ({}));
    const guideAsync = jest.fn(async () => ({}));
    (usePauseDivergeTask as jest.Mock).mockReturnValue({ isPending: false, mutateAsync: pauseAsync });
    (useGuideDivergeTask as jest.Mock).mockReturnValue({ isPending: false, mutateAsync: guideAsync });

    const qc = makeQueryClient();
    useSessionStore.getState().addOrUpdateCell(DIVERGE_CELL, qc, true);

    await render(
      <QueryClientProvider client={qc}>
        <RemoteAppProvider appName="Diverge Remote" plugins={[divergePlugin]}>
          <DivergeHubScreen />
          <PluginSlots slot="run.detail.links" context={{ runId: 'wf-1' }} />
        </RemoteAppProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Diverge — Diverge US')).toBeTruthy();
    expect(screen.getByText('env-mr-42')).toBeTruthy();
    expect(screen.getByText('DIVERGE SANDBOXES & PREVIEWS')).toBeTruthy();

    await fireEvent.press(screen.getByText('PreviewGroups'));
    expect(screen.getByText('grp-checkout')).toBeTruthy();

    await fireEvent.press(screen.getByText('AgentTasks'));
    expect(screen.getByText('task-fix-1')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Pause task-fix-1'));
    expect(pauseAsync).toHaveBeenCalledWith({ namespace: 'team-alpha', name: 'task-fix-1' });

    await fireEvent.changeText(screen.getByLabelText('Guidance for task-fix-1'), 'Check edge case');
    await fireEvent.press(screen.getByLabelText('Send guidance to task-fix-1'));
    expect(guideAsync).toHaveBeenCalledWith({
      namespace: 'team-alpha',
      name: 'task-fix-1',
      message: 'Check edge case',
    });

    await fireEvent.press(screen.getByText('FinOps'));
    expect(screen.getByText('Spend & Savings')).toBeTruthy();
    expect(screen.getByText('team-alpha')).toBeTruthy();
  });

  it('shows query errors with retry instead of empty states', async () => {
    const refetchEnvs = jest.fn(async () => ({}));
    (useDivergeEnvironments as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('permission denied'),
      refetch: refetchEnvs,
    });

    const qc = makeQueryClient();
    useSessionStore.getState().addOrUpdateCell(DIVERGE_CELL, qc, true);

    await render(
      <QueryClientProvider client={qc}>
        <RemoteAppProvider appName="Diverge Remote" plugins={[divergePlugin]}>
          <DivergeHubScreen />
        </RemoteAppProvider>
      </QueryClientProvider>,
    );

    expect(screen.queryByText('No environments found.')).toBeNull();
    expect(screen.getByText(/Failed to load environments: permission denied/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Retry loading environments'));
    expect(refetchEnvs).toHaveBeenCalledTimes(1);
  });

  it('preserves newer guidance draft typed while a previous send is in flight', async () => {
    let resolveGuide!: () => void;
    const guideAsync = jest.fn(
      () =>
        new Promise<Record<string, never>>((resolve) => {
          resolveGuide = () => resolve({});
        }),
    );
    (useGuideDivergeTask as jest.Mock).mockReturnValue({ isPending: false, mutateAsync: guideAsync });

    const qc = makeQueryClient();
    useSessionStore.getState().addOrUpdateCell(DIVERGE_CELL, qc, true);

    await render(
      <QueryClientProvider client={qc}>
        <RemoteAppProvider appName="Diverge Remote" plugins={[divergePlugin]}>
          <DivergeHubScreen />
        </RemoteAppProvider>
      </QueryClientProvider>,
    );

    await fireEvent.press(screen.getByText('AgentTasks'));
    const input = screen.getByLabelText('Guidance for task-fix-1');
    await fireEvent.changeText(input, 'Draft A');
    await fireEvent.press(screen.getByLabelText('Send guidance to task-fix-1'));
    await fireEvent.changeText(input, 'Draft B');
    resolveGuide();
    await Promise.resolve();
    await Promise.resolve();

    expect(screen.getByLabelText('Guidance for task-fix-1').props.value).toBe('Draft B');
  });
});
