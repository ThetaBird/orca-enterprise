import { enableEnterpriseEdition } from './enterprise-edition'
import { installEnterpriseTcpPolicy } from './enterprise-tcp-policy'

if (process.versions.bun) {
  throw new Error('Orca Enterprise requires the Node.js runtime for network enforcement.')
}
enableEnterpriseEdition()
installEnterpriseTcpPolicy()
