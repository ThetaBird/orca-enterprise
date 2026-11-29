export type EnterpriseGatewaySettings = {
  url: string
  model: string
  models: string
  claudeUrl: string
  claudeModel: string
  claudeModels: string
}

export type EnterpriseGatewaySettingsInput = EnterpriseGatewaySettings & { apiKey?: string }

export type EnterpriseGatewaySettingsStatus = {
  settings: EnterpriseGatewaySettings | null
  hasToken: boolean
  managedByEnvironment: boolean
  needsReplacement?: true
}

export type EnterpriseGatewaySettingsApi = {
  read(): Promise<EnterpriseGatewaySettingsStatus>
  save(input: EnterpriseGatewaySettingsInput): Promise<EnterpriseGatewaySettingsStatus>
}
