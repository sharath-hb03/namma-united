import { useState } from 'react'
import { format, addDays, startOfToday, isBefore } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const today = startOfToday()
const MAX_ADVANCE_DAYS = 30

export default function DatePicker({ selected, onSelect }) {
  const [weekStart, setWeekStart] = useState(today)

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const prevWeek = () => {
    const prev = addDays(weekStart, -7)
    if (!isBefore(prev, today)) setWeekStart(prev)
    else setWeekStart(today)
  }

  const nextWeek = () => {
    const next = addDays(weekStart, 7)
    if (isBefore(next, addDays(today, MAX_ADVANCE_DAYS))) setWeekStart(next)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button onClick={prevWeek} className="p-1 rounded hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-5 h-5 text-gray-500" />
        </button>
        <span className="text-sm font-semibold text-gray-700">
          {format(weekStart, 'MMM yyyy')}
        </span>
        <button onClick={nextWeek} className="p-1 rounded hover:bg-gray-100 transition-colors">
          <ChevronRight className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const isPast = isBefore(day, today)
          const isTooFar = isBefore(addDays(today, MAX_ADVANCE_DAYS), day)
          const disabled = isPast || isTooFar
          const isSelected = selected && format(selected, 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')
          const isToday = format(day, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')

          return (
            <button
              key={day.toISOString()}
              disabled={disabled}
              onClick={() => !disabled && onSelect(day)}
              className={`
                flex flex-col items-center py-2 rounded-lg text-xs font-medium transition-all
                ${disabled
                  ? 'text-gray-300 cursor-not-allowed'
                  : isSelected
                    ? 'bg-green-600 text-white shadow-md'
                    : isToday
                      ? 'bg-green-50 text-green-700 border border-green-300 hover:bg-green-100'
                      : 'hover:bg-gray-100 text-gray-700'
                }
              `}
            >
              <span className="uppercase text-[10px] tracking-wide">{format(day, 'EEE')}</span>
              <span className="text-base font-bold">{format(day, 'd')}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
