import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { Lock, Unlock, Ban, User, RefreshCw } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { getAdminBookingsForDate, getBlockedSlotsForDate } from '../lib/supabase'
import DatePicker from '../components/DatePicker'
import { SLOT_HOURS } from '../lib/constants'

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL

export default function Admin() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [date, setDate] = useState(new Date())
  const [customerBookings, setCustomerBookings] = useState([])
  const [blockedSlots, setBlockedSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [actionLoading, setActionLoading] = useState(null) // slot_time being actioned
  const [blockReason, setBlockReason] = useState('')
  const [reasonTarget, setReasonTarget] = useState(null) // slot_time awaiting reason input

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) navigate('/login', { replace: true })
    if (!authLoading && user && user.email !== ADMIN_EMAIL) navigate('/', { replace: true })
  }, [user, authLoading, navigate])

  const loadSlots = useCallback(async () => {
    if (!date) return
    setLoadingSlots(true)
    try {
      const dateStr = format(date, 'yyyy-MM-dd')
      const [bookings, blocks] = await Promise.all([
        getAdminBookingsForDate(dateStr),
        getBlockedSlotsForDate(dateStr),
      ])
      setCustomerBookings(bookings)
      setBlockedSlots(blocks)
    } catch (err) {
      toast.error('Failed to load slots')
    } finally {
      setLoadingSlots(false)
    }
  }, [date])

  useEffect(() => { loadSlots() }, [loadSlots])

  // Build lookup maps for quick access
  const bookedHours = new Set()
  for (const { slot_time, duration_hours } of customerBookings) {
    const startIdx = SLOT_HOURS.indexOf(slot_time)
    for (let i = 0; i < duration_hours; i++) {
      if (SLOT_HOURS[startIdx + i]) bookedHours.add(SLOT_HOURS[startIdx + i])
    }
  }

  // Map from slot_time → blocked_slot record
  const blockedMap = {}
  for (const block of blockedSlots) {
    const startIdx = SLOT_HOURS.indexOf(block.slot_time)
    for (let i = 0; i < block.duration_hours; i++) {
      if (SLOT_HOURS[startIdx + i]) blockedMap[SLOT_HOURS[startIdx + i]] = block
    }
  }

  // Find who booked a given hour (for tooltip)
  const bookerForHour = (hour) => {
    const startIdx = SLOT_HOURS.indexOf(hour)
    return customerBookings.find(({ slot_time, duration_hours }) => {
      const si = SLOT_HOURS.indexOf(slot_time)
      return startIdx >= si && startIdx < si + duration_hours
    })
  }

  const getToken = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token
  }

  const handleBlock = async (slotTime, reason) => {
    setActionLoading(slotTime)
    setReasonTarget(null)
    try {
      const token = await getToken()
      const res = await fetch('/.netlify/functions/admin-block-slot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'block',
          slot_date: format(date, 'yyyy-MM-dd'),
          slot_time: slotTime,
          duration_hours: 1,
          reason: reason || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(`${slotTime} blocked`)
      await loadSlots()
    } catch (err) {
      toast.error(err.message || 'Failed to block slot')
    } finally {
      setActionLoading(null)
      setBlockReason('')
    }
  }

  const handleUnblock = async (slotTime) => {
    const block = blockedMap[slotTime]
    if (!block) return
    setActionLoading(slotTime)
    try {
      const token = await getToken()
      const res = await fetch('/.netlify/functions/admin-block-slot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'unblock', block_id: block.id }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(`${slotTime} unblocked`)
      await loadSlots()
    } catch (err) {
      toast.error(err.message || 'Failed to unblock')
    } finally {
      setActionLoading(null)
    }
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Admin — Slot Manager</h1>
            <p className="text-sm text-gray-500 mt-0.5">Block or unblock slots for any date</p>
          </div>
          <button
            onClick={loadSlots}
            disabled={loadingSlots}
            className="flex items-center gap-1.5 text-sm text-green-700 border border-green-300 px-3 py-1.5 rounded-lg hover:bg-green-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingSlots ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Date picker */}
        <div className="bg-white rounded-2xl shadow p-5 mb-5">
          <h2 className="font-semibold text-gray-700 mb-3">Select Date</h2>
          <DatePicker selected={date} onSelect={(d) => { setDate(d); setReasonTarget(null) }} />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs text-gray-500 mb-3 px-1">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-green-100 border border-green-300 inline-block" />Available</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-100 border border-blue-300 inline-block" />Booked by customer</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-100 border border-red-300 inline-block" />Blocked by admin</span>
        </div>

        {/* Slot grid */}
        <div className="bg-white rounded-2xl shadow p-5">
          <h2 className="font-semibold text-gray-700 mb-4">
            Slots for <span className="text-green-700">{format(date, 'EEE, dd MMM yyyy')}</span>
          </h2>

          {loadingSlots ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {SLOT_HOURS.map(h => <div key={h} className="h-16 rounded-xl bg-gray-100 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {SLOT_HOURS.map((hour) => {
                const isBooked = bookedHours.has(hour)
                const isBlocked = !!blockedMap[hour]
                const isActioning = actionLoading === hour
                const booker = isBooked ? bookerForHour(hour) : null
                const blockRecord = blockedMap[hour]

                return (
                  <div key={hour} className={`
                    flex items-center justify-between rounded-xl px-4 py-3 border transition-colors
                    ${isBooked  ? 'bg-blue-50 border-blue-200'
                    : isBlocked ? 'bg-red-50 border-red-200'
                    :              'bg-green-50 border-green-200'}
                  `}>
                    {/* Slot info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-800 text-sm w-12">{hour}</span>
                        {isBooked && (
                          <span className="flex items-center gap-1 text-xs text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                            <User className="w-3 h-3" />
                            {booker?.guest_name || 'Customer'}
                            {booker?.guest_phone ? ` · ${booker.guest_phone}` : ''}
                          </span>
                        )}
                        {isBlocked && (
                          <span className="flex items-center gap-1 text-xs text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                            <Ban className="w-3 h-3" />
                            {blockRecord?.reason || 'Blocked by admin'}
                          </span>
                        )}
                      </div>

                      {/* Inline reason input for blocking */}
                      {reasonTarget === hour && !isBooked && !isBlocked && (
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            value={blockReason}
                            onChange={(e) => setBlockReason(e.target.value)}
                            placeholder="Reason (optional)"
                            className="flex-1 border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-red-400"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleBlock(hour, blockReason)
                              if (e.key === 'Escape') { setReasonTarget(null); setBlockReason('') }
                            }}
                            autoFocus
                          />
                          <button
                            onClick={() => handleBlock(hour, blockReason)}
                            className="text-xs bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700"
                          >
                            Block
                          </button>
                          <button
                            onClick={() => { setReasonTarget(null); setBlockReason('') }}
                            className="text-xs text-gray-500 hover:text-gray-700 px-1"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Action button */}
                    <div className="ml-3 shrink-0">
                      {isBooked ? (
                        <span className="text-xs text-blue-500 font-medium">Booked</span>
                      ) : isBlocked ? (
                        <button
                          onClick={() => handleUnblock(hour)}
                          disabled={isActioning}
                          className="flex items-center gap-1 text-xs text-green-700 border border-green-300 px-3 py-1.5 rounded-lg hover:bg-green-50 transition-colors disabled:opacity-50"
                        >
                          {isActioning
                            ? <span className="animate-spin border border-green-600 border-t-transparent rounded-full w-3 h-3" />
                            : <Unlock className="w-3 h-3" />
                          }
                          Unblock
                        </button>
                      ) : (
                        <button
                          onClick={() => { setReasonTarget(hour); setBlockReason('') }}
                          disabled={isActioning}
                          className="flex items-center gap-1 text-xs text-red-600 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                        >
                          {isActioning
                            ? <span className="animate-spin border border-red-400 border-t-transparent rounded-full w-3 h-3" />
                            : <Lock className="w-3 h-3" />
                          }
                          Block
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mt-5">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-green-700">
              {SLOT_HOURS.length - bookedHours.size - Object.keys(blockedMap).length}
            </div>
            <div className="text-xs text-green-600 mt-0.5">Available</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-blue-700">{bookedHours.size}</div>
            <div className="text-xs text-blue-600 mt-0.5">Booked</div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-red-700">{Object.keys(blockedMap).length}</div>
            <div className="text-xs text-red-600 mt-0.5">Blocked</div>
          </div>
        </div>
      </div>
    </div>
  )
}
