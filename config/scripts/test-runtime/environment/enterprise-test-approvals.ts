import { TUI_AGENT_CONFIG } from '../../../../src/shared/agent-launch/catalog/tui-agent-config'

export const enterpriseBuildApprovals = {
  providers: [
    'antigravity',
    'claude',
    'codex',
    'copilot',
    'cursor',
    'deepseek',
    'devin',
    'gemini',
    'grok',
    'minimax',
    'mistral-vibe',
    'muse',
    'opencode',
    'zcode'
  ],
  frameworks: Object.keys(TUI_AGENT_CONFIG)
}
