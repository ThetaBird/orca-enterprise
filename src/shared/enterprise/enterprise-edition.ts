let enabled = false

/** Called synchronously by the enterprise executable entry points before starting services. */
export function enableEnterpriseEdition(): void {
  enabled = true
}

export function isEnterpriseEdition(): boolean {
  return enabled
}
