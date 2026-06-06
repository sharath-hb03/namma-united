import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle, Calendar, Clock, IndianRupee, ArrowRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { getBookingById } from '../lib/supabase'

export default function BookingSuccess() {
  const { id } = useParams()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getBookingById(id)
      .then(setBooking)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-gray-500">
        <p>Booking not found.</p>
        <Link to="/" className="mt-4 text-green-600 underline">Go Home</Link>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-2xl shadow-lg max-w-md w-full p-8 text-center">
        <div className="flex justify-center mb-4">
          <CheckCircle className="w-16 h-16 text-green-500" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Booking Confirmed!</h1>
        <p className="text-gray-500 text-sm mb-6">
          You're all set! See you at the turf.
        </p>

        <div className="bg-green-50 rounded-xl p-4 text-left space-y-3 mb-6">
          <div className="flex items-center gap-3 text-sm text-gray-700">
            <Calendar className="w-5 h-5 text-green-600 shrink-0" />
            <span>{format(parseISO(booking.slot_date), 'EEEE, dd MMMM yyyy')}</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-700">
            <Clock className="w-5 h-5 text-green-600 shrink-0" />
            <span>{booking.slot_time} · {booking.duration_hours} hour{booking.duration_hours > 1 ? 's' : ''}</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-700">
            <IndianRupee className="w-5 h-5 text-green-600 shrink-0" />
            <span>₹{(booking.amount / 100).toLocaleString('en-IN')} paid</span>
          </div>
        </div>

        <p className="text-xs text-gray-400 mb-6">Booking ID: {booking.id}</p>

        <div className="flex flex-col gap-3">
          <Link
            to="/my-bookings"
            className="flex items-center justify-center gap-2 bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-colors"
          >
            View My Bookings <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/" className="text-sm text-gray-500 hover:text-gray-700 transition-colors">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
