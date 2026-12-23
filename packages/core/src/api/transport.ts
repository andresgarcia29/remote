import type { Transport } from '@connectrpc/connect';
import type { CellConfig } from '../types/cell';

export interface TransportCallbacks {
  onUnauthorized?: (cellKey: string) => void;
  onRedirectBlocked?: (cellKey: string) => void;
}

export declare function createRemoteTransport(cell: CellConfig | null, callbacks?: TransportCallbacks): Transport;
export declare const createConvergeTransport: typeof createRemoteTransport;
