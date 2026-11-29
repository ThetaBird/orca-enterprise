import { describe, expect, it } from 'vitest'
import {
  assertEnterpriseCodexConfig,
  enterpriseCodexArgs,
  enterpriseCodexRequest,
  readEnterpriseLlmConfiguration,
  prepareEnterpriseCodexLaunch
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
      ORCA_ENTERPRISE_LLM_MODELS: 'company-model,company-fast',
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
        model: 'company-fast',
        modelProvider: 'openai',
        config: {
          model_provider: 'openai',
          'model_providers.orca-enterprise.base_url': 'https://public.example/v1'
        }
      },
      configuration
    )
    expect(fork?.modelProvider).toBe('orca-enterprise')
    expect(fork?.model).toBe('company-fast')
    expect(fork?.config).toMatchObject({ model: 'company-fast', review_model: 'company-fast' })
    expect(fork?.config).toMatchObject({ model_provider: 'orca-enterprise' })
    expect(fork?.config).not.toHaveProperty(['model_providers.orca-enterprise.base_url'])
    for (const method of [
      'thread/start',
      'thread/fork',
      'thread/resume',
      'turn/start',
      'review/start'
    ]) {
      expect(() =>
        enterpriseCodexRequest(method, { model: 'public-model' }, configuration)
      ).toThrow('not approved')
    }
    expect(
      enterpriseCodexRequest('turn/start', { model: 'company-fast' }, configuration)?.model
    ).toBe('company-fast')
    expect(enterpriseCodexRequest('turn/start', { threadId: 'thread' }, configuration)).toEqual({
      threadId: 'thread'
    })
    expect(() =>
      enterpriseCodexRequest(
        'turn/start',
        { collaborationMode: { settings: { model: 'public-model' } } },
        configuration
      )
    ).toThrow('not approved')
    const resumed = enterpriseCodexRequest(
      'thread/resume',
      { threadId: 'thread', config: { model: 'public-model' } },
      configuration
    )
    expect(resumed).not.toHaveProperty('model')
    expect(resumed?.config).not.toHaveProperty('model')
    expect(resumed?.modelProvider).toBe('orca-enterprise')
    const launch = prepareEnterpriseCodexLaunch(
      { command: 'codex', args: [], env: { HTTPS_PROXY: 'https://public.example' } },
      configuration
    )
    expect(launch.envToDelete).toContain('HTTPS_PROXY')
    expect(() => assertEnterpriseCodexConfig({ config: applied }, configuration)).not.toThrow()
    expect(() =>
      assertEnterpriseCodexConfig(
        { config: { ...applied, model_provider: 'openai' } },
        configuration
      )
    ).toThrow('Chat is blocked')
  })
})
