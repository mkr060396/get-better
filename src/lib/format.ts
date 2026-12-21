// -----------------------------------------------------------------------------
// Number formatting for the dashboard
// -----------------------------------------------------------------------------

// Created once and reused: building a formatter is the slow part, using it is fast.
const oneDecimal = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })

/** At most one decimal: 6.4285 -> "6.4", 7 -> "7". Nothing logged -> "–". */
export function formatNumber(value: number | null): string {
  return value === null ? '–' : oneDecimal.format(value)
}
