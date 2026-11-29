import { assertEnterpriseRuntimeUrl } from '../../../../shared/enterprise/enterprise-local-host'
import WebSocket from 'ws'
import { RELAY_HOST_CAPABILITY_HEADERS } from './relay-control-protocol'

export function createRelayControlSocket(url: string, relayJwt: string): WebSocket {
  assertEnterpriseRuntimeUrl(url)
  return new WebSocket(url, {
    headers: { authorization: `Bearer ${relayJwt}`, ...RELAY_HOST_CAPABILITY_HEADERS },
    perMessageDeflate: false,
    maxPayload: 64 * 1024
  })
}
