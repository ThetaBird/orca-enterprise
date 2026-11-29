import { ipcRenderer } from 'electron'
import type { EnterpriseGatewaySettingsApi } from '../../../shared/enterprise/enterprise-gateway-settings'

export const enterpriseGatewayApi: EnterpriseGatewaySettingsApi = {
  read: () => ipcRenderer.invoke('enterpriseGateway:read'),
  save: (input) => ipcRenderer.invoke('enterpriseGateway:save', input)
}
