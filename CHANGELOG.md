# Changelog

## 1.3.1

### Merged from upstream (v1.2.1 / v1.2.2)
- Baidu client: persist the `errno 20020` (listall unsupported) capability cache and use bounded-parallel BFS directory listing; invalidate the cache when AppKey changes.
- Sync engine: bidirectional empty-folder cleanup with TOCTOU live probes, protected directories, toggle (`cleanEmptyFolders`) and fault tolerance; remote folders are pruned only after a real-time empty check.
- The upstream changes were merged into the v1.3.0 phase-helper architecture: empty-folder tracking (trashed local / written local / uploaded remote / tainted ancestors) is carried in the run state and fed through the existing phase helpers.

## 1.3.0

### Security
- Credentials (`appKey`, `appSecret`, `accessToken`, `refreshToken`, `e2eePassword`) are now stored in the OS keychain via Obsidian `SecretStorage` instead of plaintext `data.json`.
- Legacy plaintext credentials are migrated into the keychain automatically on first load and stripped from `data.json`.
- Keychain persistence is diff-only: unchanged values are never rewritten, unreadable slots (`null`) never overwrite in-memory credentials, and explicit clearing is persisted.
- Minimum Obsidian version raised to **1.11.4** (required by `app.secretStorage`).

### Changed
- Pairing code export now requires a PIN of at least 8 characters; import keeps accepting any non-empty PIN so pairing codes created by older versions still work.
- Settings tab text inputs now save with a short debounce; `saveSettings` serializes disk writes to prevent out-of-order overwrites.
- E2EE key cache is cleared after the password input settles instead of on every keystroke.
- Internal runtime logging goes through a single prefixed logger.
- `SyncEngine.executeSyncRun` split into phase helpers (baseline load, remote-base guard, case-collision filter, mass-delete guard, stale-device guard, phased execution, cleanup) with no behavior change.

### Tests
- Added compatibility tests for legacy pairing codes with short PINs and weak-PIN export rejection.
- Added CredentialStore tests for diff persistence, transient keychain read failure, explicit clears and fresh installs.
- Added Obsidian e2e domain covering keychain storage, `data.json` stripping, and legacy plaintext migration.

## 1.2.0

- Added 3-layer stale-device deletion defense: per-device cloud tombstones, plaintext `localMd5` verification against mtime drift, and stale/empty-baseline upload guard.
