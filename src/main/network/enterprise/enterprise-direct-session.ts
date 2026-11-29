import type { ProxySession } from '../electron-default-proxy-session'

type NetworkSession = Pick<ProxySession, 'closeAllConnections'>
const directSessions = new WeakSet<NetworkSession>()

export function requireEnterpriseDirectSession(session: NetworkSession): void {
  directSessions.add(session)
}

export function requiresEnterpriseDirectSession(session: NetworkSession): boolean {
  return directSessions.has(session)
}
