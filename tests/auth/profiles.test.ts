import fs from "fs";
import os from "os";
import path from "path";
import {
  readAuthProfiles,
  writeAuthProfiles,
  upsertAuthProfile,
  AuthProfile,
} from "../../src/auth/profiles";

describe("auth/profiles", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openclaw-test-"));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe("readAuthProfiles", () => {
    it("returns empty array when file does not exist", () => {
      const result = readAuthProfiles(path.join(tmpDir, "nonexistent.json"));
      expect(result).toEqual([]);
    });

    it("returns parsed profiles from an existing file", () => {
      const filePath = path.join(tmpDir, "auth-profiles.json");
      const profiles: AuthProfile[] = [
        { provider: "openai-codex", token: "tok-abc", isDefault: true },
      ];
      fs.writeFileSync(filePath, JSON.stringify(profiles), "utf-8");

      expect(readAuthProfiles(filePath)).toEqual(profiles);
    });

    it("throws on malformed JSON", () => {
      const filePath = path.join(tmpDir, "auth-profiles.json");
      fs.writeFileSync(filePath, "not-json", "utf-8");
      expect(() => readAuthProfiles(filePath)).toThrow();
    });
  });

  describe("writeAuthProfiles", () => {
    it("creates parent directories and writes the file", () => {
      const filePath = path.join(tmpDir, "nested", "deep", "auth-profiles.json");
      const profiles: AuthProfile[] = [
        { provider: "openai-codex", token: "tok-xyz", isDefault: false },
      ];
      writeAuthProfiles(filePath, profiles);

      expect(fs.existsSync(filePath)).toBe(true);
      expect(JSON.parse(fs.readFileSync(filePath, "utf-8"))).toEqual(profiles);
    });
  });

  describe("upsertAuthProfile", () => {
    it("appends a new profile when none exists", () => {
      const filePath = path.join(tmpDir, "auth-profiles.json");
      const profile: AuthProfile = { provider: "openai-codex", token: "tok-1", isDefault: false };
      upsertAuthProfile(filePath, profile);

      expect(readAuthProfiles(filePath)).toEqual([profile]);
    });

    it("replaces an existing profile for the same provider", () => {
      const filePath = path.join(tmpDir, "auth-profiles.json");
      const original: AuthProfile = { provider: "openai-codex", token: "tok-1", isDefault: false };
      upsertAuthProfile(filePath, original);

      const updated: AuthProfile = { provider: "openai-codex", token: "tok-2", isDefault: false };
      upsertAuthProfile(filePath, updated);

      const profiles = readAuthProfiles(filePath);
      expect(profiles).toHaveLength(1);
      expect(profiles[0].token).toBe("tok-2");
    });

    it("demotes all other profiles when isDefault is true", () => {
      const filePath = path.join(tmpDir, "auth-profiles.json");
      upsertAuthProfile(filePath, { provider: "openai-gpt4", token: "tok-a", isDefault: true });
      upsertAuthProfile(filePath, { provider: "openai-codex", token: "tok-b", isDefault: true });

      const profiles = readAuthProfiles(filePath);
      const defaults = profiles.filter((p) => p.isDefault);
      expect(defaults).toHaveLength(1);
      expect(defaults[0].provider).toBe("openai-codex");
    });
  });
});
