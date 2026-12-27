function assertEnterpriseNodePackaging(runtime) {
  if (runtime !== 'node') {
    throw new Error(
      'Orca Enterprise requires the Node.js runtime for outbound network enforcement.'
    )
  }
}

module.exports = { assertEnterpriseNodePackaging }
