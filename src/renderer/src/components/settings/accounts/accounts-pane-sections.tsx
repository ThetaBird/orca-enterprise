import {
  hasEnterpriseProviderApprovals,
  isEnterpriseProviderApproved
} from '../../../../../shared/enterprise/enterprise-allowlist'
import type { AccountsPaneSectionModel } from './accounts-pane-types'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { matchesSettingsSearch } from '../search/settings-search'
import {
  getAccountsAntigravitySearchEntries,
  getAccountsGrokSearchEntries,
  getAccountsOpencodeSearchEntries,
  getAccountsMiniMaxSearchEntries,
  getAccountsCursorSearchEntries,
  getAccountsZcodePlanSearchEntries,
  getAccountsLocationSearchEntries
} from './accounts-search'
import { renderAccountsLocationSection } from './scope/accounts-pane-location-section'
import { renderClaudeAccountsSection } from './claude/accounts-pane-claude-section'
import { renderCodexAccountsSection } from './codex/accounts-pane-codex-section'
import { renderOpenCodeAccountsSection } from './providers/accounts-pane-opencode-section'
import { AntigravityAccountsSection } from './providers/AntigravityAccountsSection'
import { GrokAccountsSection } from './providers/GrokAccountsSection'
import { CursorAccountsSection } from './providers/CursorAccountsSection'
import { ManagedDataAccountsSection } from './providers/ManagedDataAccountsSection'
import { MiniMaxAccountsSection } from './usage/MiniMaxAccountsSection'
import { ZcodePlanAccountsSection } from './usage/ZcodePlanAccountsSection'

type SectionOptions = {
  intlLocale: string
  accountOwnerKey: string
  claudeSectionShown: boolean
  codexSectionShown: boolean
  wslHostDistro: string | null
  usageCredentialHost: Parameters<typeof MiniMaxAccountsSection>[0]['host']
  usageHostSettings: Parameters<typeof MiniMaxAccountsSection>[0]['usageSettings']
  miniMaxRateLimits: Parameters<typeof MiniMaxAccountsSection>[0]['miniMaxRateLimits']
}

export function renderProviderAccountsSections(
  model: AccountsPaneSectionModel,
  t: Parameters<typeof renderClaudeAccountsSection>[1],
  {
    intlLocale,
    accountOwnerKey,
    claudeSectionShown,
    codexSectionShown,
    wslHostDistro,
    usageCredentialHost,
    usageHostSettings,
    miniMaxRateLimits
  }: SectionOptions
): (React.JSX.Element | null)[] {
  const {
    isRemoteAccountScope,
    searchQuery,
    wslSupportedPlatform,
    accountRuntime,
    accountOwner,
    accountRuntimeSentenceLabel,
    recordFeatureInteraction
  } = model
  const accountOwnerPlatform = model.accountVisibilityOptions.ownerPlatform
  // A desktop reads Grok/Cursor from its own files; the web client gets its server's meter.
  const readsOwnerGrokCursor = !isRemoteAccountScope || isWebClientLocation()
  const managedDataShown = !searchQuery || /opencode|devin|account/i.test(searchQuery)
  return [
    hasEnterpriseProviderApprovals() &&
    wslSupportedPlatform &&
    !isRemoteAccountScope &&
    !wslHostDistro &&
    matchesSettingsSearch(searchQuery, getAccountsLocationSearchEntries())
      ? renderAccountsLocationSection(model, t)
      : null,
    claudeSectionShown ? renderClaudeAccountsSection(model, t, intlLocale) : null,
    codexSectionShown ? renderCodexAccountsSection(model, t, intlLocale) : null,
    isEnterpriseProviderApproved('antigravity') &&
    matchesSettingsSearch(searchQuery, getAccountsAntigravitySearchEntries()) ? (
      <AntigravityAccountsSection
        key={`antigravity:${accountOwnerKey}:${accountRuntime.runtime}:${accountRuntime.wslDistro ?? ''}`}
        owner={accountOwner}
        target={{ runtime: accountRuntime.runtime, wslDistro: accountRuntime.wslDistro }}
        label={accountRuntimeSentenceLabel}
        ownerPlatform={accountOwnerPlatform}
      />
    ) : null,
    readsOwnerGrokCursor &&
    isEnterpriseProviderApproved('grok') &&
    matchesSettingsSearch(searchQuery, getAccountsGrokSearchEntries()) ? (
      <GrokAccountsSection key="grok" />
    ) : null,
    isEnterpriseProviderApproved('opencode') && managedDataShown ? (
      <ManagedDataAccountsSection key={accountOwnerKey} provider="opencode" target={accountOwner} />
    ) : null,
    isEnterpriseProviderApproved('opencode') &&
    matchesSettingsSearch(searchQuery, getAccountsOpencodeSearchEntries())
      ? renderOpenCodeAccountsSection(model, t)
      : null,
    isEnterpriseProviderApproved('devin') && managedDataShown ? (
      <ManagedDataAccountsSection
        key={`devin:${accountOwnerKey}`}
        provider="devin"
        target={accountOwner}
      />
    ) : null,
    isEnterpriseProviderApproved('minimax') &&
    matchesSettingsSearch(searchQuery, getAccountsMiniMaxSearchEntries()) ? (
      <MiniMaxAccountsSection
        key={`minimax:${accountOwnerKey}`}
        host={usageCredentialHost}
        usageSettings={usageHostSettings}
        miniMaxRateLimits={isRemoteAccountScope ? null : miniMaxRateLimits}
        recordFeatureInteraction={recordFeatureInteraction}
      />
    ) : null,
    readsOwnerGrokCursor &&
    isEnterpriseProviderApproved('cursor') &&
    matchesSettingsSearch(searchQuery, getAccountsCursorSearchEntries()) ? (
      <CursorAccountsSection key="cursor" />
    ) : null,
    isEnterpriseProviderApproved('zcode') &&
    matchesSettingsSearch(searchQuery, getAccountsZcodePlanSearchEntries()) ? (
      <ZcodePlanAccountsSection
        key={`zcode:${accountOwnerKey}`}
        host={usageCredentialHost}
        usageSettings={usageHostSettings}
      />
    ) : null
  ]
}
