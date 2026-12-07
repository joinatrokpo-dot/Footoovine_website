// Commission is taken on the article price only; delivery fees go to the courier, never in this split.
export function calculateCommissionSplit(priceFcfa: number, commissionRatePercent: number) {
  const commissionFcfa = Math.round((priceFcfa * commissionRatePercent) / 100)
  const sellerShareFcfa = Math.max(0, priceFcfa - commissionFcfa)
  return {
    commissionFcfa,
    sellerShareFcfa,
    sellerRatePercent: Math.max(0, 100 - commissionRatePercent),
  }
}
