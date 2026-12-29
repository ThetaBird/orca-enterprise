import type { JiraQuickFilterState } from '../../jira/jira-quick-filters'
import type { JiraSavedFilterState } from '../../jira/jira-saved-filters'
import type { PersistedUIState } from '../../orca-profiles/persisted-ui-state-types'
import type { PairedUiState } from '../../remote-runtime/pairing/pairing-local-ui-fields'
import type { MayLack } from '../older-host-reply'

type NewerUiField =
  | 'projectOrderBy'
  | 'rightSidebarExplorerView'
  | 'rightSidebarOpen'
  | 'rightSidebarTab'

/** `hideWorkspacesFromOtherDevices` goes only to the host's own phone. */
export type HostUiReply = {
  ui: MayLack<
    Omit<PairedUiState, 'activeView' | 'releaseChannelOverride' | 'featureTipsSeenIds'>,
    NewerUiField
  > &
    Pick<PersistedUIState, 'hideWorkspacesFromOtherDevices'> & {
      // Older profiles can report Mobile even though it is not a navigable view.
      activeView?: PairedUiState['activeView'] | 'mobile'
      /** Older hosts still name a channel or tip that is gone. */
      releaseChannelOverride?: string | null
      featureTipsSeenIds?: string[]
    }
}

export type ClientUiRpcResults = {
  'ui.get': HostUiReply
  'ui.getJiraQuickFilters': JiraQuickFilterState
  'ui.getJiraSavedFilters': JiraSavedFilterState
  'ui.mutateJiraSavedFilters': JiraSavedFilterState
  'ui.mutateOrcaHookTrust': HostUiReply
  'ui.recordFeatureInteraction': HostUiReply
  'ui.set': HostUiReply
  'ui.setJiraQuickFilters': JiraQuickFilterState
}
