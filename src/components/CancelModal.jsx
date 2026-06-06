import { useState } from 'react'
import { X, AlertTriangle } from 'lucide-react'
import { format, parseISO } from 'date-fns'

export default function CancelModal({ booking, onConfirm, onClose, loading }) {
  const [reason, setReason] = useState('')

  if (!booking) return null

  const slotDateTime = new Date(`${booking.slot_date}T${booking.slot_time}:00`)
  const hoursUntil = (slotDateTime - new Date()) / (1000 * 60 * 60)

  let refundPercent = 0
  let refundMessage = ''
  if (hoursUntil >= 24) {
    refundPercent = 100
    refundMessage = 'You are eligible for a full refund.'
  } else if (hoursUntil >= 12) {
    refundPercent = 50
    refundMessage = 'You are eligible for a 50% refund.'
  } else {
    refundMessage = 'No refund (booking is less than 12 hours away).'
  }

  const refundAmount = Math.floor((booking.amount * refundPercent) / 100)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-red-600 font-semibold">
            <AlertTriangle className="w-5 h-5" />
            Cancel Booking
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-gray-50 rounded-lg p-3 mb-4 text-sm text-gray-700">
          <p><span className="font-medium">Date:</span> {format(parseISO(booking.slot_date), 'dd MMM yyyy')}</p>
          <p><span className="font-medium">Time:</span> {booking.slot_time}</p>
          <p><span className="font-medium">Amount Paid:</span> ₹{(booking.amount / 100).toLocaleString('en-IN')}</p>
        </div>

        <div className={`rounded-lg p-3 mb-4 text-sm ${refundPercent === 100 ? 'bg-green-50 text-green-700' : refundPercent === 50 ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-600'}`}>
          <p className="font-medium">{refundMessage}</p>
          {refundAmount > 0 && (
            <p className="mt-1">Refund amount: <span className="font-bold">₹{(refundAmount / 100).toLocaleString('en-IN')}</span></p>
          )}
        </div>

        <label className="block text-sm text-gray-600 mb-1">Reason (optional)</label>
        <textarea
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why are you cancelling?"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 mb-4"
        />

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Keep Booking
          </button>
          <button
            onClick={() => onConfirm(reason)}
            disabled={loading}
            className="flex-1 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60"
          >
            {loading ? 'Cancelling...' : 'Confirm Cancel'}
          </button>
        </div>
      </div>
    </div>
  )
}
