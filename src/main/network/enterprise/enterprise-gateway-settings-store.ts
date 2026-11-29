import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  EnterpriseGatewaySettings,
  EnterpriseGatewaySettingsInput,
  EnterpriseGatewaySettingsStatus
} from '../../../shared/enterprise/enterprise-gateway-settings'
import { getSecretStore } from '../../../shared/secure-storage/secret-store'
import { inCredentialFileOrder, stageCredentialFile } from '../../credentials/credential-file-io'
import {
  enterpriseGatewayManagedByEnvironment,
  readEnterpriseLlmConfiguration,
  setSavedEnterpriseGatewayEnvironment
} from './enterprise-llm-configuration'

const fields = new Set([
  'url',
  'model',
  'models',
  'claudeUrl',
  'claudeModel',
  'claudeModels',
  'apiKey'
])
const envelopePrefix = 'orca-enterprise-gateway:v1:'

function inputString(value: unknown): string {
  if (typeof value !== 'string' || value.length > 16_384) {
    throw new Error('Enterprise gateway settings must be strings of at most 16384 characters.')
  }
  return value.trim()
}

function parseInput(input: unknown): EnterpriseGatewaySettingsInput {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Invalid enterprise gateway settings.')
  }
  if (Object.keys(input).some((key) => !fields.has(key))) {
    throw new Error('Unknown enterprise gateway setting.')
  }
  if (
    !(
      'url' in input &&
      'model' in input &&
      'models' in input &&
      'claudeUrl' in input &&
      'claudeModel' in input &&
      'claudeModels' in input
    )
  ) {
    throw new Error('Missing enterprise gateway setting.')
  }
  return {
    url: inputString(input.url),
    model: inputString(input.model),
    models: inputString(input.models),
    claudeUrl: inputString(input.claudeUrl),
    claudeModel: inputString(input.claudeModel),
    claudeModels: inputString(input.claudeModels),
    apiKey: 'apiKey' in input && input.apiKey !== undefined ? inputString(input.apiKey) : undefined
  }
}

function settingsEnvironment(settings: EnterpriseGatewaySettingsInput): NodeJS.ProcessEnv {
  return {
    ORCA_ENTERPRISE_LLM_URL: settings.url,
    ORCA_ENTERPRISE_LLM_MODEL: settings.model,
    ORCA_ENTERPRISE_LLM_MODELS: settings.models || undefined,
    ORCA_ENTERPRISE_CLAUDE_URL: settings.claudeUrl || undefined,
    ORCA_ENTERPRISE_CLAUDE_MODEL: settings.claudeModel || undefined,
    ORCA_ENTERPRISE_CLAUDE_MODELS: settings.claudeModels || undefined,
    ORCA_ENTERPRISE_LLM_API_KEY: settings.apiKey
  }
}

function publicSettings(input: EnterpriseGatewaySettings): EnterpriseGatewaySettings {
  return {
    url: input.url,
    model: input.model,
    models: input.models,
    claudeUrl: input.claudeUrl,
    claudeModel: input.claudeModel,
    claudeModels: input.claudeModels
  }
}

export function createEnterpriseGatewaySettingsStore(profileDirectory: string): {
  load(): Promise<void>
  read(): Promise<EnterpriseGatewaySettingsStatus>
  save(input: unknown): Promise<EnterpriseGatewaySettingsStatus>
} {
  const file = join(profileDirectory, 'enterprise-gateway.enc')

  async function readSaved(): Promise<EnterpriseGatewaySettingsInput | null> {
    let envelope: string
    try {
      envelope = await readFile(file, 'utf8')
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return null
      }
      throw new Error('Unable to read saved enterprise gateway settings.')
    }
    try {
      if (!envelope.startsWith(envelopePrefix)) {
        throw new Error('Invalid envelope')
      }
      const input = parseInput(
        JSON.parse(
          getSecretStore().decryptString(
            Buffer.from(envelope.slice(envelopePrefix.length), 'base64')
          )
        )
      )
      readEnterpriseLlmConfiguration(settingsEnvironment(input))
      return input
    } catch {
      throw new Error(
        'Saved enterprise gateway settings could not be decrypted or validated. Save a new token to replace them.'
      )
    }
  }

  function status(input: EnterpriseGatewaySettingsInput | null): EnterpriseGatewaySettingsStatus {
    return {
      settings: input ? publicSettings(input) : null,
      hasToken: !!input?.apiKey,
      managedByEnvironment: false
    }
  }

  return {
    async load() {
      setSavedEnterpriseGatewayEnvironment({})
      if (enterpriseGatewayManagedByEnvironment()) {
        return
      }
      try {
        const saved = await inCredentialFileOrder(file, readSaved)
        if (saved) {
          setSavedEnterpriseGatewayEnvironment(settingsEnvironment(saved))
        }
      } catch {
        console.warn(
          '[enterprise-gateway] Saved settings unavailable; enterprise chat remains disabled.'
        )
      }
    },
    async read() {
      if (enterpriseGatewayManagedByEnvironment()) {
        return {
          settings: null,
          hasToken: !!process.env.ORCA_ENTERPRISE_LLM_API_KEY?.trim(),
          managedByEnvironment: true
        }
      }
      return inCredentialFileOrder(file, async () => {
        try {
          return status(await readSaved())
        } catch {
          return { ...status(null), needsReplacement: true }
        }
      })
    },
    async save(input) {
      if (enterpriseGatewayManagedByEnvironment()) {
        throw new Error(
          'Enterprise gateway settings are managed by deployment environment variables.'
        )
      }
      const settings = parseInput(input)
      return inCredentialFileOrder(file, async () => {
        if (!settings.apiKey) {
          const previous = await readSaved()
          if (previous && URL.parse(settings.url)?.origin !== URL.parse(previous.url)?.origin) {
            throw new Error('Enter a new token when changing the enterprise gateway origin.')
          }
          settings.apiKey = previous?.apiKey
        }
        readEnterpriseLlmConfiguration(settingsEnvironment(settings))
        const store = getSecretStore()
        if (
          !store.isEncryptionAvailable() ||
          store.describeProtectionGap() ||
          store.describeSealing?.().kind === 'none'
        ) {
          throw new Error(
            'Secure credential encryption is unavailable. Enterprise gateway settings were not saved.'
          )
        }
        try {
          const plainText = JSON.stringify(settings)
          const sealed = store.encryptStringAsync
            ? await store.encryptStringAsync(plainText)
            : store.encryptString(plainText)
          await stageCredentialFile(file, envelopePrefix + sealed.toString('base64'), {
            durable: true,
            createDirectory: true,
            requirePrivateWindowsFile: true
          })
        } catch {
          throw new Error('Unable to securely save enterprise gateway settings.')
        }
        return status(settings)
      })
    }
  }
}
