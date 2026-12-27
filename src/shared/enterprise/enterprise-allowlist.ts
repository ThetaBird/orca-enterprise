import { enterpriseBuildApprovals } from '../enterprise-build-approvals'

const providers = new Set<string>(enterpriseBuildApprovals.providers)
const frameworks = new Set<string>(enterpriseBuildApprovals.frameworks)

export function isEnterpriseProviderApproved(id: string): boolean {
  return providers.has(id)
}

export function hasEnterpriseProviderApprovals(): boolean {
  return providers.size > 0
}

export function assertEnterpriseProviderApproved(id: string): void {
  if (!isEnterpriseProviderApproved(id)) {
    throw new Error('This provider account is not approved for this enterprise build.')
  }
}

export function isEnterpriseFrameworkApproved(id: string): boolean {
  return frameworks.has(id)
}

export function assertEnterpriseFrameworkApproved(id: string): void {
  if (!isEnterpriseFrameworkApproved(id)) {
    throw new Error('This agent framework is not approved for this enterprise build.')
  }
}
