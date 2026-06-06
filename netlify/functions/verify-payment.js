const { createClient } = require('@supabase/supabase-js')

const CASHFREE_BASE =
  process.env.CASHFREE_MODE === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const cashfreeHeaders = {
  'Content-Type': 'application/json',
  'x-api-version': '2023-08-01',
  'x-client-id': process.env.CASHFREE_APP_ID,
  'x-client-secret': process.env.CASHFREE_SECRET_KEY,
}

// Authoritative payment check — fetch the order straight from Cashfree
async function fetchOrder(orderId) {
  const res = await fetch(`${CASHFREE_BASE}/orders/${orderId}`, { headers: cashfreeHeaders })
  return { ok: res.ok, data: await res.json() }
}

// Resolve the successful payment id (cf_payment_id) for an order
async function fetchPaymentId(orderId) {
  const res = await fetch(`${CASHFREE_BASE}/orders/${orderId}/payments`, { headers: cashfreeHeaders })
  if (!res.ok) return null
  const payments = await res.json()
  const paid = Array.isArray(payments)
    ? payments.find((p) => p.payment_status === 'SUCCESS')
    : null
  return paid ? String(paid.cf_payment_id) : null
}

async function refund(orderId, amountRupees, refundId, note) {
  try {
    await fetch(`${CASHFREE_BASE}/orders/${orderId}/refunds`, {
      method: 'POST',
      headers: cashfreeHeaders,
      body: JSON.stringify({ refund_amount: amountRupees, refund_id: refundId, refund_note: note }),
    })
  } catch (e) {
    console.error('Cashfree refund failed:', e)
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    const { order_id, booking_id } = JSON.parse(event.body)

    if (!order_id || !booking_id) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Missing order_id or booking_id' }) }
    }

    // Verify payment by fetching the authoritative order status from Cashfree
    const { ok, data: order } = await fetchOrder(order_id)
    if (!ok) {
      return { statusCode: 502, body: JSON.stringify({ error: 'Could not verify payment with Cashfree' }) }
    }
    if (order.order_status !== 'PAID') {
      return { statusCode: 400, body: JSON.stringify({ error: 'Payment not completed' }) }
    }

    const paymentId = await fetchPaymentId(order_id)

    // Fetch the pending booking to get slot details
    const { data: pendingBooking, error: fetchError } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', booking_id)
      .eq('status', 'pending')
      .single()

    if (fetchError || !pendingBooking) {
      // Booking already confirmed or cancelled — refund this duplicate payment
      await refund(order_id, order.order_amount, `dup_${booking_id}_${Date.now()}`, 'Duplicate or expired booking')
      return {
        statusCode: 409,
        body: JSON.stringify({ error: 'Slot already taken. Your payment will be refunded.' }),
      }
    }

    // Race condition guard: check for any confirmed booking that overlaps in time
    // (exact slot_time match alone misses duration overlaps, e.g. 10:00–12:00 vs 11:00–12:00)
    const { data: dayBookings } = await supabase
      .from('bookings')
      .select('id, slot_time, duration_hours')
      .eq('slot_date', pendingBooking.slot_date)
      .eq('status', 'confirmed')
      .neq('id', booking_id)

    const pendingStart = parseInt(pendingBooking.slot_time.split(':')[0], 10)
    const pendingEnd = pendingStart + pendingBooking.duration_hours

    const conflicting = (dayBookings || []).filter((b) => {
      const bStart = parseInt(b.slot_time.split(':')[0], 10)
      const bEnd = bStart + b.duration_hours
      return bStart < pendingEnd && bEnd > pendingStart
    })

    if (conflicting.length > 0) {
      // Another booking confirmed first — auto-refund this payment
      await refund(order_id, order.order_amount, `race_${booking_id}_${Date.now()}`, 'Slot taken by another booking (race condition)')
      // Mark this booking as refunded
      await supabase.from('bookings').update({
        status: 'refunded',
        cashfree_payment_id: paymentId,
        refund_amount: pendingBooking.amount,
        cancellation_reason: 'Slot was taken by another booking',
        cancelled_at: new Date().toISOString(),
      }).eq('id', booking_id)

      return {
        statusCode: 409,
        body: JSON.stringify({ error: 'Slot just got booked by someone else. Your payment will be refunded automatically.' }),
      }
    }

    // All clear — confirm the booking
    const { data: booking, error } = await supabase
      .from('bookings')
      .update({
        status: 'confirmed',
        cashfree_order_id: order_id,
        cashfree_payment_id: paymentId,
      })
      .eq('id', booking_id)
      .select()
      .single()

    if (error) throw error

    // Send WhatsApp notification to owner
    await notifyOwner(booking)

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true, booking }),
    }
  } catch (err) {
    console.error('verify-payment error:', err)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Payment verification failed' }),
    }
  }
}

async function notifyOwner(booking) {
  const phone = process.env.TEXTMEBOT_PHONE
  const apiKey = process.env.TEXTMEBOT_API_KEY
  if (!phone || !apiKey) return

  const name = booking.guest_name || 'Customer'
  const date = booking.slot_date
  const time = booking.slot_time
  const hours = booking.duration_hours
  const amount = (booking.amount / 100).toFixed(0)

  const message = encodeURIComponent(
    `✅ New Booking - Namma United\n` +
    `👤 ${name}\n` +
    `📅 ${date} at ${time}\n` +
    `⏱ ${hours} hour(s)\n` +
    `💰 ₹${amount} paid\n` +
    `📱 ${booking.guest_phone || 'N/A'}`
  )

  const url = `https://api.textmebot.com/send.php?recipient=${phone}&apikey=${apiKey}&text=${message}`

  try {
    await fetch(url)
  } catch (e) {
    console.error('WhatsApp notify failed:', e)
  }
}
