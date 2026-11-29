import { createServer, Socket } from 'node:net'
import { once } from 'node:events'
import { expect, it } from 'vitest'
import { installEnterpriseTcpPolicy } from './enterprise-tcp-policy'

it('allows local IPC over TCP while rejecting external sockets', async () => {
  const originalConnect = Socket.prototype.connect
  const server = createServer((socket) => socket.end('local'))
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') {
      throw new Error('Expected a local listener')
    }
    installEnterpriseTcpPolicy()

    const local = new Socket()
    const data = once(local, 'data')
    local.connect(address.port, 'localhost')
    expect(String((await data)[0])).toBe('local')
    local.destroy()

    const denied = new Socket()
    const failure = once(denied, 'error')
    denied.connect(address.port, '192.0.2.8')
    expect(await failure).toEqual([expect.objectContaining({ code: 'ERR_ORCA_ENTERPRISE_EGRESS' })])
  } finally {
    Socket.prototype.connect = originalConnect
    server.close()
  }
})
