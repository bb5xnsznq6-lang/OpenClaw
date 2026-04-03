import { Command } from "commander";
import { upsertAuthProfile } from "../../../auth/profiles";
import { globalAuthProfilesPath, agentAuthProfilesPath } from "../../../config/paths";
import { agentForProvider } from "../../../config/providers";

export interface LoginOptions {
  provider: string;
  token: string;
  setDefault: boolean;
}

/**
 * Perform the auth-login side-effect: write the credential to the global
 * auth-profiles file and, when the provider has an associated agent, also to
 * that agent's per-agent auth-profiles file.
 *
 * ### Root-cause of the original bug
 *
 * The previous implementation only wrote to the *global* path:
 *
 *   ~/.openclaw/auth-profiles.json
 *
 * `openclaw models status --agent codex --probe` reads the *per-agent* path:
 *
 *   ~/.openclaw/agents/codex/agent/auth-profiles.json
 *
 * Because the login never touched the per-agent file, probe always reported
 * "unauthenticated" even after a successful login.
 *
 * ### Fix
 *
 * When the provider maps to a known agent (PROVIDER_TO_AGENT), write the
 * credential to both paths so that per-agent probes find it.
 */
export function performLogin(options: LoginOptions): void {
  const profile = {
    provider: options.provider,
    token: options.token,
    isDefault: options.setDefault,
  };

  // 1. Always write to the global auth-profiles file.
  upsertAuthProfile(globalAuthProfilesPath(), profile);

  // 2. FIX: also write to the per-agent file when the provider is associated
  //    with a specific agent.  Without this step the per-agent file is never
  //    populated and `models status --agent <name> --probe` reports no auth.
  const agent = agentForProvider(options.provider);
  if (agent !== undefined) {
    upsertAuthProfile(agentAuthProfilesPath(agent), profile);
  }
}

export function buildLoginCommand(): Command {
  const cmd = new Command("login")
    .description("Authenticate with a model provider")
    .requiredOption("--provider <provider>", "Provider identifier (e.g. openai-codex)")
    .requiredOption("--token <token>", "API token / key")
    .option("--set-default", "Mark this provider as the default", false)
    .action((opts: { provider: string; token: string; setDefault: boolean }) => {
      performLogin({
        provider: opts.provider,
        token: opts.token,
        setDefault: opts.setDefault,
      });

      const agent = agentForProvider(opts.provider);
      console.log(`✓ Authenticated with provider "${opts.provider}".`);
      if (agent !== undefined) {
        console.log(`  ↳ Credential also written to per-agent store for agent "${agent}".`);
      }
      if (opts.setDefault) {
        console.log(`  ↳ "${opts.provider}" set as default provider.`);
      }
    });

  return cmd;
}
