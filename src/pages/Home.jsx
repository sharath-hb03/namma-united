import { Link } from 'react-router-dom'
import { Trophy, Clock, Shield, Zap, MapPin, Phone, Star, CheckCircle, ArrowRight } from 'lucide-react'
import { TURF_NAME, TURF_ADDRESS, TURF_PHONE, PRICE_PER_HOUR } from '../lib/constants'
import turfImage from '../assets/image-54-1160x860.png'

const features = [
  { Icon: Clock, title: '6 AM – 10 PM', desc: 'Open 7 days a week, every day' },
  { Icon: Zap, title: 'Instant Booking', desc: 'Slot confirmed in under a minute' },
  { Icon: Shield, title: 'Secure Payment', desc: 'End-to-end encrypted via Cashfree' },
  { Icon: Trophy, title: 'Premium Turf', desc: 'FIFA-quality artificial grass' },
]

const steps = [
  { number: '01', title: 'Pick a Date & Slot', desc: 'Browse real-time availability and choose your preferred time.' },
  { number: '02', title: 'Enter Your Details', desc: 'Fill in your name and phone number. Takes 30 seconds.' },
  { number: '03', title: 'Pay & Play', desc: 'Secure payment, instant confirmation. See you on the field!' },
]

const testimonials = [
  { name: 'Rahul K.', initials: 'RK', text: 'Amazing turf! Booking was super easy and the field was in great condition.', rating: 5 },
  { name: 'Priya M.', initials: 'PM', text: 'We play here every weekend. Best turf in Bangalore!', rating: 5 },
  { name: 'Amit S.', initials: 'AS', text: 'Smooth payment process and instant confirmation. Highly recommend.', rating: 4 },
]

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">

      {/* ── Hero ── */}
      <section className="relative bg-gradient-to-br from-green-900 via-green-800 to-green-700 text-white overflow-hidden">
        {/* Subtle field-grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg,transparent,transparent 60px,rgba(255,255,255,.8) 60px,rgba(255,255,255,.8) 62px),' +
              'repeating-linear-gradient(90deg,transparent,transparent 60px,rgba(255,255,255,.8) 60px,rgba(255,255,255,.8) 62px)',
          }}
        />
        {/* Warm top glow */}
        <div
          className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at 50% 0%,rgba(255,220,0,.09) 0%,transparent 65%)' }}
        />

        <div className="relative max-w-6xl mx-auto px-4 py-24 md:py-36 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-4 py-1.5 text-sm mb-7 backdrop-blur-sm">
            <Trophy className="w-4 h-4 text-yellow-400" />
            <span className="text-green-100">Bangalore's Premier Football Turf</span>
          </div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold leading-tight mb-5">
            Play at{' '}
            <span className="text-yellow-400">{TURF_NAME}</span>
          </h1>

          <p className="text-lg md:text-xl text-green-100/90 max-w-2xl mx-auto mb-10 leading-relaxed">
            Book your slot in seconds. Premium turf, great vibes, instant confirmation.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-14">
            <Link
              to="/book"
              className="bg-yellow-400 text-green-900 font-bold px-10 py-4 rounded-full text-lg hover:bg-yellow-300 transition-all shadow-xl hover:-translate-y-0.5 transform"
            >
              Book Now — ₹{PRICE_PER_HOUR}/hr
            </Link>
            <a
              href={`tel:${TURF_PHONE}`}
              className="border-2 border-white/60 text-white font-semibold px-8 py-4 rounded-full text-lg hover:bg-white/10 hover:border-white transition-all"
            >
              Call Us
            </a>
          </div>

          {/* Quick stats */}
          <div className="flex flex-wrap justify-center gap-10">
            {[
              { value: '500+', label: 'Happy Players' },
              { value: '4.9★', label: 'Average Rating' },
              { value: '7', label: 'Days / Week' },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-2xl md:text-3xl font-extrabold text-yellow-400">{value}</div>
                <div className="text-xs text-green-200 mt-1 tracking-wide uppercase">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ── */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-14">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Book in 3 Simple Steps</h2>
            <p className="text-gray-500">From zero to the field in under a minute</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3">
            {steps.map(({ number, title, desc }, i) => (
              <div key={number} className="relative flex flex-col items-center text-center px-8 py-4">
                {i < steps.length - 1 && (
                  <ArrowRight className="hidden md:block absolute right-0 top-7 text-green-300 w-5 h-5" />
                )}
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-green-700 text-white flex items-center justify-center text-xl font-extrabold mb-5 shadow-lg shadow-green-200">
                  {number}
                </div>
                <h3 className="font-bold text-gray-800 text-base mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              to="/book"
              className="inline-flex items-center gap-2 bg-green-600 text-white font-bold px-8 py-3.5 rounded-full hover:bg-green-700 transition-colors shadow-lg"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Why Namma United?</h2>
            <p className="text-gray-500">Everything you need for a great game</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {features.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="group bg-white rounded-2xl p-6 text-center shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200 border border-gray-100"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 bg-green-600 rounded-2xl mb-4 group-hover:bg-green-700 transition-colors shadow-md shadow-green-100">
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="font-bold text-gray-800 mb-1.5 text-sm md:text-base">{title}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Gallery ── */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Inside the Turf</h2>
            <p className="text-gray-500">A glimpse of where the action happens</p>
          </div>
          <div className="relative max-w-4xl mx-auto">
            <div className="overflow-hidden rounded-3xl shadow-2xl ring-4 ring-green-50 group">
              <img
                src={turfImage}
                alt="Namma United turf"
                loading="lazy"
                className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-700"
              />
            </div>
            <div className="flex justify-center mt-5">
              <span className="bg-green-600 text-white px-6 py-2 rounded-full text-sm font-semibold shadow-md">
                FIFA-quality artificial grass surface
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">Simple, Transparent Pricing</h2>
          <p className="text-gray-500 mb-12">No hidden charges. Pay only for what you book.</p>

          <div className="inline-block bg-white rounded-3xl shadow-xl p-10 border border-gray-100 max-w-sm w-full text-left">
            <div className="text-center mb-8">
              <div className="text-6xl font-extrabold text-green-700 leading-none">₹{PRICE_PER_HOUR}</div>
              <div className="text-gray-400 mt-2">per hour</div>
            </div>

            <ul className="space-y-3 mb-8">
              {[
                'Book 1, 2, or 3-hour slots',
                'Instant booking confirmation',
                'Free cancellation (24h+ before)',
                '50% refund (12–24h before)',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-sm text-gray-700">
                  <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>

            <Link
              to="/book"
              className="block w-full text-center bg-green-600 text-white font-bold py-3.5 rounded-xl hover:bg-green-700 transition-colors"
            >
              Book a Slot
            </Link>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">What Players Say</h2>
            <p className="text-gray-500">Hundreds of happy players can't be wrong</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map(({ name, initials, text, rating }) => (
              <div
                key={name}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-green-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
                    {initials}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{name}</p>
                    <div className="flex gap-0.5 mt-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">"{text}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Location / CTA ── */}
      <section className="py-20 bg-green-800 text-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold mb-3">Find Us</h2>
            <p className="text-green-200">Come visit or book online — we're ready for you</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto mb-12">
            {[
              { Icon: MapPin, label: 'Address', value: TURF_ADDRESS, href: null },
              { Icon: Phone, label: 'Phone', value: TURF_PHONE, href: `tel:${TURF_PHONE}` },
              { Icon: Clock, label: 'Hours', value: '6:00 AM – 10:00 PM · 7 days/week', href: null },
              { Icon: Trophy, label: 'Sport', value: 'Football / Futsal · Premium artificial turf', href: null },
            ].map(({ Icon, label, value, href }) => (
              <div key={label} className="bg-white/10 border border-white/10 rounded-2xl p-5 flex items-start gap-3 backdrop-blur-sm">
                <Icon className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-green-300 font-medium uppercase tracking-wide mb-0.5">{label}</p>
                  {href ? (
                    <a href={href} className="text-white text-sm hover:text-yellow-300 transition-colors">{value}</a>
                  ) : (
                    <p className="text-white text-sm">{value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <Link
              to="/book"
              className="inline-block bg-yellow-400 text-green-900 font-bold px-10 py-4 rounded-full hover:bg-yellow-300 transition-all shadow-xl hover:-translate-y-0.5 transform text-lg"
            >
              Book Your Slot Now
            </Link>
          </div>
        </div>
      </section>

    </div>
  )
}
