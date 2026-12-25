// Payment accounts the school shows to parents (JazzCash / Easypaisa / bank). Stored in the settings row `config`.
export const accountsOf = (db) => {
  const c = (db.settings || []).find((x) => x.id === 'config')
  return Array.isArray(c?.payAccounts) ? c.payAccounts.filter((a) => a && a.number) : []
}
export const METHODS = ['JazzCash', 'Easypaisa', 'Bank Transfer', 'Other']
