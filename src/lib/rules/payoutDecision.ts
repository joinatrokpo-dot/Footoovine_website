export type BuyerReturnChoice = 'ok' | 'issue' | 'not_received'

// 'release' pays the seller now, 'hold' suspends the payout for the team, 'wait' does nothing yet.
export function decidePayout(o: {
  buyerReturnChoice?: BuyerReturnChoice | null
  openClaims: number
  openAlerts: number
  deadlinePassed: boolean
  payoutDone: boolean
}): 'release' | 'hold' | 'wait' {
  if (o.payoutDone) return 'wait' // never pay twice
  if (o.openClaims > 0 || o.openAlerts > 0) return 'hold'
  if (o.buyerReturnChoice === 'issue' || o.buyerReturnChoice === 'not_received') return 'hold'
  if (o.buyerReturnChoice === 'ok' || o.deadlinePassed) return 'release'
  return 'wait'
}
