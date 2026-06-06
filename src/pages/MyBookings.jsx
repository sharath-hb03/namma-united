import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../hooks/useAuth'
import { supabase, getMyBookings } from '../lib/supabase'
import BookingCard from '../components/BookingCard'
import CancelModal from '../components/CancelModal'

export default function MyBookings() {
  const { user, loading: authLoading } = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    if (!user) { setLoading(false); return }
    getMyBookings(user.id)
      .then(setBookings)
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false))
  }, [user])

  const handleCancel = async (reason) => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      // Get the live JWT — server verifies this to confirm identity
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Not authenticated')

      const res = await fetch('/.netlify/functions/cancel-booking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          booking_id: cancelTarget.id,
          reason,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Cancellation failed')

      const refundMsg = data.refundAmount > 0
        ? ` Refund of ₹${(data.refundAmount / 100).toLocaleString('en-IN')} initiated.`
        : ' No refund applicable.'
      toast.success(`Booking cancelled.${refundMsg}`)

      setBookings((prev) =>
        prev.map((b) => b.id === cancelTarget.id ? data.booking : b)
      )
      setCancelTarget(null)
    } catch (err) {
      toast.error(err.message || 'Cancellation failed')
    } finally {
      setCancelling(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-gray-500 px-4">
        <p className="text-lg mb-4">Please log in to see your bookings.</p>
        <Link to="/login" className="bg-green-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-green-700 transition-colors">
          Login
        </Link>
      </div>
    )
  }

  // Pending bookings are transient (payment in-flight or orphaned) — exclude from display
  const displayBookings = bookings.filter(b => b.status !== 'pending')
  const upcoming = displayBookings.filter(b => b.status === 'confirmed' && new Date(`${b.slot_date}T${b.slot_time}`) >= new Date())
  const past = displayBookings.filter(b => !(b.status === 'confirmed' && new Date(`${b.slot_date}T${b.slot_time}`) >= new Date()))

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">My Bookings</h1>

        {displayBookings.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg mb-4">No bookings yet.</p>
            <Link to="/book" className="bg-green-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-green-700 transition-colors">
              Book a Slot
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {upcoming.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Upcoming</h2>
                <div className="space-y-3">
                  {upcoming.map(b => (
                    <BookingCard key={b.id} booking={b} onCancel={setCancelTarget} />
                  ))}
                </div>
              </div>
            )}
            {past.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Past / Cancelled</h2>
                <div className="space-y-3">
                  {past.map(b => (
                    <BookingCard key={b.id} booking={b} onCancel={setCancelTarget} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <CancelModal
        booking={cancelTarget}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
        loading={cancelling}
      />
    </div>
  )
}
