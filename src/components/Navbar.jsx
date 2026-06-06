import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, X, Trophy } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { TURF_NAME } from '../lib/constants'

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL

export default function Navbar() {
  const { user, signOut } = useAuth()
  const isAdmin = user?.email === ADMIN_EMAIL
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
    setOpen(false)
  }

  return (
    <nav className="bg-green-800 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
          <Trophy className="w-6 h-6 text-yellow-400" />
          <span>{TURF_NAME}</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link to="/" className="hover:text-green-200 transition-colors">Home</Link>
          <Link to="/book" className="hover:text-green-200 transition-colors">Book Now</Link>
          {user ? (
            <>
              <Link to="/my-bookings" className="hover:text-green-200 transition-colors">My Bookings</Link>
              {isAdmin && (
                <Link to="/admin" className="text-yellow-300 hover:text-yellow-200 transition-colors font-semibold">
                  Admin
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="bg-white text-green-800 px-4 py-1.5 rounded-full text-sm font-semibold hover:bg-green-100 transition-colors"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="bg-yellow-400 text-green-900 px-4 py-1.5 rounded-full text-sm font-semibold hover:bg-yellow-300 transition-colors"
            >
              Login
            </Link>
          )}
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden" onClick={() => setOpen(!open)}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-green-900 px-4 pb-4 flex flex-col gap-3 text-sm font-medium">
          <Link to="/" onClick={() => setOpen(false)} className="py-2 border-b border-green-700">Home</Link>
          <Link to="/book" onClick={() => setOpen(false)} className="py-2 border-b border-green-700">Book Now</Link>
          {user ? (
            <>
              <Link to="/my-bookings" onClick={() => setOpen(false)} className="py-2 border-b border-green-700">My Bookings</Link>
              {isAdmin && (
                <Link to="/admin" onClick={() => setOpen(false)} className="py-2 border-b border-green-700 text-yellow-300 font-semibold">Admin</Link>
              )}
              <button onClick={handleSignOut} className="text-left py-2 text-red-300">Sign Out</button>
            </>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)} className="py-2 text-yellow-400">Login</Link>
          )}
        </div>
      )}
    </nav>
  )
}
