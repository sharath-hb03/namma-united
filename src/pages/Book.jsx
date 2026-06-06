import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { useAuth } from '../hooks/useAuth'
import DatePicker from '../components/DatePicker'
import SlotPicker from '../components/SlotPicker'
import BookingSummary from '../components/BookingSummary'
import { supabase, createBooking, upsertProfile, getProfile } from '../lib/supabase'
import { PRICE_PER_HOUR } from '../lib/constants'

const CASHFREE_MODE = import.meta.env.VITE_CASHFREE_MODE || 'sandbox'

export default function Book() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  // Redirect to login if not authenticated, come back here after
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=/book', { replace: true })
    }
  }, [user, authLoading, navigate])

  const [date, setDate] = useState(null)
  const [slot, setSlot] = useState(null)
  const [duration, setDuration] = useState(1)
  const [form, setForm] = useState({ name: '', phone: '', email: '' })
  const [step, setStep] = useState(1) // 1=date/slot, 2=details, 3=pay
  const [loading, setLoading] = useState(false)
  const [profileLoading, setProfileLoading] = useState(false)

  // Show spinner while checking auth
  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  const handleDateSelect = (d) => {
    setDate(d)
    setSlot(null)
  }

  const handleProceedToDetails = () => {
    if (!date || !slot) {
      toast.error('Please select a date and time slot.')
      return
    }
    // Fetch profile first so the form is pre-filled before the user sees it
    setProfileLoading(true)
    getProfile(user.id)
      .then((profile) => {
        setForm({
          name: profile?.full_name || user.user_metadata?.full_name || '',
          phone: profile?.phone || '',
          email: user.email || '',
        })
      })
      .catch(() => {
        setForm({
          name: user.user_metadata?.full_name || '',
          phone: '',
          email: user.email || '',
        })
      })
      .finally(() => {
        setProfileLoading(false)
        setStep(2)
      })
  }

  const handleProceedToPayment = () => {
    if (!form.name.trim()) { toast.error('Please enter your name.'); return }
    if (!/^[6-9]\d{9}$/.test(form.phone)) { toast.error('Please enter a valid 10-digit mobile number.'); return }
    setStep(3)
  }

  const deletePendingBooking = async (bookingId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      await fetch('/.netlify/functions/delete-pending-booking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ booking_id: bookingId }),
      })
    } catch (e) {
      console.error('Could not clean up pending booking:', e)
    }
  }

  const handlePayment = async () => {
    setLoading(true)
    try {
      const amount = PRICE_PER_HOUR * duration * 100 // convert to paise

      // 1. Create booking record (status: pending)
      const booking = await createBooking({
        user_id: user.id,
        guest_name: form.name,
        guest_phone: form.phone,
        guest_email: form.email,
        slot_date: format(date, 'yyyy-MM-dd'),
        slot_time: slot,
        duration_hours: duration,
        amount,
        status: 'pending',
      })

      // 2. Create Cashfree order via Netlify function
      const orderRes = await fetch('/.netlify/functions/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: booking.id,
          customerName: form.name,
          customerEmail: form.email,
          customerPhone: form.phone,
        }),
      })

      if (!orderRes.ok) throw new Error('Failed to create payment order')
      const { paymentSessionId, orderId } = await orderRes.json()

      // 3. Open Cashfree checkout in a modal
      const cashfree = window.Cashfree({ mode: CASHFREE_MODE })
      const result = await cashfree.checkout({
        paymentSessionId,
        redirectTarget: '_modal',
      })

      // User closed the modal or the payment errored before completing
      if (result && result.error && !result.paymentDetails) {
        await deletePendingBooking(booking.id)
        setLoading(false)
        toast('Payment cancelled.')
        return
      }

      // 4. Verify payment server-side (order status is authoritative)
      try {
        const verifyRes = await fetch('/.netlify/functions/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: orderId,
            booking_id: booking.id,
          }),
        })

        if (!verifyRes.ok) throw new Error('Payment verification failed')

        // Save phone to profile so it pre-fills on next booking
        await upsertProfile(user.id, { full_name: form.name, phone: form.phone })

        toast.success('Booking confirmed! Check your email.')
        navigate(`/booking-success/${booking.id}`)
      } catch (err) {
        // Verification failed — clean up the pending booking so the slot frees up
        await deletePendingBooking(booking.id)
        toast.error('Payment verification failed. Contact support.')
        console.error(err)
        setLoading(false)
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Book a Slot</h1>
        <p className="text-gray-500 mb-6 text-sm">Select your preferred date and time at Namma United.</p>

        {/* Step indicators */}
        <div className="flex items-center gap-2 mb-8">
          {['Date & Slot', 'Your Details', 'Payment'].map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${step > i + 1 ? 'bg-green-600 text-white' : step === i + 1 ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-400'}`}>
                {step > i + 1 ? '✓' : i + 1}
              </div>
              <span className={`text-xs font-medium ${step === i + 1 ? 'text-green-700' : 'text-gray-400'}`}>{label}</span>
              {i < 2 && <div className="w-8 h-0.5 bg-gray-200 mx-1" />}
            </div>
          ))}
        </div>

        {/* Step 1: Date & Slot */}
        {step === 1 && (
          <div className="bg-white rounded-2xl shadow p-6 space-y-6">
            <div>
              <h2 className="font-semibold text-gray-700 mb-3">Select Date</h2>
              <DatePicker selected={date} onSelect={handleDateSelect} />
            </div>
            <div>
              <h2 className="font-semibold text-gray-700 mb-3">Select Time Slot</h2>
              <SlotPicker date={date} selectedSlot={slot} onSelect={setSlot} />
            </div>
            {slot && (
              <div>
                <h2 className="font-semibold text-gray-700 mb-2">Duration</h2>
                <div className="flex gap-2">
                  {[1, 2, 3].map((h) => (
                    <button
                      key={h}
                      onClick={() => setDuration(h)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${duration === h ? 'bg-green-600 text-white border-green-600' : 'border-gray-300 text-gray-600 hover:border-green-400'}`}
                    >
                      {h} hr{h > 1 ? 's' : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <BookingSummary date={date} slot={slot} duration={duration} />
            <button
              onClick={handleProceedToDetails}
              disabled={profileLoading}
              className="w-full py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {profileLoading
                ? <><span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />Loading...</>
                : 'Continue'
              }
            </button>
          </div>
        )}

        {/* Step 2: Contact Details */}
        {step === 2 && (
          <div className="bg-white rounded-2xl shadow p-6 space-y-4">
            <BookingSummary date={date} slot={slot} duration={duration} />
            <h2 className="font-semibold text-gray-700">Your Details</h2>

            <div>
              <label className="text-sm text-gray-600 block mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Rahul Kumar"
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600 block mb-1">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 select-none">+91</span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
                  placeholder="9876543210"
                  className="w-full border border-gray-300 rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">10-digit Indian mobile number</p>
            </div>

            <div>
              <label className="text-sm text-gray-600 block mb-1">Email</label>
              <input
                type="email"
                readOnly
                value={form.email}
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
              />
              <p className="text-xs text-gray-400 mt-1">Linked to your account</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setStep(1)} className="flex-1 py-3 border border-gray-300 rounded-xl text-sm text-gray-600 hover:bg-gray-50">
                Back
              </button>
              <button onClick={handleProceedToPayment} className="flex-1 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-colors">
                Proceed to Pay
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Payment */}
        {step === 3 && (
          <div className="bg-white rounded-2xl shadow p-6 space-y-4">
            <BookingSummary date={date} slot={slot} duration={duration} />
            <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 space-y-1">
              <p><span className="font-medium">Name:</span> {form.name}</p>
              <p><span className="font-medium">Phone:</span> {form.phone}</p>
              <p><span className="font-medium">Email:</span> {form.email}</p>
            </div>
            <div className="bg-blue-50 text-blue-700 rounded-xl p-3 text-xs">
              Payment is secured by Cashfree. Your card details are never stored.
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStep(2)} disabled={loading} className="flex-1 py-3 border border-gray-300 rounded-xl text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50">
                Back
              </button>
              <button
                onClick={handlePayment}
                disabled={loading}
                className="flex-1 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <><span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4" />Processing...</>
                ) : (
                  `Pay ₹${(PRICE_PER_HOUR * duration).toLocaleString('en-IN')}`
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
