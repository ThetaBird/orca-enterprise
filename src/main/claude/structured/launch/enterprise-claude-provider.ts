import { assertEnterpriseFrameworkApproved } from '../../../../shared/enterprise/enterprise-allowlist'
import type { Options } from '@anthropic-ai/claude-agent-sdk'
import { isEnterpriseEdition } from '../../../../shared/enterprise/enterprise-edition'
import {
  readEnterpriseLlmConfiguration,
  selectEnterpriseModel
} from '../../../network/enterprise/enterprise-llm-configuration'

function configuration() {
  assertEnterpriseFrameworkApproved('claude')
  const config = readEnterpriseLlmConfiguration()
  if (!config.claudeUrl) {
    throw new Error(
      'Configure ORCA_ENTERPRISE_CLAUDE_URL for an enterprise Anthropic Messages endpoint'
    )
  }
  return config
}

export function enterpriseClaudeModel(model: string | undefined): string | undefined {
  if (!isEnterpriseEdition()) {
    return model
  }
  const config = configuration()
  return selectEnterpriseModel(model, config.claudeModels, config.claudeDefaultModel)
}

export function enterpriseClaudeEnvironment(env: Record<string, string>): Record<string, string> {
  if (!isEnterpriseEdition()) {
    return env
  }
  const config = configuration()
  const next = Object.fromEntries(
    Object.entries(env).filter(
      ([key]) =>
        !/^(ANTHROPIC_|CLAUDE_CODE_|CLAUDE_AGENT_|CLAUDE_PLUGIN_|OTEL_|AWS_|GOOGLE_|GCLOUD_|VERTEX_|AZURE_)/i.test(
          key
        ) &&
        !/^(CLAUDE_SESSION_INGRESS_TOKEN|CLAUDE_CONFIG_DIR_OVERRIDE|HTTP_PROXY|HTTPS_PROXY|ALL_PROXY|NODE_OPTIONS)$/i.test(
          key
        )
    )
  )
  return {
    ...next,
    ANTHROPIC_BASE_URL: config.claudeUrl!,
    ANTHROPIC_API_KEY: config.apiKey,
    ANTHROPIC_MODEL: config.claudeDefaultModel,
    ANTHROPIC_SMALL_FAST_MODEL: config.claudeDefaultModel,
    ANTHROPIC_DEFAULT_HAIKU_MODEL: config.claudeDefaultModel,
    ANTHROPIC_DEFAULT_SONNET_MODEL: config.claudeDefaultModel,
    ANTHROPIC_DEFAULT_OPUS_MODEL: config.claudeDefaultModel,
    CLAUDE_CODE_SUBAGENT_MODEL: config.claudeDefaultModel,
    CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1',
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    CLAUDE_CODE_DISABLE_FEEDBACK_SURVEY: '1',
    CLAUDE_CODE_DISABLE_EXPERIMENTAL_BETAS: '1',
    DISABLE_TELEMETRY: '1',
    DISABLE_ERROR_REPORTING: '1',
    DISABLE_AUTOUPDATER: '1'
  }
}

export function enterpriseClaudeOptions<T extends Partial<Options>>(options: T): T {
  if (!isEnterpriseEdition()) {
    return options
  }
  const configuredModel = options.extraArgs?.model
  return {
    ...options,
    model: enterpriseClaudeModel(
      options.model ?? (typeof configuredModel === 'string' ? configuredModel : undefined)
    ),
    fallbackModel: undefined,
    settingSources: [],
    plugins: [],
    mcpServers: {},
    strictMcpConfig: true,
    settings: { disableAllHooks: true, enabledPlugins: {} },
    disallowedTools: [...(options.disallowedTools ?? []), 'WebFetch', 'WebSearch'],
    extraArgs: {
      'replay-user-messages': null,
      ...(Object.hasOwn(options.extraArgs ?? {}, 'dangerously-skip-permissions')
        ? { 'dangerously-skip-permissions': null }
        : {})
    }
  }
}
