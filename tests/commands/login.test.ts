import fs from "fs";
import os from "os";
import path from "path";
import { performLogin } from "../../src/commands/models/auth/login";
import { readAuthProfiles } from "../../src/auth/profiles";
import { globalAuthProfilesPath, agentAuthProfilesPath } from "../../src/config/paths";

/**
 * These tests exercise the fix for the root cause:
 *
 *   `openclaw models auth login --provider openai-codex --set-default`
 *   was only writing to ~/.openclaw/auth-profiles.json (global), but
 *   `openclaw models status --agent codex --probe` reads from
 *   ~/.openclaw/agents/codex/agent/auth-profiles.json (per-agent).
 *
 *   The fix: performLogin() now also writes to the per-agent path when the
 *   provider maps to a known agent via PROVIDER_TO_AGENT.
 */
describe("models auth login – path-writing behaviour (root-cause fix)", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openclaw-login-test-"));
    // Override OPENCLAW_HOME so tests are isolated from real user data.
    process.env.OPENCLAW_HOME = tmpDir;
  });

  afterEach(() => {
    delete process.env.OPENCLAW_HOME;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("writes to global auth-profiles path", () => {
    performLogin({ provider: "openai-codex", token: "tok-global", setDefault: true });

    const globalPath = globalAuthProfilesPath();
    expect(fs.existsSync(globalPath)).toBe(true);

    const profiles = readAuthProfiles(globalPath);
    expect(profiles).toHaveLength(1);
    expect(profiles[0].provider).toBe("openai-codex");
    expect(profiles[0].token).toBe("tok-global");
    expect(profiles[0].isDefault).toBe(true);
  });

  it("also writes to the per-agent path when provider maps to a known agent (FIX)", () => {
    /*
     * Before the fix this assertion would fail: the per-agent file would not
     * exist, causing `models status --agent codex --probe` to report
     * "unauthenticated".
     */
    performLogin({ provider: "openai-codex", token: "tok-agent", setDefault: true });

    const agentPath = agentAuthProfilesPath("codex");
    expect(fs.existsSync(agentPath)).toBe(true);

    const profiles = readAuthProfiles(agentPath);
    expect(profiles).toHaveLength(1);
    expect(profiles[0].provider).toBe("openai-codex");
    expect(profiles[0].token).toBe("tok-agent");
  });

  it("does NOT create a per-agent file for providers with no agent mapping", () => {
    performLogin({ provider: "some-unknown-provider", token: "tok-x", setDefault: false });

    // Global file should exist.
    expect(fs.existsSync(globalAuthProfilesPath())).toBe(true);

    // But no agent dir should be created for an unknown provider.
    const agentsDir = path.join(tmpDir, "agents");
    expect(fs.existsSync(agentsDir)).toBe(false);
  });

  it("both paths contain the same profile data after login", () => {
    performLogin({ provider: "openai-codex", token: "tok-match", setDefault: false });

    const globalProfiles = readAuthProfiles(globalAuthProfilesPath());
    const agentProfiles = readAuthProfiles(agentAuthProfilesPath("codex"));

    expect(globalProfiles).toEqual(agentProfiles);
  });
});
