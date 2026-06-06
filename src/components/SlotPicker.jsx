import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { getBookedSlots } from '../lib/supabase'
import { SLOT_HOURS, PRICE_PER_HOUR } from '../lib/constants'

export default function SlotPicker({ date, selectedSlot, onSelect }) {
  const [bookedSlots, setBookedSlots] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!date) return
    setLoading(true)
    setError(null)
    getBookedSlots(format(date, 'yyyy-MM-dd'))
      .then(setBookedSlots)
      .catch(() => setError('Failed to load availability. Please refresh.'))
      .finally(() => setLoading(false))
  }, [date])

  // Build a set of unavailable slot hours
  const unavailableHours = new Set()
  for (const { slot_time, duration_hours } of bookedSlots) {
    const startIdx = SLOT_HOURS.indexOf(slot_time)
    if (startIdx === -1) continue
    for (let i = 0; i < duration_hours; i++) {
      if (SLOT_HOURS[startIdx + i]) unavailableHours.add(SLOT_HOURS[startIdx + i])
    }
  }

  if (!date) {
    return <p className="text-gray-400 text-sm">Please select a date first.</p>
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600 flex items-center gap-2">
        <span>⚠️</span> {error}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="grid grid-cols-4 gap-2">
        {SLOT_HOURS.map(h => (
          <div key={h} className="h-10 bg-gray-100 rounded animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div>
      <p className="text-sm text-gray-500 mb-3">
        Slots for <span className="font-semibold text-green-700">{format(date, 'EEE, dd MMM yyyy')}</span>
        {' '}· ₹{PRICE_PER_HOUR}/hr
      </p>
      <div className="grid grid-cols-4 gap-2">
        {SLOT_HOURS.map((hour) => {
          const isBooked = unavailableHours.has(hour)
          const isSelected = selectedSlot === hour
          return (
            <button
              key={hour}
              disabled={isBooked}
              onClick={() => !isBooked && onSelect(hour)}
              className={`
                py-2 px-1 rounded-lg text-sm font-medium border transition-all
                ${isBooked
                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed line-through'
                  : isSelected
                    ? 'bg-green-600 text-white border-green-600 shadow-md scale-105'
                    : 'bg-white text-gray-700 border-gray-300 hover:border-green-500 hover:text-green-700'
                }
              `}
            >
              {hour}
            </button>
          )
        })}
      </div>
      <div className="flex gap-4 mt-4 text-xs text-gray-500">
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-600 inline-block" />Selected</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-100 border inline-block" />Booked</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-white border border-gray-300 inline-block" />Available</span>
      </div>
    </div>
  )
}
