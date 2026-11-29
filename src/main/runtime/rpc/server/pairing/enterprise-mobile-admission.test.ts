import { describe, expect, it, vi } from 'vitest'
import * as edition from '../../../../../shared/enterprise/enterprise-edition'
import {
  findPrincipalDevice,
  findTokenDevice,
  lookupDeviceKeyRow,
  type DeviceEntry
} from './device-entry'

describe('enterprise device admission', () => {
  it('refuses saved mobile bearer and keyed credentials while preserving runtime access', () => {
    const mobile: DeviceEntry = {
      deviceId: 'phone',
      name: 'Phone',
      scope: 'mobile',
      token: 'phone-secret',
      pairedAt: 1,
      lastSeenAt: 1
    }
    const keyed: DeviceEntry = {
      ...mobile,
      deviceId: 'keyed-phone',
      token: undefined,
      credentialKind: 'device-key',
      devicePublicKeyB64: 'phone-key'
    }
    const runtime: DeviceEntry = {
      ...mobile,
      deviceId: 'local-runtime',
      scope: 'runtime',
      token: 'runtime-secret'
    }
    const devices = [mobile, keyed, runtime]
    expect(findTokenDevice(devices, 'phone-secret')).toEqual(mobile)
    expect(lookupDeviceKeyRow(keyed, devices).kind).toBe('found')
    const enterprise = vi.spyOn(edition, 'isEnterpriseEdition').mockReturnValue(true)
    try {
      expect(findTokenDevice(devices, 'phone-secret')).toBeNull()
      expect(lookupDeviceKeyRow(keyed, devices).kind).toBe('refused')
      expect(
        findPrincipalDevice(devices, {
          deviceId: 'phone',
          credentialRevision: 0,
          deviceToken: 'phone-secret'
        })
      ).toBeNull()
      expect(
        findPrincipalDevice(devices, {
          deviceId: 'keyed-phone',
          credentialRevision: 0
        })
      ).toBeNull()
      expect(findTokenDevice(devices, 'runtime-secret')).toEqual(runtime)
    } finally {
      enterprise.mockRestore()
    }
  })
})
