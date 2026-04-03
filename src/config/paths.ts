import os from "os";
import path from "path";

/**
 * Root directory for all OpenClaw data.
 * Can be overridden via OPENCLAW_HOME env var (useful in tests).
 */
export function openclawHome(): string {
  return process.env.OPENCLAW_HOME ?? path.join(os.homedir(), ".openclaw");
}

/**
 * Global auth-profiles path.
 * Written by:  `openclaw models auth login`
 * Read by:     provider-level credential resolution
 *
 * e.g. ~/.openclaw/auth-profiles.json
 */
export function globalAuthProfilesPath(): string {
  return path.join(openclawHome(), "auth-profiles.json");
}

/**
 * Per-agent auth-profiles path.
 * Written by:  `openclaw models auth login` when the provider is associated
 *              with a specific agent  (see PROVIDER_TO_AGENT mapping).
 * Read by:     `openclaw models status --agent <name> --probe`
 *
 * e.g. ~/.openclaw/agents/codex/agent/auth-profiles.json
 */
export function agentAuthProfilesPath(agentName: string): string {
  return path.join(openclawHome(), "agents", agentName, "agent", "auth-profiles.json");
}
