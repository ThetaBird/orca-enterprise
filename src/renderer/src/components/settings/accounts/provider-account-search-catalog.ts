import { isEnterpriseProviderApproved } from '../../../../../shared/enterprise/enterprise-allowlist'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import type { SettingsSearchEntry } from '../search/settings-search'

export function providerSearchCatalog(
  provider: string,
  entries: () => SettingsSearchEntry[]
): () => SettingsSearchEntry[] {
  return createLocalizedCatalog(() => (isEnterpriseProviderApproved(provider) ? entries() : []))
}
