import type { TuiAgent } from './agent-launch/catalog/tui-agent'

type ProviderAccount =
  | 'antigravity'
  | 'claude'
  | 'codex'
  | 'copilot'
  | 'cursor'
  | 'deepseek'
  | 'devin'
  | 'gemini'
  | 'grok'
  | 'minimax'
  | 'mistral-vibe'
  | 'muse'
  | 'opencode'
  | 'zcode'

export const enterpriseBuildApprovals = {
  providers: [],
  frameworks: ['codex', 'claude', 'pi']
} satisfies {
  providers: readonly ProviderAccount[]
  frameworks: readonly TuiAgent[]
}
