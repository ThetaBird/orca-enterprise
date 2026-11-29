import { TUI_AGENT_CONFIG } from '../../../../src/shared/agent-launch/catalog/tui-agent-config'

export const enterpriseBuildApprovals = {
  providers: [
    'antigravity',
    'claude',
    'codex',
    'cursor',
    'devin',
    'grok',
    'minimax',
    'opencode',
    'zcode'
  ],
  frameworks: Object.keys(TUI_AGENT_CONFIG)
}
