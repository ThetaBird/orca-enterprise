import { describe, expect, it, vi } from 'vitest'
import { isTuiAgentEnabled } from '#shared/agent-launch/catalog/tui-agent-selection'
import {
  agentLaunchSettingsMutationUpdates,
  projectAgentLaunchSettings
} from '#shared/agent-launch/choices/agent-launch-settings'
import { normalizeNativeChatProviderChoices } from '#shared/native-chat/settings/native-chat-providers'

vi.mock('../enterprise-build-approvals', () => ({
  enterpriseBuildApprovals: { providers: ['claude'], frameworks: ['codex'] }
}))

describe('enterprise framework approval', () => {
  it('keeps an omitted framework unavailable through agent settings', () => {
    const saved = { defaultTuiAgent: 'claude' as const, disabledTuiAgents: [] }
    expect(projectAgentLaunchSettings(saved).defaultTuiAgent).toBeNull()
    expect(isTuiAgentEnabled('claude', saved.disabledTuiAgents)).toBe(false)
    expect(() =>
      agentLaunchSettingsMutationUpdates(
        saved,
        { type: 'availability', agent: 'claude', enabled: true },
        'linux'
      )
    ).toThrow('not approved')
    expect(normalizeNativeChatProviderChoices({ claude: true, codex: false })).toEqual({
      codex: false
    })
  })
})
