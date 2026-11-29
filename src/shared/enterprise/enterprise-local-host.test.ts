import { describe, expect, it } from 'vitest'
import { assertEnterpriseLoopbackUrl, isEnterpriseLoopbackHost } from './enterprise-local-host'

describe('enterprise local network boundary', () => {
  it('allows literal loopback and refuses wildcard, LAN, public and deceptive hostnames', () => {
    for (const host of ['localhost', '127.0.0.1', '::1', '[::1]']) {
      expect(isEnterpriseLoopbackHost(host)).toBe(true)
    }
    for (const host of [
      '0.0.0.0',
      '::',
      '192.168.1.2',
      '10.0.0.1',
      'api.openai.com',
      'localhost.example.com',
      '127.example.com',
      'localhost.localdomain'
    ]) {
      expect(isEnterpriseLoopbackHost(host)).toBe(false)
    }
  })

  it('rejects remote and credential-bearing runtime URLs before opening sockets', () => {
    for (const url of ['ws://localhost:6768', 'wss://127.0.0.1:6768', 'http://[::1]:6768']) {
      expect(() => assertEnterpriseLoopbackUrl(url)).not.toThrow()
    }
    for (const url of [
      'ws://remote.example:6768',
      'ws://localhost@remote.example:6768',
      'ws://user:secret@localhost:6768',
      'ws://192.168.1.2:6768',
      'file://localhost/tmp/socket',
      'invalid'
    ]) {
      expect(() => assertEnterpriseLoopbackUrl(url)).toThrow()
    }
  })
})
