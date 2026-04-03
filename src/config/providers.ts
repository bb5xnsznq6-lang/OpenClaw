/**
 * Maps provider identifiers (as passed to --provider) to their associated
 * agent names (as used in the ~/.openclaw/agents/<name>/ directory tree).
 *
 * When a login is performed for a provider that appears in this map the auth
 * profile is written to BOTH:
 *   1. the global   ~/.openclaw/auth-profiles.json
 *   2. the per-agent ~/.openclaw/agents/<agent>/agent/auth-profiles.json
 *
 * This allows `openclaw models status --agent <name> --probe` to find the
 * credential even though the user ran `openclaw models auth login --provider
 * <provider>` without an explicit --agent flag.
 */
export const PROVIDER_TO_AGENT: Record<string, string> = {
  "openai-codex": "codex",
  "openai-gpt4": "gpt4",
};

/**
 * Return the agent name that corresponds to a provider, or undefined if the
 * provider has no associated agent.
 */
export function agentForProvider(provider: string): string | undefined {
  return PROVIDER_TO_AGENT[provider];
}
