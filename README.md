# Diverge Remote

Open-core universal control plane app (**iOS, Android & Embedded Web**) built with Expo SDK 57, React Native 0.86, ConnectRPC v2, and **compile-time plugins** (Apache-2.0).

## Architecture

```text
divergedev/remote
├── packages/
│   ├── core/                # @divergedev/remote-core — plugin SDK, auth/PKCE, pairing,
│   │                        #   SessionStore, transport factory, theme, QR, PrivacyVeil
│   ├── plugin-converge/     # @divergedev/remote-plugin-converge — Converge Missions,
│   │                        #   Runs, Approvals, Stage 2 zero-PII push, Studio screens
│   └── plugin-diverge/      # @divergedev/remote-plugin-diverge — Diverge Environments,
│                            #   PreviewGroups, AgentTasks, FinOps, cross-plane slots
└── apps/
    └── remote/              # @divergedev/remote — thin Expo host shell composing plugins
```

- **Compile-time plugins only (zero OTA):** `expo-updates` and runtime-downloaded JS bundles are prohibited. Enterprise or private wrapper apps compose `@divergedev/remote-core`, OSS plugins, and private plugins statically at build time into a signed binary with a deterministic SBOM.
- **Zero browser storage & memory-only cache:** TanStack Query is strictly memory-only; `post-export-web.mjs` verifies zero `localStorage` references, 0-byte `rnw-empty.css` CSSOM sink, single JS bundle, and strict CSP (`script-src 'self'`, `style-src 'self'`, `require-trusted-types-for 'script'`).
- **Pattern A embedded web artifact:** Tagged releases (`v*.*.*`) publish `dist/remote-web-<tag>.tar.gz` + `dist/sha256sums.txt` so downstream servers (such as Converge) can pin and embed the exact verified `/ui/` bundle.

## Protobuf Generation

Schemas remain owned by their respective control-plane repos (no separate `protos` repo):

```bash
# Uses ../converge/proto and ../diverge/api/proto when present locally;
# otherwise pinned tags v0.29.1 (converge) and v0.42.0 (diverge)
npm run gen:protos

# Force remote pinned git tags (used in CI)
npm run gen:protos:remote

# Override tags or sources explicitly
CONVERGE_PROTO_TAG=v0.29.1 DIVERGE_PROTO_TAG=v0.42.0 npm run gen:protos:remote
```

## Quick Commands

```bash
npm install --legacy-peer-deps
npm run typecheck
npm test
npm run test:properties
npm run build:web
npm run package:web
npm run web:e2e
```

## Configuration (`apps/remote/app.config.ts`)

Supports `REMOTE_*` environment variables (with `CONVERGE_*` fallback for smooth migration):

| Env Variable | Default | Purpose |
| :--- | :--- | :--- |
| `REMOTE_APP_NAME` | `Diverge Remote` | Display name |
| `REMOTE_APP_SLUG` | `remote` | Expo slug |
| `REMOTE_APP_SCHEME` | `diverge-remote` | Custom URI scheme |
| `REMOTE_IOS_BUNDLE_ID` | `io.divergedev.remote` | iOS bundle identifier |
| `REMOTE_ANDROID_PACKAGE` | `io.divergedev.remote` | Android application ID |
| `REMOTE_ASSOCIATED_DOMAIN` | *(unset)* | Universal Links / App Links host |
| `REMOTE_ANDROID_GOOGLE_SERVICES_FILE` | *(unset)* | Optional Firebase `google-services.json` path |
| `REMOTE_IOS_APS_ENVIRONMENT` | `development` | iOS `aps-environment` (`development` or `production`) |
| `REMOTE_ALLOW_LOCAL_DEV_AUTH` | *(unset)* | Set `1` for `__DEV__` loopback auth only |

## License

Apache-2.0 — see [LICENSE](LICENSE).
