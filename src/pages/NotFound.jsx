import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-gray-500 px-4">
      <h1 className="text-6xl font-extrabold text-green-600 mb-4">404</h1>
      <p className="text-xl mb-6">Page not found</p>
      <Link to="/" className="bg-green-600 text-white px-6 py-2.5 rounded-full font-semibold hover:bg-green-700 transition-colors">
        Go Home
      </Link>
    </div>
  )
}
