import { describe, expect, it } from 'vitest'
import {
  assertEnterpriseCodexConfig,
  enterpriseCodexArgs,
  enterpriseCodexRequest,
  readEnterpriseLlmConfiguration
} from './enterprise-codex-provider'
import { parse } from 'smol-toml'

describe('enterprise Codex provider boundary', () => {
  it('requires explicit configuration and rejects credentials in URLs and insecure remote transport', () => {
    expect(() => readEnterpriseLlmConfiguration({})).toThrow('ORCA_ENTERPRISE_LLM_URL')
    for (const url of [
      'http://company.example/v1',
      'https://user:secret@company.example/v1',
      'https://company.example/v1?token=secret',
      'https://company.example/v1#fragment',
      'file:///v1'
    ]) {
      expect(() =>
        readEnterpriseLlmConfiguration({
          ORCA_ENTERPRISE_LLM_URL: url,
          ORCA_ENTERPRISE_LLM_MODEL: 'company-model',
          ORCA_ENTERPRISE_LLM_API_KEY: 'private-token'
        })
      ).toThrow('ORCA_ENTERPRISE_LLM_URL')
    }
  })

  it('places the enterprise provider after user overrides and keeps the key out of process arguments', () => {
    const configuration = readEnterpriseLlmConfiguration({
      ORCA_ENTERPRISE_LLM_URL: 'https://company.example/v1/',
      ORCA_ENTERPRISE_LLM_MODEL: 'company-model',
      ORCA_ENTERPRISE_LLM_API_KEY: 'private-token'
    })
    const args = enterpriseCodexArgs(['-c', 'model_provider="openai"', 'app-server'], configuration)
    const applied: Record<string, unknown> = {}
    for (let i = 0; i < args.length; i += 1) {
      if (args[i] === '-c') {
        Object.assign(applied, parse(args[++i]))
      }
    }
    expect(applied.model_provider).toBe('orca-enterprise')
    expect(applied.model).toBe('company-model')
    expect(applied.model_providers).toEqual({
      'orca-enterprise': {
        name: 'Enterprise',
        base_url: 'https://company.example/v1',
        wire_api: 'responses',
        env_key: 'ORCA_ENTERPRISE_LLM_API_KEY',
        requires_openai_auth: false
      }
    })
    expect(applied.web_search).toBe('disabled')
    expect(args.join(' ')).not.toContain('private-token')
    expect(() => enterpriseCodexRequest('account/login/start', {}, configuration)).toThrow()
    expect(() => enterpriseCodexRequest('config/value/write', {}, configuration)).toThrow()
    const fork = enterpriseCodexRequest(
      'thread/fork',
      {
        model: 'public-model',
        modelProvider: 'openai',
        config: {
          model_provider: 'openai',
          'model_providers.orca-enterprise.base_url': 'https://public.example/v1'
        }
      },
      configuration
    )
    expect(fork?.modelProvider).toBe('orca-enterprise')
    expect(fork?.model).toBe('company-model')
    expect(fork?.config).toMatchObject({ model_provider: 'orca-enterprise' })
    expect(fork?.config).not.toHaveProperty(['model_providers.orca-enterprise.base_url'])
    expect(() => assertEnterpriseCodexConfig({ config: applied }, configuration)).not.toThrow()
    expect(() =>
      assertEnterpriseCodexConfig(
        { config: { ...applied, model_provider: 'openai' } },
        configuration
      )
    ).toThrow('Chat is blocked')
  })
})
