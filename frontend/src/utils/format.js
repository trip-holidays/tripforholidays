// Format a number as Indian Rupees.
export const formatINR = (value) => {
  const n = Number(value)
  if (Number.isNaN(n)) return '₹0'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)
}

// Normalize DRF responses that may be paginated ({results}) or plain arrays.
export const asRows = (data) => data?.results || data || []
