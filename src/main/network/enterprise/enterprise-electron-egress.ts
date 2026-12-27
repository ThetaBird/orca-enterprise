import { isEnterpriseEdition } from '../../../shared/enterprise/enterprise-edition'
import { app, shell, type Session } from 'electron'
import { requireEnterpriseDirectSession } from './enterprise-direct-session'
import { isEnterpriseLoopbackHost } from '../../../shared/enterprise/enterprise-local-host'

export function allowsEnterpriseBrowserRequest(value: string): boolean {
  const url = URL.parse(value)
  if (url === null) {
    return false
  }
  if (['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)) {
    return isEnterpriseLoopbackHost(url.hostname)
  }
  return (
    ['about:', 'blob:', 'chrome-extension:', 'data:', 'devtools:'].includes(url.protocol) ||
    (url.protocol === 'file:' && !url.hostname && !url.pathname.startsWith('//')) ||
    url.protocol.startsWith('orca-')
  )
}

export function installEnterpriseSessionRequestGuard(session: Session): void {
  session.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: !allowsEnterpriseBrowserRequest(details.url) })
  })
}

export function installEnterpriseElectronEgress(): void {
  process.env.ORCA_DISABLE_BUN_AOT_RUNTIME = '1'
  app.commandLine.appendSwitch('disable-background-networking')
  app.commandLine.appendSwitch('disable-quic')
  app.commandLine.appendSwitch('no-proxy-server')
  app.commandLine.appendSwitch(
    'host-resolver-rules',
    'MAP localhost 127.0.0.1, EXCLUDE 127.0.0.1, EXCLUDE ::1, MAP * ~NOTFOUND'
  )
  app.commandLine.appendSwitch('force-webrtc-ip-handling-policy', 'disable_non_proxied_udp')
  app.on('session-created', (session) => {
    requireEnterpriseDirectSession(session)
    installEnterpriseSessionRequestGuard(session)
    session.setSpellCheckerEnabled(false)
  })
}

export async function openEnterpriseExternalUrl(url: string): Promise<void> {
  if (!isEnterpriseEdition()) {
    await shell.openExternal(url)
    return
  }
  // OS settings links are resolved locally by the operating system.
  if (
    /^(?:ms-settings:(?:notifications|network-status)|x-apple\.systempreferences:[\w.#-]+)$/.test(
      url
    )
  ) {
    await shell.openExternal(url)
    return
  }
  throw new Error('External links are disabled in Orca Enterprise')
}
