import fs from "fs";
import os from "os";
import path from "path";
import { probeAuth } from "../../src/commands/models/status";
import { performLogin } from "../../src/commands/models/auth/login";

describe("models status --probe", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openclaw-status-test-"));
    process.env.OPENCLAW_HOME = tmpDir;
  });

  afterEach(() => {
    delete process.env.OPENCLAW_HOME;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("reports unauthenticated when no credentials have been stored", () => {
    const result = probeAuth({ agent: "codex", probe: true });
    expect(result.authenticated).toBe(false);
    expect(result.source).toBe("agent");
  });

  it("reports authenticated after login (--agent codex --probe)", () => {
    // Simulate: openclaw models auth login --provider openai-codex --set-default
    performLogin({ provider: "openai-codex", token: "tok-status", setDefault: true });

    // Simulate: openclaw models status --agent codex --probe
    const result = probeAuth({ agent: "codex", probe: true });

    expect(result.authenticated).toBe(true);
    expect(result.profile?.provider).toBe("openai-codex");
    expect(result.profile?.isDefault).toBe(true);
    expect(result.source).toBe("agent");
  });

  it("global probe finds global credentials", () => {
    performLogin({ provider: "openai-codex", token: "tok-global", setDefault: true });

    const result = probeAuth({ probe: true });
    expect(result.authenticated).toBe(true);
    expect(result.source).toBe("global");
  });

  it("per-agent probe is isolated from global credentials of different providers", () => {
    // Login with an unknown provider (no agent mapping) — only writes globally.
    performLogin({ provider: "some-other-provider", token: "tok-other", setDefault: true });

    // Codex per-agent probe should still be unauthenticated.
    const result = probeAuth({ agent: "codex", probe: true });
    expect(result.authenticated).toBe(false);
  });
});
