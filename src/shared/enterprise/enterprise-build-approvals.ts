import type { TuiAgent } from '../agent-launch/catalog/tui-agent'

type ProviderAccount =
  | 'antigravity'
  | 'claude'
  | 'codex'
  | 'cursor'
  | 'devin'
  | 'grok'
  | 'minimax'
  | 'opencode'
  | 'zcode'

export const enterpriseBuildApprovals = {
  providers: [],
  frameworks: []
} satisfies {
  providers: readonly ProviderAccount[]
  frameworks: readonly TuiAgent[]
}
