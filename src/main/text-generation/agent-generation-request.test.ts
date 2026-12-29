import { describe, expect, it, vi } from 'vitest'
import * as edition from '#shared/enterprise/enterprise-edition'
import { runGenerationRequest } from './agent-generation-request'
import type { CommitMessageGenerationTarget } from './source-control-text-generation-types'

describe('runGenerationRequest on a pre-dontAsk Claude CLI under an enterprise MCP config', () => {
  function enterpriseOldClaude() {
    const calls: string[][] = []
    const target: CommitMessageGenerationTarget = {
      kind: 'remote',
      cwd: '/repo',
      missingBinaryLocation: 'remote host',
      execute: async (plan) => {
        calls.push(plan.args)
        const refusal = plan.args.includes('--strict-mcp-config')
          ? 'You cannot use --strict-mcp-config when an enterprise MCP config is present'
          : plan.args.includes('dontAsk')
            ? "error: option '--permission-mode <mode>' argument 'dontAsk' is invalid."
            : null
        return refusal
          ? { stdout: '', stderr: refusal, exitCode: 1, timedOut: false }
          : { stdout: 'Cleaned.', stderr: '', exitCode: 0, timedOut: false }
      }
    }
    return { calls, target }
  }

  it('stops tool-free dictation cleanup with a coded failure instead of loading MCP tools', async () => {
    const cli = enterpriseOldClaude()
    const result = await runGenerationRequest({
      params: { agentId: 'claude', model: 'haiku' },
      prompt: 'Clean this up.',
      target: cli.target,
      operation: 'dictation-cleanup',
      spawnAgent: () => {
        throw new Error('remote targets never spawn locally')
      }
    })
    expect(result).toMatchObject({ success: false, errorCode: 'claudeCliCannotRunToolFree' })
    expect(cli.calls).toHaveLength(2)
  })
})

it('blocks unapproved local agents and remote generation before spawning in enterprise', async () => {
  vi.spyOn(edition, 'isEnterpriseEdition').mockReturnValue(true)
  const targets: CommitMessageGenerationTarget[] = [
    { kind: 'local', cwd: '/repo' },
    {
      kind: 'remote',
      cwd: '/repo',
      missingBinaryLocation: 'remote host',
      execute: async () => ({
        stdout: 'Unapproved output',
        stderr: '',
        exitCode: 0,
        timedOut: false
      })
    }
  ]
  try {
    for (const target of targets) {
      await expect(
        runGenerationRequest({
          params: { agentId: target.kind === 'local' ? 'custom' : 'claude', model: 'haiku' },
          prompt: 'Clean this up.',
          target,
          operation: 'dictation-cleanup',
          spawnAgent: () => {
            throw new Error('A provider process must not start')
          }
        })
      ).resolves.toEqual({
        success: false,
        error:
          target.kind === 'local'
            ? 'This agent framework is not approved for this enterprise build.'
            : 'Remote generation is disabled in Orca Enterprise.'
      })
    }
  } finally {
    vi.restoreAllMocks()
  }
})
