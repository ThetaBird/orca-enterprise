import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setSecretStore, _resetSecretStoreForTests } from '#shared/secure-storage/secret-store'
import { createEnterpriseGatewaySettingsStore } from './enterprise-gateway-settings-store'
import {
  readEnterpriseLlmConfiguration,
  setSavedEnterpriseGatewayEnvironment
} from './enterprise-llm-configuration'

const settings = {
  url: 'https://gateway.example/v1',
  model: 'primary',
  models: 'fast,large',
  claudeUrl: 'https://gateway.example/anthropic',
  claudeModel: 'messages',
  claudeModels: 'messages-fast'
}
let directory: string

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'orca-gateway-'))
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('ORCA_ENTERPRISE_LLM_') || key.startsWith('ORCA_ENTERPRISE_CLAUDE_')) {
      vi.stubEnv(key, undefined)
    }
  }
  setSavedEnterpriseGatewayEnvironment({})
  const key = randomBytes(32)
  setSecretStore({
    isEncryptionAvailable: () => true,
    describeProtectionGap: () => null,
    describeSealing: () => ({ kind: 'os-keychain' }),
    encryptString(text) {
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key, iv)
      const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
      return Buffer.concat([iv, cipher.getAuthTag(), encrypted])
    },
    decryptString(data) {
      const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12))
      decipher.setAuthTag(data.subarray(12, 28))
      return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8')
    }
  })
})
afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  _resetSecretStoreForTests()
  setSavedEnterpriseGatewayEnvironment({})
  await rm(directory, { recursive: true, force: true })
})

describe('profile enterprise gateway persistence boundary', () => {
  it('seals credentials, redacts status, isolates profiles and applies changes only on load', async () => {
    const store = createEnterpriseGatewaySettingsStore(directory)
    expect(await store.save({ ...settings, apiKey: 'gateway-secret' })).toEqual({
      settings,
      hasToken: true,
      managedByEnvironment: false
    })
    expect(await readFile(join(directory, 'enterprise-gateway.enc'), 'utf8')).not.toContain(
      'gateway-secret'
    )
    expect(() => readEnterpriseLlmConfiguration()).toThrow()
    await store.load()
    expect(readEnterpriseLlmConfiguration()).toMatchObject({
      apiKey: 'gateway-secret',
      model: 'primary',
      models: ['primary', 'fast', 'large']
    })
    await store.save({ ...settings, model: 'updated', apiKey: '' })
    expect(readEnterpriseLlmConfiguration().model).toBe('primary')
    await store.load()
    expect(readEnterpriseLlmConfiguration()).toMatchObject({
      apiKey: 'gateway-secret',
      model: 'updated'
    })
    expect(await createEnterpriseGatewaySettingsStore(join(directory, 'other')).read()).toEqual({
      settings: null,
      hasToken: false,
      managedByEnvironment: false
    })
    expect(() => readEnterpriseLlmConfiguration({})).toThrow()
  })

  it('requires a replacement credential for an origin change and refuses mixed environment configuration', async () => {
    const store = createEnterpriseGatewaySettingsStore(directory)
    await store.save({ ...settings, apiKey: 'gateway-secret' })
    await expect(
      store.save({ ...settings, url: 'https://different.example/v1', claudeUrl: '' })
    ).rejects.toThrow('new token')
    await store.load()
    vi.stubEnv('ORCA_ENTERPRISE_LLM_API_KEY', 'deployment-secret')
    expect(() => readEnterpriseLlmConfiguration()).toThrow()
    expect((await store.read()).settings).toBeNull()
    await expect(store.save({ ...settings, apiKey: 'other' })).rejects.toThrow('managed')
  })

  it('preserves the prior sealed file on invalid input or unavailable encryption', async () => {
    const store = createEnterpriseGatewaySettingsStore(directory)
    await store.save({ ...settings, apiKey: 'gateway-secret' })
    const before = await readFile(join(directory, 'enterprise-gateway.enc'))
    await expect(store.save({ ...settings, claudeUrl: 'https://other.example' })).rejects.toThrow(
      'same origin'
    )
    await expect(store.save({ ...settings, models: ['unexpected'] })).rejects.toThrow('strings')
    setSecretStore({
      isEncryptionAvailable: () => false,
      describeProtectionGap: () => 'unavailable',
      encryptString: () => {
        throw new Error('not available')
      },
      decryptString: () => {
        throw new Error('not available')
      }
    })
    await expect(store.save({ ...settings, apiKey: 'replacement' })).rejects.toThrow(
      'encryption is unavailable'
    )
    const after = await readFile(join(directory, 'enterprise-gateway.enc'))
    expect(after.length).toBe(before.length)
    expect(after.equals(before)).toBe(true)
  })

  it('starts without credentials on corrupted storage and permits explicit replacement', async () => {
    const store = createEnterpriseGatewaySettingsStore(directory)
    await writeFile(join(directory, 'enterprise-gateway.enc'), 'corrupted')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(store.load()).resolves.toBeUndefined()
    expect(() => readEnterpriseLlmConfiguration()).toThrow()
    expect(await store.read()).toEqual({
      settings: null,
      hasToken: false,
      managedByEnvironment: false,
      needsReplacement: true
    })
    await store.save({ ...settings, apiKey: 'replacement' })
    await store.load()
    expect(readEnterpriseLlmConfiguration().apiKey).toBe('replacement')
  })
})
