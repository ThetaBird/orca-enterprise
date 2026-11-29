import {
  assertEnterpriseFrameworkApproved,
  isEnterpriseFrameworkApproved
} from '../../../shared/enterprise/enterprise-allowlist'
import { isEnterpriseEdition } from '../../../shared/enterprise/enterprise-edition'
import { isEnterpriseLoopbackHost } from '../../../shared/enterprise/enterprise-local-host'

const gatewayEnvironmentKeys = [
  'ORCA_ENTERPRISE_LLM_URL',
  'ORCA_ENTERPRISE_LLM_API_KEY',
  'ORCA_ENTERPRISE_LLM_MODEL',
  'ORCA_ENTERPRISE_LLM_MODELS',
  'ORCA_ENTERPRISE_CLAUDE_URL',
  'ORCA_ENTERPRISE_CLAUDE_MODEL',
  'ORCA_ENTERPRISE_CLAUDE_MODELS'
] as const

let savedGatewayEnvironment: NodeJS.ProcessEnv = {}

export function enterpriseGatewayManagedByEnvironment(env = process.env): boolean {
  return gatewayEnvironmentKeys.some((key) => env[key] !== undefined)
}

export function setSavedEnterpriseGatewayEnvironment(env: NodeJS.ProcessEnv): void {
  savedGatewayEnvironment = { ...env }
}

function enterpriseGatewayEnvironment(): NodeJS.ProcessEnv {
  return enterpriseGatewayManagedByEnvironment() ? process.env : savedGatewayEnvironment
}

export type EnterpriseLlmConfiguration = {
  url: string
  apiKey: string
  model: string
  models: string[]
  claudeUrl: string | null
  claudeDefaultModel: string
  claudeModels: string[]
}

function gatewayUrl(raw: string, name: string): URL {
  const url = URL.parse(raw)
  if (!url) {
    throw new Error(`${name} must be an absolute API base URL.`)
  }
  if (
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && isEnterpriseLoopbackHost(url.hostname))) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${name} requires HTTPS (or HTTP on loopback) without credentials, query or fragment.`
    )
  }
  return url
}

function modelIds(value: string | undefined, defaultModel: string, name: string): string[] {
  const models = [...new Set([defaultModel, ...(value?.split(',') ?? []).map((id) => id.trim())])]
  if (models.some((id) => !id || /[\s,\p{Cc}]/u.test(id))) {
    throw new Error(`${name} must contain comma-separated model IDs without whitespace.`)
  }
  return models
}

export function readEnterpriseLlmConfiguration(
  env: NodeJS.ProcessEnv = enterpriseGatewayEnvironment()
): EnterpriseLlmConfiguration {
  const rawUrl = env.ORCA_ENTERPRISE_LLM_URL?.trim()
  const model = env.ORCA_ENTERPRISE_LLM_MODEL?.trim()
  const apiKey = env.ORCA_ENTERPRISE_LLM_API_KEY?.trim()
  if (!rawUrl || !model || !apiKey) {
    throw new Error(
      'Configure ORCA_ENTERPRISE_LLM_URL, ORCA_ENTERPRISE_LLM_MODEL and ORCA_ENTERPRISE_LLM_API_KEY before starting an enterprise chat.'
    )
  }
  const url = gatewayUrl(rawUrl, 'ORCA_ENTERPRISE_LLM_URL')
  const rawClaudeUrl = env.ORCA_ENTERPRISE_CLAUDE_URL?.trim()
  const claudeUrl = rawClaudeUrl ? gatewayUrl(rawClaudeUrl, 'ORCA_ENTERPRISE_CLAUDE_URL') : null
  if (claudeUrl && claudeUrl.origin !== url.origin) {
    throw new Error(
      'ORCA_ENTERPRISE_CLAUDE_URL must use the same origin as ORCA_ENTERPRISE_LLM_URL.'
    )
  }
  const models = modelIds(env.ORCA_ENTERPRISE_LLM_MODELS, model, 'ORCA_ENTERPRISE_LLM_MODELS')
  const claudeDefaultModel = env.ORCA_ENTERPRISE_CLAUDE_MODEL?.trim() || model
  const claudeModels = modelIds(
    env.ORCA_ENTERPRISE_CLAUDE_MODELS,
    claudeDefaultModel,
    'ORCA_ENTERPRISE_CLAUDE_MODELS'
  )
  return {
    url: url.href.replace(/\/$/, ''),
    apiKey,
    model,
    models,
    claudeUrl: claudeUrl?.href.replace(/\/$/, '') ?? null,
    claudeDefaultModel,
    claudeModels
  }
}

export function configuredEnterpriseLlm(): EnterpriseLlmConfiguration | null {
  return isEnterpriseEdition() ? readEnterpriseLlmConfiguration() : null
}

export function selectEnterpriseModel(
  model: unknown,
  models: readonly string[],
  fallback: string
): string {
  if (model === undefined || model === null || model === '') {
    return fallback
  }
  if (typeof model !== 'string' || !models.includes(model)) {
    throw new Error('The selected model is not approved for this enterprise provider.')
  }
  return model
}

export function enterpriseModelsForAgent(
  agent: string,
  config: EnterpriseLlmConfiguration
): { models: readonly string[]; defaultModel: string } | null {
  if (!isEnterpriseFrameworkApproved(agent)) {
    return null
  }
  if (agent === 'codex') {
    return { models: config.models, defaultModel: config.model }
  }
  if (agent === 'claude' && config.claudeUrl) {
    return { models: config.claudeModels, defaultModel: config.claudeDefaultModel }
  }
  return null
}

export function requireEnterpriseAgent(agent: string): void {
  assertEnterpriseFrameworkApproved(agent)
  if (isEnterpriseEdition() && !enterpriseModelsForAgent(agent, readEnterpriseLlmConfiguration())) {
    throw new Error('This agent has no configured enterprise provider.')
  }
}

export function enterpriseAgentAvailable(agent: string): boolean {
  try {
    requireEnterpriseAgent(agent)
    return true
  } catch {
    return false
  }
}
