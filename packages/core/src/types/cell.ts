export interface AuthDiscoveryDocument {
  plane?: string;
  oidcEnabled?: boolean;
  providerName?: string;
  issuer?: string;
  issuerUrl?: string;
  mobileClientId?: string;
  cliClientId?: string;
  scopes?: string[];
  cellRegion?: string;
  displayName?: string;
  webBaseUrl?: string;
  apiBaseUrl?: string;
  redirectUri?: string;
  universalLinkHost?: string;
}

export interface RemoteCellPeer {
  region: string;
  displayName: string;
  studioUrl: string;
  current: boolean;
}

export interface CellConfig {
  id: string;
  plane?: string;
  apiBaseUrl: string;
  webBaseUrl: string;
  universalLinkHost: string;
  issuer: string;
  mobileClientId: string;
  scopes: string[];
  redirectUri: string;
  cellRegion: string;
  displayName: string;
  devBypassToken?: string;
}

export interface TokenSet {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAtMs: number;
  scope?: string;
}

export interface PairingPayload {
  plane?: string;
  apiUrl: string;
  webUrl?: string;
  region?: string;
  displayName?: string;
}
