import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { isEnterpriseEdition } from '../../../shared/enterprise/enterprise-edition'
import { createEnterpriseGatewaySettingsStore } from '../../network/enterprise/enterprise-gateway-settings-store'
import { isTrustedUIRenderer } from '../ui'

function assertGatewaySettingsSender(event: IpcMainInvokeEvent): void {
  if (event.senderFrame !== event.sender.mainFrame || !isTrustedUIRenderer(event.sender)) {
    throw new Error('Enterprise gateway settings are available in the main Orca window.')
  }
}

export async function initializeEnterpriseGatewaySettings(profileDirectory: string): Promise<void> {
  if (!isEnterpriseEdition()) {
    return
  }
  const store = createEnterpriseGatewaySettingsStore(profileDirectory)
  await store.load()
  ipcMain.handle('enterpriseGateway:read', (event) => {
    assertGatewaySettingsSender(event)
    return store.read()
  })
  ipcMain.handle('enterpriseGateway:save', (event, input: unknown) => {
    assertGatewaySettingsSender(event)
    return store.save(input)
  })
}
