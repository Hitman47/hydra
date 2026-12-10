# SoluceSwitcher local identity bridge

This is an optional, Windows-only local IPC interface between Hydra and SoluceSwitcher.

## Purpose

SoluceSwitcher can ask Hydra which game owns a foreground Windows process. Hydra resolves the process against its own game library and existing process-tree matcher, then returns a narrow identity DTO. SoluceSwitcher never reads Hydra's LevelDB database.

## Discovery

Hydra writes an endpoint file at:

`%LOCALAPPDATA%\SoluceSwitcher\HydraBridge\endpoint.json`

Example shape:

```json
{
  "protocol": "soluce-switcher-hydra",
  "version": 1,
  "pipeName": "SoluceSwitcher-Hydra-<32 hex characters>",
  "token": "<64 hex characters>",
  "serverPid": 1234,
  "startedAtUtc": "..."
}
```

The endpoint is recreated with a new pipe name and token each time Hydra starts. On clean shutdown, Hydra removes the endpoint only when it still owns the token and pipe name recorded there.

## Request

One newline-delimited UTF-8 JSON request per connection:

```json
{
  "protocol": "soluce-switcher-hydra",
  "version": 1,
  "requestId": "client-generated-id",
  "token": "<endpoint token>",
  "action": "resolve-process",
  "processId": 1234
}
```

The client must provide a positive Windows PID. Requests are capped at 8 KiB. A connection is closed after one response.

## Response

A successful response has `status: "matched"` and a compact `game` object containing:

- `title`, `provider`, `providerGameId`
- `executablePath` and `trackingExecutablePaths`
- `matchedProcessId` and Hydra's original `hydraLaunchProcessId`
- `steamAppId`, only when Hydra has a Steam identity
- optional catalogue provider and ID

Other status values are `not-found`, `invalid-request`, `unauthorized`, and `unsupported`.

## Resolution

Hydra queries its own installed-game records and its existing Windows foreground process matcher. That matcher walks process ancestry and compares executable paths and any recorded launch PID. If multiple games remain ambiguous, Hydra returns `not-found`; it does not guess.

## Security and lifecycle

- Windows Named Pipe only; no TCP listener and no external network calls.
- A 256-bit random token authenticates each request.
- Token comparison is constant-time.
- The endpoint is stored in the current user's LocalAppData directory.
- Hydra starts the server after its library state loads and stops it during graceful shutdown.
- The integration is optional. Hydra startup must continue if the pipe or endpoint cannot be created.
- SoluceSwitcher uses short connection/read timeouts and falls back to local detection whenever Hydra is absent or unresponsive.

Protocol changes that alter request or response semantics require a version increment.
