import { spawnProcess } from '@orca/process-host'
import type { ProviderProcessSpawner } from '../../provider-process/provider-process-spawn'
import { connectCodexAppServer, type CodexAppServerLaunch } from './codex-app-server-connection'
import type {
  CodexAppServerConnection,
  CodexAppServerConnectionHandlers
} from './codex-app-server-connection-types'

/** Publishes the transport after its process identity is recorded, before initialization. */
export function spawnCodexAppServerConnection(
  launch: CodexAppServerLaunch,
  handlers: CodexAppServerConnectionHandlers = {},
  spawnImpl: ProviderProcessSpawner = spawnProcess
): Promise<CodexAppServerConnection> {
  return connectCodexAppServer(launch, handlers, spawnImpl, false)
}

/** One chat's own app-server, run under the terminal daemon where it can, so it outlives a restart. */
export function spawnRelayedCodexAppServerConnection(
  chatKey: string
): typeof spawnCodexAppServerConnection {
  return (launch, handlers = {}) =>
    connectCodexAppServer(launch, handlers, spawnProcess, false, chatKey)
}

export function openCodexAppServerConnection(
  launch: CodexAppServerLaunch,
  handlers: CodexAppServerConnectionHandlers = {},
  spawnImpl: ProviderProcessSpawner = spawnProcess
): Promise<CodexAppServerConnection> {
  return connectCodexAppServer(launch, handlers, spawnImpl, true)
}
