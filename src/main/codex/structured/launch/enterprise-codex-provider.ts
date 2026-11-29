import { assertEnterpriseFrameworkApproved } from '../../../../shared/enterprise/enterprise-allowlist'
import type { ProviderProcessLaunch } from '../../../provider-process/provider-process-launch'
import {
  configuredEnterpriseLlm,
  readEnterpriseLlmConfiguration,
  selectEnterpriseModel,
  type EnterpriseLlmConfiguration
} from '../../../network/enterprise/enterprise-llm-configuration'
export { configuredEnterpriseLlm, readEnterpriseLlmConfiguration, selectEnterpriseModel }
export type { EnterpriseLlmConfiguration }
import { readRecord } from '../../app-server/codex-item-field-readers'
export const ENTERPRISE_CODEX_PROVIDER = 'orca-enterprise'

export function enterpriseCodexConfig(
  configuration: EnterpriseLlmConfiguration,
  model: unknown = configuration.model
): Record<string, unknown> {
  const selected = selectEnterpriseModel(model, configuration.models, configuration.model)
  return {
    model_provider: ENTERPRISE_CODEX_PROVIDER,
    model: selected,
    review_model: selected,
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
  assertEnterpriseFrameworkApproved('codex')
  if (!configuration) {
    return launch
  }
  return {
    ...launch,
    args: enterpriseCodexArgs(launch.args, configuration),
    env: { ...launch.env, ORCA_ENTERPRISE_LLM_API_KEY: configuration.apiKey },
    envToDelete: [
      ...(launch.envToDelete ?? []).filter((key) => key !== 'ORCA_ENTERPRISE_LLM_API_KEY'),
      'HTTP_PROXY',
      'HTTPS_PROXY',
      'ALL_PROXY',
      'http_proxy',
      'https_proxy',
      'all_proxy'
    ]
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
  if (method === 'thread/start' || method === 'thread/fork' || method === 'thread/resume') {
    const model = selectEnterpriseModel(params?.model, configuration.models, configuration.model)
    const inherited = Object.entries(readRecord(params?.config)).filter(
      ([key]) => key !== 'model_providers' && !key.startsWith('model_providers.')
    )
    const config = {
      ...Object.fromEntries(inherited),
      ...enterpriseCodexConfig(configuration, model)
    }
    if (method === 'thread/resume' && params?.model == null) {
      delete config.model
    }
    return {
      ...params,
      ...(method === 'thread/resume' && params?.model == null ? {} : { model }),
      modelProvider: ENTERPRISE_CODEX_PROVIDER,
      config
    }
  }
  const collaborationModel = readRecord(readRecord(params?.collaborationMode).settings).model
  if (collaborationModel != null) {
    selectEnterpriseModel(collaborationModel, configuration.models, configuration.model)
  }
  if (params?.model != null) {
    return {
      ...params,
      model: selectEnterpriseModel(params.model, configuration.models, configuration.model)
    }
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
