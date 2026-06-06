import { Trophy, MapPin, Phone, Mail } from 'lucide-react'
import { TURF_NAME, TURF_ADDRESS, TURF_PHONE, TURF_EMAIL } from '../lib/constants'

export default function Footer() {
  return (
    <footer className="bg-green-900 text-green-100 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2 font-bold text-xl mb-3">
            <Trophy className="w-5 h-5 text-yellow-400" />
            {TURF_NAME}
          </div>
          <p className="text-green-300 text-sm">Your go-to destination for football. Book your turf and play!</p>
        </div>

        <div>
          <h3 className="font-semibold mb-3 text-white">Contact</h3>
          <div className="space-y-2 text-sm text-green-300">
            <div className="flex items-center gap-2"><MapPin className="w-4 h-4" />{TURF_ADDRESS}</div>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4" />{TURF_PHONE}</div>
            <div className="flex items-center gap-2"><Mail className="w-4 h-4" />{TURF_EMAIL}</div>
          </div>
        </div>

        <div>
          <h3 className="font-semibold mb-3 text-white">Refund Policy</h3>
          <ul className="text-sm text-green-300 space-y-1">
            <li>✅ 24+ hours before → Full refund</li>
            <li>⚠️ 12–24 hours before → 50% refund</li>
            <li>❌ Less than 12 hours → No refund</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-green-700 text-center text-xs text-green-400 py-4">
        © {new Date().getFullYear()} {TURF_NAME}. All rights reserved.
      </div>
    </footer>
  )
}
