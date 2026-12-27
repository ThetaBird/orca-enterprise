import { afterEach, expect, it, vi } from 'vitest'
import * as edition from '../../../shared/enterprise/enterprise-edition'
import { installProviderRelayRunGate } from '../../provider-relay/provider-relay-run-liveness'
import { openKeptClaudeAgentConnection } from './claude-kept-agent-connection'

afterEach(() => {
  installProviderRelayRunGate(null)
  vi.restoreAllMocks()
})

it('requires proof that an old Claude process ended before enterprise chat can spawn', async () => {
  vi.spyOn(edition, 'isEnterpriseEdition').mockReturnValue(true)
  const launch = { cwd: '/workspace', pathToClaudeCodeExecutable: 'claude', options: {} }
  for (const verdict of ['kept', 'unknown'] as const) {
    installProviderRelayRunGate(async () => verdict)
    await expect(openKeptClaudeAgentConnection('chat', launch)).rejects.toThrow(
      'Stop the existing Claude agent'
    )
  }
  installProviderRelayRunGate(async () => 'gone')
  await expect(openKeptClaudeAgentConnection('chat', launch)).resolves.toBeNull()
})
