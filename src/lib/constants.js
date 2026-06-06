// Turf opening hours: 06:00 – 22:00 (each slot = 1 hour)
export const SLOT_HOURS = [
  '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
  '12:00', '13:00', '14:00', '15:00', '16:00', '17:00',
  '18:00', '19:00', '20:00', '21:00',
]

// Price per hour in INR
export const PRICE_PER_HOUR = 700

// Refund policy thresholds (in hours before booking)
export const REFUND_POLICY = {
  FULL_REFUND_HOURS: 24,   // >= 24h before → 100% refund
  HALF_REFUND_HOURS: 12,   // >= 12h before → 50% refund
  // < 12h → no refund
}

export const TURF_NAME = 'Namma United'
export const TURF_ADDRESS = 'Bangalore, Karnataka'
export const TURF_PHONE = '+91 98765 43210'
export const TURF_EMAIL = 'nammaunited@gmail.com'
