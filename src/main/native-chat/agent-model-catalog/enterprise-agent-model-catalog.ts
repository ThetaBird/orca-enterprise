import type { AgentSessionModelCatalogResult } from '../../../shared/agent-session/agent-session-wire'
import {
  configuredEnterpriseLlm,
  enterpriseModelsForAgent
} from '../../network/enterprise/enterprise-llm-configuration'
import { captureAgentModelCatalogRead } from './agent-model-catalog-operation'
import type {
  AgentModelCatalogService,
  AgentModelCatalogServiceDeps
} from './agent-model-catalog-service-contract'

const configuredAt = Date.now()

export function enterpriseAgentModelCatalog(agent: string): AgentSessionModelCatalogResult {
  try {
    const config = configuredEnterpriseLlm()
    const selection = config && enterpriseModelsForAgent(agent, config)
    if (selection) {
      return {
        origin: 'probe',
        fetchedAt: configuredAt,
        listingNamesConfiguredModel: true,
        defaultHoldsInEveryWorkspace: true,
        models: selection.models.map((id) => ({
          id,
          label: id,
          isDefault: id === selection.defaultModel,
          efforts: []
        }))
      }
    }
  } catch {
    // Configuration is validated at launch. Catalog reads must also work before provisioning.
  }
  return { origin: 'unknown' }
}

export function createEnterpriseModelCatalog(
  deps: AgentModelCatalogServiceDeps
): AgentModelCatalogService {
  const lifetime = new AbortController()
  const snapshot: AgentModelCatalogService['snapshot'] = ({ agent }) =>
    lifetime.signal.aborted ? { origin: 'unknown' } : enterpriseAgentModelCatalog(agent)
  const read: AgentModelCatalogService['read'] = async (params) => snapshot(params)
  return {
    captureRead: (params) => captureAgentModelCatalogRead(deps, lifetime.signal, params),
    snapshot,
    read,
    demandAndRead: read,
    prepareSaved: read,
    captureSource: () => () => !lifetime.signal.aborted,
    stop: () => lifetime.abort(),
    // The administrator's inventory is authoritative over probe and saved provider reports.
    async demand() {},
    async prewarm() {},
    peek: () => null,
    retireContext() {},
    recordLiveListing() {},
    providerStarted() {}
  }
}
