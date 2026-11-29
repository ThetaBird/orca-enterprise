import { describe, expect, it, vi } from 'vitest'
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
