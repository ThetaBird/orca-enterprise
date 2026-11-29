import * as edition from '../../shared/enterprise/enterprise-edition'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { expect, it, vi } from 'vitest'
import { postBodyForJson, postJsonForJson } from './diagnostic-upload-http'

it('refuses diagnostic transmission before contacting an endpoint', async () => {
  let requests = 0
  const server = createServer((_request, response) => {
    requests++
    response.end('{}')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const enterprise = vi.spyOn(edition, 'isEnterpriseEdition').mockReturnValue(true)
  try {
    const address = server.address()
    if (!address || typeof address === 'string') {
      throw new Error('Expected a TCP listener')
    }
    const url = `http://127.0.0.1:${address.port}/diagnostics`
    await expect(postJsonForJson(url, { bundle_submission_id: 'private' }, 1000)).rejects.toThrow(
      'Diagnostic uploads are disabled in Orca Enterprise.'
    )
    await expect(
      postBodyForJson({ url, body: 'private diagnostic data', headers: {}, timeoutMs: 1000 })
    ).rejects.toThrow('Diagnostic uploads are disabled in Orca Enterprise.')
    expect(requests).toBe(0)
  } finally {
    enterprise.mockRestore()
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
})
