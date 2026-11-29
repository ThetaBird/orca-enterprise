import type { ProviderProcessLaunch } from '../../../provider-process/provider-process-launch'
import { isEnterpriseEdition } from '../../../../shared/enterprise/enterprise-edition'
import { readRecord } from '../../app-server/codex-item-field-readers'
export const ENTERPRISE_CODEX_PROVIDER = 'orca-enterprise'

export type EnterpriseLlmConfiguration = {
  url: string
  model: string
  apiKey: string
}

export function readEnterpriseLlmConfiguration(
  env: NodeJS.ProcessEnv = process.env
): EnterpriseLlmConfiguration {
  const url = env.ORCA_ENTERPRISE_LLM_URL?.trim()
  const model = env.ORCA_ENTERPRISE_LLM_MODEL?.trim()
  const apiKey = env.ORCA_ENTERPRISE_LLM_API_KEY?.trim()
  if (!url || !model || !apiKey) {
    throw new Error(
      'Configure ORCA_ENTERPRISE_LLM_URL, ORCA_ENTERPRISE_LLM_MODEL and ORCA_ENTERPRISE_LLM_API_KEY before starting an enterprise chat.'
    )
  }
  let endpoint: URL
  try {
    endpoint = new URL(url)
  } catch {
    throw new Error('ORCA_ENTERPRISE_LLM_URL must be an absolute API base URL.')
  }
  const loopback = ['127.0.0.1', '[::1]', 'localhost'].includes(endpoint.hostname)
  if (
    (endpoint.protocol !== 'https:' && !(loopback && endpoint.protocol === 'http:')) ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new Error(
      'ORCA_ENTERPRISE_LLM_URL requires HTTPS (or HTTP on loopback) without credentials, query or fragment.'
    )
  }
  return { url: endpoint.href.replace(/\/$/, ''), model, apiKey }
}

export function configuredEnterpriseLlm(): EnterpriseLlmConfiguration | null {
  return isEnterpriseEdition() ? readEnterpriseLlmConfiguration() : null
}

export function enterpriseCodexConfig(
  configuration: EnterpriseLlmConfiguration
): Record<string, unknown> {
  return {
    model_provider: ENTERPRISE_CODEX_PROVIDER,
    model: configuration.model,
    [`model_providers.${ENTERPRISE_CODEX_PROVIDER}`]: {
      name: 'Enterprise',
      base_url: configuration.url,
      wire_api: 'responses',
      env_key: 'ORCA_ENTERPRISE_LLM_API_KEY',
      requires_openai_auth: false
    },
    web_search: 'disabled',
    'features.apps': false,
    'features.plugins': false,
    check_for_update_on_startup: false,
    'analytics.enabled': false,
    'feedback.enabled': false,
    'otel.exporter': 'none',
    'otel.trace_exporter': 'none',
    'shell_environment_policy.exclude': ['ORCA_ENTERPRISE_LLM_API_KEY']
  }
}

/** Final overrides own the endpoint even when saved settings supply provider flags. */
export function enterpriseCodexArgs(
  args: readonly string[],
  configuration: EnterpriseLlmConfiguration
): string[] {
  const overrides = Object.entries(enterpriseCodexConfig(configuration)).flatMap(([key, value]) => [
    '-c',
    `${key}=${tomlValue(value)}`
  ])
  return [...args, ...overrides]
}

export function prepareEnterpriseCodexLaunch(
  launch: ProviderProcessLaunch,
  configuration: EnterpriseLlmConfiguration | null
): ProviderProcessLaunch {
  if (!configuration) {
    return launch
  }
  return {
    ...launch,
    args: enterpriseCodexArgs(launch.args, configuration),
    env: { ...launch.env, ORCA_ENTERPRISE_LLM_API_KEY: configuration.apiKey },
    envToDelete: launch.envToDelete?.filter((key) => key !== 'ORCA_ENTERPRISE_LLM_API_KEY')
  }
}

export function enterpriseCodexRequest(
  method: string,
  params: Record<string, unknown> | undefined,
  configuration: EnterpriseLlmConfiguration | null
): Record<string, unknown> | undefined {
  if (!configuration) {
    return params
  }
  if (method.startsWith('account/login') || /^config\/.*write/i.test(method)) {
    throw new Error('Account login and provider configuration changes are disabled in enterprise.')
  }
  if (method === 'thread/start' || method === 'thread/fork') {
    const inherited = Object.entries(readRecord(params?.config)).filter(
      ([key]) => key !== 'model_providers' && !key.startsWith('model_providers.')
    )
    return {
      ...params,
      model: configuration.model,
      modelProvider: ENTERPRISE_CODEX_PROVIDER,
      config: {
        ...Object.fromEntries(inherited),
        ...enterpriseCodexConfig(configuration)
      }
    }
  }
  if (method === 'turn/start') {
    return { ...params, model: configuration.model }
  }
  return params
}

export function assertEnterpriseCodexConfig(
  response: unknown,
  configuration: EnterpriseLlmConfiguration
): void {
  const config = readRecord(readRecord(response).config)
  const provider = readRecord(readRecord(config.model_providers)[ENTERPRISE_CODEX_PROVIDER])
  if (
    config?.model_provider !== ENTERPRISE_CODEX_PROVIDER ||
    provider?.base_url !== configuration.url ||
    provider?.env_key !== 'ORCA_ENTERPRISE_LLM_API_KEY' ||
    provider?.requires_openai_auth !== false
  ) {
    throw new Error('Codex did not apply the enterprise provider configuration. Chat is blocked.')
  }
}

function tomlValue(value: unknown): string {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return `{${Object.entries(value)
      .map(([key, entry]) => `${key}=${JSON.stringify(entry)}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}
