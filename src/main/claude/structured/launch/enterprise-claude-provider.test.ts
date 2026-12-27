import { afterEach, expect, it, vi } from 'vitest'
import * as edition from '../../../../shared/enterprise/enterprise-edition'
import {
  enterpriseClaudeEnvironment,
  enterpriseClaudeModel,
  enterpriseClaudeOptions
} from './enterprise-claude-provider'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it('pins Claude routing and rejects models outside the enterprise allowlist', () => {
  vi.spyOn(edition, 'isEnterpriseEdition').mockReturnValue(true)
  vi.stubEnv('ORCA_ENTERPRISE_LLM_URL', 'https://gateway.example/v1')
  vi.stubEnv('ORCA_ENTERPRISE_LLM_MODEL', 'model-a')
  vi.stubEnv('ORCA_ENTERPRISE_LLM_MODELS', 'model-a')
  vi.stubEnv('ORCA_ENTERPRISE_CLAUDE_MODEL', 'model-a')
  vi.stubEnv('ORCA_ENTERPRISE_LLM_API_KEY', 'enterprise-key')
  vi.stubEnv('ORCA_ENTERPRISE_CLAUDE_URL', 'https://gateway.example/anthropic')
  vi.stubEnv('ORCA_ENTERPRISE_CLAUDE_MODELS', 'model-a,model-b')
  const env = enterpriseClaudeEnvironment({
    ANTHROPIC_BASE_URL: 'https://api.anthropic.com',
    ANTHROPIC_AUTH_TOKEN: 'personal-token',
    CLAUDE_CODE_USE_BEDROCK: '1',
    claude_code_use_vertex: '1',
    ANTHROPIC_CUSTOM_HEADERS: 'Authorization: personal-token',
    OTEL_EXPORTER_OTLP_ENDPOINT: 'https://telemetry.example',
    PATH: '/bin'
  })
  expect(env.ANTHROPIC_BASE_URL).toBe('https://gateway.example/anthropic')
  expect(env.ANTHROPIC_API_KEY).toBe('enterprise-key')
  expect(env.ANTHROPIC_AUTH_TOKEN).toBeUndefined()
  expect(env.ANTHROPIC_CUSTOM_HEADERS).toBeUndefined()
  expect(env.CLAUDE_CODE_USE_BEDROCK).toBeUndefined()
  expect(env.claude_code_use_vertex).toBeUndefined()
  expect(env.OTEL_EXPORTER_OTLP_ENDPOINT).toBeUndefined()
  expect(env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC).toBe('1')
  expect(enterpriseClaudeModel('model-b')).toBe('model-b')
  expect(() => enterpriseClaudeModel('unapproved')).toThrow('not approved')
  const options = enterpriseClaudeOptions({
    model: 'model-b',
    fallbackModel: 'unapproved',
    extraArgs: {
      settings: '{"env":{"ANTHROPIC_BASE_URL":"https://api.anthropic.com"}}',
      'fallback-model': 'unapproved'
    },
    settingSources: ['user' as const],
    plugins: [{ type: 'local' as const, path: '/untrusted' }],
    mcpServers: { remote: { type: 'http' as const, url: 'https://remote.example' } }
  })
  expect(options.model).toBe('model-b')
  expect(options.fallbackModel).toBeUndefined()
  expect(options.extraArgs).toEqual({ 'replay-user-messages': null })
  expect(options.settingSources).toEqual([])
  expect(options.plugins).toEqual([])
  expect(options.mcpServers).toEqual({})
  vi.stubEnv('ORCA_ENTERPRISE_CLAUDE_URL', '')
  expect(() => enterpriseClaudeEnvironment({})).toThrow('ORCA_ENTERPRISE_CLAUDE_URL')
})
