import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { searchKeywords } from '../search/settings-search-keywords'

export const getMachineNameSearchKeywords = createLocalizedCatalog(() =>
  searchKeywords([
    ['auto.components.settings.machine.name.search.machineName', 'machine name'],
    ['auto.components.settings.machine.name.search.machine', 'machine'],
    ['auto.components.settings.machine.name.search.hostname', 'hostname'],
    ['auto.components.settings.machine.name.search.computer', 'computer'],
    ['auto.components.settings.machine.name.search.rename', 'rename'],
    ['auto.components.settings.machine.name.search.name', 'name']
  ])
)
