import { useEffect, useId, useState } from 'react'
import type {
  EnterpriseGatewaySettings,
  EnterpriseGatewaySettingsStatus
} from '../../../../../shared/enterprise/enterprise-gateway-settings'
import { useTranslate } from '@/i18n/use-translate'
import { runWithFinally } from '@/lib/run-with-finally'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SettingsRow } from '../form-controls/SettingsFormControls'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SettingsGroupDisclosure } from '../section-layout/SettingsGroupDisclosure'

const EMPTY_SETTINGS: EnterpriseGatewaySettings = {
  url: '',
  model: '',
  models: '',
  claudeUrl: '',
  claudeModel: '',
  claudeModels: ''
}

export function EnterpriseGatewaySettingsGroup(): React.JSX.Element {
  const t = useTranslate()
  const id = useId()
  const [status, setStatus] = useState<EnterpriseGatewaySettingsStatus | null>(null)
  const [settings, setSettings] = useState(EMPTY_SETTINGS)
  const [apiKey, setApiKey] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [readAttempt, setReadAttempt] = useState(0)

  useEffect(() => {
    let active = true
    void window.api.enterpriseGateway.read().then(
      (result) => {
        if (!active) {
          return
        }
        setStatus(result)
        setSettings(result.settings ?? EMPTY_SETTINGS)
        setError(null)
      },
      (reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : String(reason))
        }
      }
    )
    return () => {
      active = false
    }
  }, [readAttempt])

  const disabled = !status || status.managedByEnvironment || saving
  const changed =
    apiKey.length > 0 ||
    JSON.stringify(settings) !== JSON.stringify(status?.settings ?? EMPTY_SETTINGS)
  const change = (key: keyof EnterpriseGatewaySettings, value: string): void => {
    setSettings((current) => ({ ...current, [key]: value }))
    setSaved(false)
    setError(null)
  }
  const save = async (): Promise<void> => {
    if (disabled) {
      return
    }
    setSaving(true)
    setError(null)
    setSaved(false)
    await runWithFinally(
      async () => {
        try {
          const result = await window.api.enterpriseGateway.save({
            ...settings,
            ...(apiKey ? { apiKey } : {})
          })
          setStatus(result)
          setSettings(result.settings ?? EMPTY_SETTINGS)
          setApiKey('')
          setSaved(true)
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason))
        }
      },
      () => setSaving(false)
    )
  }
  const field = (
    key: keyof EnterpriseGatewaySettings,
    label: string,
    description?: string,
    placeholder?: string
  ): React.JSX.Element => (
    <SettingsRow
      label={label}
      htmlFor={`${id}-${key}`}
      description={description}
      control={
        <Input
          id={`${id}-${key}`}
          value={settings[key]}
          onChange={(event) => change(key, event.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="w-72 max-w-full"
        />
      }
    />
  )

  return (
    <SettingsGroup
      id="enterprise-gateway"
      title={t('settings.enterpriseGateway.title', 'Enterprise LLM gateway')}
      description={t(
        'settings.enterpriseGateway.description',
        'Configure the endpoint and models for this local Orca profile. Save, then quit and reopen Orca to apply changes.'
      )}
    >
      {status?.managedByEnvironment ? (
        <p data-settings-row="" className="py-3 text-xs text-muted-foreground">
          {t(
            'settings.enterpriseGateway.managed',
            'Managed by deployment environment variables. These settings are read-only.'
          )}
        </p>
      ) : null}
      {status?.needsReplacement ? (
        <p data-settings-row="" role="alert" className="py-3 text-xs text-muted-foreground">
          {t(
            'settings.enterpriseGateway.needsReplacement',
            'Saved gateway settings could not be opened. Enter your settings and a new token to replace them.'
          )}
        </p>
      ) : null}
      {status?.managedByEnvironment ? null : !status ? (
        <div data-settings-row="" className="py-3 text-xs text-muted-foreground">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReadAttempt((value) => value + 1)}
              >
                {t('settings.enterpriseGateway.retry', 'Retry')}
              </Button>
            </>
          ) : (
            <p role="status">
              {t('settings.enterpriseGateway.loading', 'Loading gateway settings…')}
            </p>
          )}
        </div>
      ) : (
        <>
          {field(
            'url',
            t('settings.enterpriseGateway.url', 'Responses base URL'),
            undefined,
            'https://gateway.example.com/openai/v1'
          )}
          {field(
            'model',
            t('settings.enterpriseGateway.model', 'Default model'),
            undefined,
            'model-id'
          )}
          {field(
            'models',
            t('settings.enterpriseGateway.models', 'Additional models (optional)'),
            t(
              'settings.enterpriseGateway.modelsHelp',
              'Comma-separated model IDs available in the model picker.'
            )
          )}
          <SettingsRow
            label={t('settings.enterpriseGateway.token', 'Access token')}
            htmlFor={`${id}-token`}
            description={
              status.hasToken
                ? t(
                    'settings.enterpriseGateway.tokenSaved',
                    'A token is configured. Leave blank to keep it.'
                  )
                : t('settings.enterpriseGateway.tokenMissing', 'No token is configured.')
            }
            control={
              <Input
                id={`${id}-token`}
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                value={apiKey}
                disabled={disabled}
                onChange={(event) => {
                  setApiKey(event.target.value)
                  setSaved(false)
                  setError(null)
                }}
                className="w-72 max-w-full"
              />
            }
          />
          <SettingsGroupDisclosure
            label={t('settings.enterpriseGateway.claude', 'Claude Code (optional)')}
            summary={t(
              'settings.enterpriseGateway.claudeHelp',
              'Configure a Messages endpoint on the same origin. It uses the same access token.'
            )}
          >
            {field(
              'claudeUrl',
              t('settings.enterpriseGateway.claudeUrl', 'Messages base URL'),
              undefined,
              'https://gateway.example.com/anthropic'
            )}
            {field(
              'claudeModel',
              t('settings.enterpriseGateway.claudeModel', 'Claude default model')
            )}
            {field(
              'claudeModels',
              t('settings.enterpriseGateway.claudeModels', 'Additional Claude models (optional)'),
              t(
                'settings.enterpriseGateway.modelsHelp',
                'Comma-separated model IDs available in the model picker.'
              )
            )}
          </SettingsGroupDisclosure>
          {!status.managedByEnvironment ? (
            <div data-settings-row="" className="space-y-2 py-3">
              {error ? (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              ) : null}
              {saved ? (
                <p role="status" className="text-xs text-muted-foreground">
                  {t(
                    'settings.enterpriseGateway.saved',
                    'Saved. Quit and reopen Orca to use the new gateway settings.'
                  )}
                </p>
              ) : null}
              <Button
                type="button"
                size="sm"
                disabled={disabled || !changed}
                onClick={() => void save()}
              >
                {saving
                  ? t('settings.enterpriseGateway.saving', 'Saving…')
                  : t('settings.enterpriseGateway.save', 'Save gateway settings')}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </SettingsGroup>
  )
}
