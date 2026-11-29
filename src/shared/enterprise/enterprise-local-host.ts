import { isEnterpriseEdition } from './enterprise-edition'
export function isEnterpriseLoopbackHost(host: string): boolean {
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]'
}

export function assertEnterpriseLoopbackUrl(value: string): void {
  const url = new URL(value)
  if (
    !['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol) ||
    !isEnterpriseLoopbackHost(url.hostname) ||
    url.username ||
    url.password
  ) {
    throw new Error('Enterprise policy allows runtime connections only on this computer.')
  }
}

export function assertEnterpriseRuntimeUrl(value: string): string {
  if (isEnterpriseEdition()) {
    assertEnterpriseLoopbackUrl(value)
  }
  return value
}

export function assertEnterpriseRelayAllowed(accessToken: string): string {
  if (isEnterpriseEdition()) {
    throw new Error('Cloud relay is disabled by enterprise policy.')
  }
  return accessToken
}
