import fs from "fs";
import path from "path";

export interface AuthProfile {
  provider: string;
  token: string;
  isDefault: boolean;
}

export type AuthProfiles = AuthProfile[];

/**
 * Read auth profiles from a JSON file.
 * Returns an empty array if the file does not exist yet.
 */
export function readAuthProfiles(filePath: string): AuthProfiles {
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as AuthProfiles;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

/**
 * Persist auth profiles to a JSON file, creating parent directories as
 * needed.
 */
export function writeAuthProfiles(filePath: string, profiles: AuthProfiles): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(profiles, null, 2), "utf-8");
}

/**
 * Upsert a single auth profile in a file.
 * If a profile for the given provider already exists it is replaced;
 * otherwise the new profile is appended.
 * When `isDefault` is true, all other profiles are demoted.
 */
export function upsertAuthProfile(filePath: string, profile: AuthProfile): void {
  let profiles = readAuthProfiles(filePath);

  if (profile.isDefault) {
    profiles = profiles.map((p) => ({ ...p, isDefault: false }));
  }

  const idx = profiles.findIndex((p) => p.provider === profile.provider);
  if (idx >= 0) {
    profiles[idx] = profile;
  } else {
    profiles.push(profile);
  }

  writeAuthProfiles(filePath, profiles);
}
