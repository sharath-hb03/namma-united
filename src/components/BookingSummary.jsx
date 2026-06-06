import { format } from 'date-fns'
import { Calendar, Clock, Timer, IndianRupee } from 'lucide-react'
import { PRICE_PER_HOUR } from '../lib/constants'

export default function BookingSummary({ date, slot, duration }) {
  if (!date || !slot) return null
  const total = PRICE_PER_HOUR * duration

  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-2 text-sm">
      <h3 className="font-semibold text-green-800 mb-3">Booking Summary</h3>
      <div className="flex items-center gap-2 text-gray-700">
        <Calendar className="w-4 h-4 text-green-600" />
        <span>{format(date, 'EEEE, dd MMMM yyyy')}</span>
      </div>
      <div className="flex items-center gap-2 text-gray-700">
        <Clock className="w-4 h-4 text-green-600" />
        <span>{slot}</span>
      </div>
      <div className="flex items-center gap-2 text-gray-700">
        <Timer className="w-4 h-4 text-green-600" />
        <span>{duration} hour{duration > 1 ? 's' : ''}</span>
      </div>
      <div className="border-t border-green-200 pt-2 flex items-center gap-2 font-bold text-green-800">
        <IndianRupee className="w-4 h-4" />
        <span>{total.toLocaleString('en-IN')}</span>
        <span className="font-normal text-gray-500 text-xs">(₹{PRICE_PER_HOUR}/hr × {duration}hr)</span>
      </div>
    </div>
  )
}
