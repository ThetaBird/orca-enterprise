import { Socket, type SocketConnectOpts } from 'node:net'
import { isEnterpriseLoopbackHost } from '../../../shared/enterprise/enterprise-local-host'

function localSocketPath(path: string): boolean {
  return process.platform !== 'win32' || /^\\\\[.?]\\pipe\\/i.test(path)
}

function localConnectOptions(input: readonly unknown[]): SocketConnectOpts | null {
  const [first, second] = input
  const options = first && typeof first === 'object' ? first : {}
  const path =
    'path' in options
      ? options.path
      : typeof first === 'string' && !(Number(first) >= 0)
        ? first
        : undefined
  if (path) {
    return typeof path === 'string' && localSocketPath(path) ? { ...options, path } : null
  }
  const host = 'host' in options ? options.host : typeof second === 'string' ? second : undefined
  if (
    host !== undefined &&
    host !== '' &&
    (typeof host !== 'string' || !isEnterpriseLoopbackHost(host))
  ) {
    return null
  }
  const port = 'port' in options ? options.port : first
  // Match the native overload's support for numeric port strings.
  const number = typeof port === 'string' ? Number(port) : port
  if (typeof number !== 'number') {
    throw new TypeError('A TCP port is required')
  }
  const usePinnedAddress = !host || host === 'localhost'
  // Pinning an address must not bypass a caller's own guarded DNS lookup.
  if (usePinnedAddress && 'lookup' in options && options.lookup !== undefined) {
    return null
  }
  const loopback = 'family' in options && options.family === 6 ? '::1' : '127.0.0.1'
  return {
    ...options,
    port: number,
    // Use IP literals so name resolution cannot route localhost off-machine.
    host: usePinnedAddress ? loopback : host === '[::1]' ? '::1' : host
  }
}

let installed = false

/** Covers Node HTTP, TLS, fetch and WebSocket in the application process. */
export function installEnterpriseTcpPolicy(): void {
  if (installed) {
    return
  }
  installed = true
  const connect: (this: Socket, options: SocketConnectOpts, callback?: () => void) => Socket =
    Socket.prototype.connect
  Socket.prototype.connect = function (this: Socket, ...args: unknown[]): Socket {
    // Node's connect() calls the socket with a normalized tuple. Callers can also use the socket directly.
    const input: readonly unknown[] = Array.isArray(args[0]) ? args[0] : args
    const options = localConnectOptions(input)
    if (options) {
      const callback = input.find((value): value is () => void => typeof value === 'function')
      return connect.call(this, options, callback)
    }
    const error = Object.assign(new Error('External connections are disabled in Orca Enterprise'), {
      code: 'ERR_ORCA_ENTERPRISE_EGRESS'
    })
    process.nextTick(() => this.destroy(error))
    return this
  }
}
