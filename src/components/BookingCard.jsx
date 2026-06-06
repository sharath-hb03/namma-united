import { format, parseISO } from 'date-fns'
import { Calendar, Clock, IndianRupee, AlertCircle, CheckCircle, XCircle, RefreshCw } from 'lucide-react'

const statusConfig = {
  pending:   { label: 'Pending',   color: 'yellow', Icon: AlertCircle },
  confirmed: { label: 'Confirmed', color: 'green',  Icon: CheckCircle },
  cancelled: { label: 'Cancelled', color: 'gray',   Icon: XCircle     },
  refunded:  { label: 'Refunded',  color: 'blue',   Icon: RefreshCw   },
}

const colorMap = {
  yellow: 'bg-yellow-100 text-yellow-700',
  green:  'bg-green-100 text-green-700',
  gray:   'bg-gray-100 text-gray-500',
  blue:   'bg-blue-100 text-blue-700',
}

export default function BookingCard({ booking, onCancel }) {
  const cfg = statusConfig[booking.status] || statusConfig.pending
  const { Icon } = cfg

  const slotDate = parseISO(booking.slot_date)
  const slotDateTime = new Date(`${booking.slot_date}T${booking.slot_time}:00`)
  const now = new Date()
  const hoursUntil = (slotDateTime - now) / (1000 * 60 * 60)

  const canCancel = booking.status === 'confirmed' && hoursUntil > 0

  // Compute expected refund label for UX
  let refundLabel = ''
  if (canCancel) {
    if (hoursUntil >= 24) refundLabel = 'Full refund eligible'
    else if (hoursUntil >= 12) refundLabel = '50% refund eligible'
    else refundLabel = 'No refund (< 12h)'
  }

  return (
    <div className="bg-white rounded-xl shadow border border-gray-100 p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Calendar className="w-4 h-4" />
            {format(slotDate, 'EEE, dd MMM yyyy')}
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="w-4 h-4" />
            {booking.slot_time} · {booking.duration_hours} hr{booking.duration_hours > 1 ? 's' : ''}
          </div>
        </div>
        <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${colorMap[cfg.color]}`}>
          <Icon className="w-3 h-3" />
          {cfg.label}
        </span>
      </div>

      <div className="flex items-center gap-1 text-sm font-semibold text-gray-700">
        <IndianRupee className="w-4 h-4 text-green-600" />
        {(booking.amount / 100).toLocaleString('en-IN')} paid
        {booking.refund_amount > 0 && (
          <span className="text-blue-600 font-normal ml-2">
            · ₹{(booking.refund_amount / 100).toLocaleString('en-IN')} refunded
          </span>
        )}
      </div>

      {booking.cashfree_payment_id && (
        <p className="text-xs text-gray-400">Payment: {booking.cashfree_payment_id}</p>
      )}

      {canCancel && (
        <div>
          {refundLabel && (
            <p className={`text-xs mb-2 ${hoursUntil >= 24 ? 'text-green-600' : hoursUntil >= 12 ? 'text-yellow-600' : 'text-red-500'}`}>
              ⓘ {refundLabel}
            </p>
          )}
          <button
            onClick={() => onCancel(booking)}
            className="w-full py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            Cancel Booking
          </button>
        </div>
      )}

      {booking.cancellation_reason && (
        <p className="text-xs text-gray-400 italic">"{booking.cancellation_reason}"</p>
      )}
    </div>
  )
}
