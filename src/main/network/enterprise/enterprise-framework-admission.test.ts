import { describe, expect, it, vi } from 'vitest'
import { isTuiAgentEnabled } from '../../../shared/agent-launch/catalog/tui-agent-selection'
import {
  agentLaunchSettingsMutationUpdates,
  projectAgentLaunchSettings
} from '../../../shared/agent-launch/choices/agent-launch-settings'
import { normalizeNativeChatProviderChoices } from '../../../shared/native-chat/settings/native-chat-providers'
import {
  enterpriseAgentAvailable,
  enterpriseModelsForAgent,
  readEnterpriseLlmConfiguration,
  requireEnterpriseAgent
} from './enterprise-llm-configuration'

vi.mock('./enterprise-build-approvals', () => ({
  enterpriseBuildApprovals: { providers: ['claude'], frameworks: ['codex'] }
}))

const gateway = readEnterpriseLlmConfiguration({
  ORCA_ENTERPRISE_LLM_URL: 'https://models.example/openai/v1',
  ORCA_ENTERPRISE_LLM_API_KEY: 'test-only',
  ORCA_ENTERPRISE_LLM_MODEL: 'approved-model',
  ORCA_ENTERPRISE_CLAUDE_URL: 'https://models.example/anthropic'
})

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

  it('refuses an omitted framework even with its provider account and gateway configured', () => {
    expect(enterpriseModelsForAgent('claude', gateway)).toBeNull()
    expect(enterpriseAgentAvailable('claude')).toBe(false)
    expect(() => requireEnterpriseAgent('claude')).toThrow('not approved')
    expect(enterpriseModelsForAgent('codex', gateway)).toEqual({
      models: ['approved-model'],
      defaultModel: 'approved-model'
    })
  })
})
