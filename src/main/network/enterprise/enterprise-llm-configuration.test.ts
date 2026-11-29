import { describe, expect, it } from 'vitest'
import {
  enterpriseModelsForAgent,
  readEnterpriseLlmConfiguration,
  selectEnterpriseModel
} from './enterprise-llm-configuration'

const gateway = {
  ORCA_ENTERPRISE_LLM_URL: 'https://models.example/openai/v1',
  ORCA_ENTERPRISE_LLM_API_KEY: 'test-only',
  ORCA_ENTERPRISE_LLM_MODEL: 'default-model',
  ORCA_ENTERPRISE_LLM_MODELS: 'fast,default-model,large',
  ORCA_ENTERPRISE_CLAUDE_URL: 'https://models.example/anthropic',
  ORCA_ENTERPRISE_CLAUDE_MODEL: 'messages-default',
  ORCA_ENTERPRISE_CLAUDE_MODELS: 'messages-fast'
}

describe('enterprise model admission', () => {
  it('keeps provider menus separate and admits only configured model IDs', () => {
    const config = readEnterpriseLlmConfiguration(gateway)
    expect(enterpriseModelsForAgent('codex', config)).toEqual({
      defaultModel: 'default-model',
      models: ['default-model', 'fast', 'large']
    })
    expect(enterpriseModelsForAgent('claude', config)).toEqual({
      defaultModel: 'messages-default',
      models: ['messages-default', 'messages-fast']
    })
    expect(enterpriseModelsForAgent('opencode', config)).toBeNull()
    expect(selectEnterpriseModel('fast', config.models, config.model)).toBe('fast')
    expect(() => selectEnterpriseModel('messages-fast', config.models, config.model)).toThrow(
      'not approved'
    )
    expect(
      enterpriseModelsForAgent(
        'claude',
        readEnterpriseLlmConfiguration({
          ...gateway,
          ORCA_ENTERPRISE_CLAUDE_URL: undefined
        })
      )
    ).toBeNull()
  })

  it('does not let the Claude route redirect enterprise credentials to another origin', () => {
    expect(() =>
      readEnterpriseLlmConfiguration({
        ...gateway,
        ORCA_ENTERPRISE_CLAUDE_URL: 'https://other.example/anthropic'
      })
    ).toThrow('same origin')
  })
})
