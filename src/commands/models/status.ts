import { Command } from "commander";
import { readAuthProfiles, AuthProfile } from "../../auth/profiles";
import { globalAuthProfilesPath, agentAuthProfilesPath } from "../../config/paths";

export interface StatusOptions {
  agent?: string;
  probe: boolean;
}

export interface ProbeResult {
  authenticated: boolean;
  profile?: AuthProfile;
  source?: "agent" | "global";
  path: string;
}

/**
 * Probe whether auth credentials exist for the given agent (or globally).
 *
 * Resolution order when an agent name is given:
 *   1. Per-agent path:  ~/.openclaw/agents/<agent>/agent/auth-profiles.json
 *   2. (no fallback to global – intentional; use global probe for that)
 */
export function probeAuth(options: StatusOptions): ProbeResult {
  if (options.agent !== undefined) {
    const agentPath = agentAuthProfilesPath(options.agent);
    const profiles = readAuthProfiles(agentPath);
    const defaultProfile = profiles.find((p) => p.isDefault) ?? profiles[0];
    return {
      authenticated: profiles.length > 0,
      profile: defaultProfile,
      source: "agent",
      path: agentPath,
    };
  }

  // Global probe (no agent specified).
  const globalPath = globalAuthProfilesPath();
  const profiles = readAuthProfiles(globalPath);
  const defaultProfile = profiles.find((p) => p.isDefault) ?? profiles[0];
  return {
    authenticated: profiles.length > 0,
    profile: defaultProfile,
    source: "global",
    path: globalPath,
  };
}

export function buildStatusCommand(): Command {
  const cmd = new Command("status")
    .description("Show authentication / connectivity status for model providers")
    .option("--agent <name>", "Check status for a specific agent")
    .option("--probe", "Probe stored credentials and report result", false)
    .action((opts: { agent?: string; probe: boolean }) => {
      if (!opts.probe) {
        console.log("Use --probe to check stored credentials.");
        return;
      }

      const result = probeAuth({ agent: opts.agent, probe: opts.probe });
      console.log(`Probing: ${result.path}`);

      if (result.authenticated) {
        const p = result.profile!;
        console.log(`✓ Authenticated – provider: "${p.provider}", default: ${p.isDefault}`);
      } else {
        console.log("✗ No credentials found.");
        if (opts.agent !== undefined) {
          console.log(
            `  Hint: run \`openclaw models auth login --provider <provider> --set-default\``
          );
          console.log(`  The provider must map to agent "${opts.agent}" in PROVIDER_TO_AGENT.`);
        }
      }
    });

  return cmd;
}
