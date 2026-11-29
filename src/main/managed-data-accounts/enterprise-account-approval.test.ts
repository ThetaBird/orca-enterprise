import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { ManagedDataAccountService } from './service'

vi.mock('../../../config/scripts/test-runtime/environment/enterprise-test-approvals.ts', () => ({
  enterpriseBuildApprovals: { providers: [], frameworks: [] }
}))

it('refuses saved account selection and credential import when the build omits the provider', () => {
  const root = mkdtempSync(join(tmpdir(), 'orca-enterprise-accounts-'))
  try {
    const storage = join(root, 'managed')
    const service = new ManagedDataAccountService(storage)
    const directory = join(storage, 'devin')
    mkdirSync(directory, { recursive: true })
    const statePath = join(directory, 'accounts.json')
    const state = JSON.stringify({
      accounts: [
        {
          id: '2f4447b5-5c40-4f81-9783-b580d6c4ce07',
          label: 'Saved',
          integrations: [],
          createdAt: 1
        }
      ],
      activeAccountId: '2f4447b5-5c40-4f81-9783-b580d6c4ce07'
    })
    writeFileSync(statePath, state)
    expect(() => service.select('devin', '2f4447b5-5c40-4f81-9783-b580d6c4ce07')).toThrow(
      'not approved'
    )
    expect(() => service.add('devin', join(root, 'credentials'), 'Imported')).toThrow(
      'not approved'
    )
    expect(service.launchEnvironment('devin')).toEqual({})
    expect(readFileSync(statePath, 'utf8')).toBe(state)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
