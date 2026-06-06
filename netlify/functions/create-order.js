const { createClient } = require('@supabase/supabase-js')

const CASHFREE_BASE =
  process.env.CASHFREE_MODE === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// Must match constants.js PRICE_PER_HOUR * 100
const PRICE_PER_HOUR_PAISE = 700 * 100

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    const { bookingId, customerName, customerEmail, customerPhone } = JSON.parse(event.body)

    if (!bookingId) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing bookingId' }) }
    }

    // Fetch booking to get authoritative amount — never trust client-provided amount
    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('id, amount, duration_hours, status')
      .eq('id', bookingId)
      .single()

    if (fetchError || !booking) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Booking not found' }) }
    }

    if (booking.status !== 'pending') {
      return { statusCode: 400, body: JSON.stringify({ error: 'Booking is not in pending state' }) }
    }

    // Validate amount matches expected price (guards against DB-level tampering)
    const expectedAmount = booking.duration_hours * PRICE_PER_HOUR_PAISE
    if (booking.amount !== expectedAmount) {
      console.error('Amount mismatch', { stored: booking.amount, expected: expectedAmount, bookingId })
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid booking amount' }) }
    }

    const res = await fetch(`${CASHFREE_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': '2023-08-01',
        'x-client-id': process.env.CASHFREE_APP_ID,
        'x-client-secret': process.env.CASHFREE_SECRET_KEY,
      },
      body: JSON.stringify({
        // Use the booking id as the Cashfree order id so verify/refund can map back
        order_id: String(bookingId),
        order_amount: booking.amount / 100, // Cashfree expects rupees; DB stores paise
        order_currency: 'INR',
        customer_details: {
          customer_id: String(bookingId),
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
        },
        order_note: `Turf booking ${bookingId}`,
      }),
    })

    const order = await res.json()

    if (!res.ok) {
      console.error('Cashfree create order failed:', order)
      return {
        statusCode: 502,
        body: JSON.stringify({ error: order.message || 'Failed to create order' }),
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentSessionId: order.payment_session_id,
        orderId: order.order_id,
        amount: order.order_amount,
      }),
    }
  } catch (err) {
    console.error('create-order error:', err)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Failed to create order' }),
    }
  }
}
