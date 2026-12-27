import { translate } from '@/i18n/i18n'
import { searchKeywords } from '../search/settings-search-keywords'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { matchesSettingsSearch, normalizeSettingsSearchQuery } from '../search/settings-search'

export const MOBILE_SETTING_ANCHORS = {
  networkInterface: 'mobile-network-interface',
  pairing: 'mobile-pairing',
  devices: 'mobile-paired-devices'
} as const

const getNetworkInterfaceSearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: MOBILE_SETTING_ANCHORS.networkInterface,
    title: translate('auto.components.settings.mobile.pane.search.a068d70f7b', 'Network interface'),
    description: translate(
      'auto.components.settings.mobile.pane.search.3190ef67a4',
      'Choose which network address to use for mobile pairing.'
    ),
    keywords: searchKeywords([
      ['auto.components.settings.mobile.pane.search.7b37c2e557', 'network'],
      ['auto.components.settings.mobile.pane.search.a023683767', 'interface'],
      ['auto.components.settings.mobile.pane.search.c690e3ee38', 'tailscale'],
      ['auto.components.settings.mobile.pane.search.16bff559a0', 'tailnet'],
      ['auto.components.settings.mobile.pane.search.87711f4b8f', 'vpn'],
      ['auto.components.settings.mobile.pane.search.d0c89bc4a9', 'overlay'],
      ['auto.components.settings.mobile.pane.search.1f70d63998', 'ip'],
      ['auto.components.settings.mobile.pane.search.dd6e671aa9', 'address'],
      ['auto.components.settings.mobile.pane.search.1802188b5d', 'wifi'],
      ['auto.components.settings.mobile.pane.search.70f505f3c3', 'lan'],
      ['auto.components.settings.mobile.pane.search.126afc5dbd', 'remote']
    ])
  }
])

export function shouldOpenMobilePairingAddress(searchQuery: string): boolean {
  return (
    normalizeSettingsSearchQuery(searchQuery) !== '' &&
    matchesSettingsSearch(searchQuery, getNetworkInterfaceSearchEntries())
  )
}
