import type { App } from "obsidian";
import type { BaiduSyncSettings } from "./settings";

/**
 * Secret IDs are fixed per vault. Obsidian's SecretStorage is scoped to the
 * current vault, so the same IDs are safely isolated across different vaults.
 */
export const SECRET_IDS = {
  appKey: "baidu-netdisk-sync-app-key",
  appSecret: "baidu-netdisk-sync-app-secret",
  accessToken: "baidu-netdisk-sync-access-token",
  refreshToken: "baidu-netdisk-sync-refresh-token",
  e2eePassword: "baidu-netdisk-sync-e2ee-password"
} as const;

export type SecretField = keyof typeof SECRET_IDS;

export const SECRET_FIELDS = Object.keys(SECRET_IDS) as SecretField[];

/**
 * Bridges the in-memory settings object and Obsidian's SecretStorage (OS keychain).
 *
 * Business code keeps reading `settings.appKey`, `settings.accessToken`, etc.
 * Only the load/save boundary changes: secrets are stripped out of data.json
 * and persisted in the keychain instead.
 */
export class CredentialStore {
  constructor(private readonly app: App) {}

  get(field: SecretField): string {
    return this.read(field) ?? "";
  }

  private read(field: SecretField): string | null {
    return this.app.secretStorage.getSecret(SECRET_IDS[field]);
  }

  set(field: SecretField, value: string): void {
    this.app.secretStorage.setSecret(SECRET_IDS[field], value ?? "");
  }

  /**
   * Fill the in-memory settings object with values from the keychain.
   * A missing keychain entry (null) never overwrites the in-memory value:
   * it may be a legacy plaintext value awaiting migration, and a transient
   * keychain read failure must not silently wipe valid credentials.
   */
  hydrate(settings: BaiduSyncSettings): void {
    for (const field of SECRET_FIELDS) {
      const stored = this.read(field);
      if (stored !== null) {
        settings[field] = stored;
      }
    }
  }

  /**
   * Write only changed secrets into the keychain.
   * - Unchanged values are skipped so startup / unrelated settings edits never
   *   hammer the OS keychain.
   * - An empty value is only written when a non-empty entry existed before,
   *   i.e. the user explicitly cleared it; fresh installs do not create empty
   *   keychain entries.
   */
  persist(settings: BaiduSyncSettings): void {
    for (const field of SECRET_FIELDS) {
      const next = settings[field] ?? "";
      const current = this.read(field);
      if (current === next) continue;
      if (current === null && next === "") continue;
      this.set(field, next);
    }
  }

  /**
   * Old versions wrote credentials in plaintext inside data.json.
   * Move any legacy plaintext value into the keychain when the keychain slot
   * is still empty. Never overwrites an existing keychain value.
   *
   * @returns true when at least one value was migrated.
   */
  migrateLegacy(raw: Partial<BaiduSyncSettings> | null): boolean {
    if (!raw) return false;
    let migrated = false;
    for (const field of SECRET_FIELDS) {
      const legacy = raw[field];
      if (typeof legacy !== "string" || legacy.length === 0) continue;
      const current = this.read(field);
      if (current !== null && current !== "") continue;
      if (current === legacy) continue;
      this.set(field, legacy);
      migrated = true;
    }
    return migrated;
  }

  /** Return a copy of settings with every secret removed, safe for data.json. */
  stripSecrets(settings: BaiduSyncSettings): Record<string, unknown> {
    const safe: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(settings)) {
      if (!(SECRET_FIELDS as string[]).includes(key)) {
        safe[key] = value;
      }
    }
    return safe;
  }
}
