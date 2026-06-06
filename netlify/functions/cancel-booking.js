const { createClient } = require('@supabase/supabase-js')

const CASHFREE_BASE =
  process.env.CASHFREE_MODE === 'production'
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg'

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// Refund policy:
//   >= 24h before slot → 100% refund
//   >= 12h before slot → 50% refund
//   < 12h before slot  → 0% refund
function calculateRefundAmount(booking) {
  const slotDateTime = new Date(`${booking.slot_date}T${booking.slot_time}:00`)
  const now = new Date()
  const hoursUntilSlot = (slotDateTime - now) / (1000 * 60 * 60)

  if (hoursUntilSlot >= 24) return { refundAmount: booking.amount, percent: 100 }
  if (hoursUntilSlot >= 12) return { refundAmount: Math.floor(booking.amount * 0.5), percent: 50 }
  return { refundAmount: 0, percent: 0 }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  try {
    // ── Verify identity via JWT, never trust client-supplied user_id ──
    const authHeader = event.headers['authorization'] || ''
    const token = authHeader.replace(/^Bearer\s+/i, '')
    if (!token) {
      return { statusCode: 401, body: JSON.stringify({ error: 'Missing auth token' }) }
    }

    // getUser() validates the JWT signature against Supabase's secret
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      return { statusCode: 401, body: JSON.stringify({ error: 'Invalid or expired session' }) }
    }

    const { booking_id, reason } = JSON.parse(event.body)

    // Fetch booking
    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', booking_id)
      .single()

    if (fetchError || !booking) {
      return { statusCode: 404, body: JSON.stringify({ error: 'Booking not found' }) }
    }

    // Confirm the verified user owns this booking
    if (booking.user_id !== user.id) {
      return { statusCode: 403, body: JSON.stringify({ error: 'You do not own this booking' }) }
    }

    if (booking.status !== 'confirmed') {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: `Cannot cancel a booking with status: ${booking.status}` }),
      }
    }

    const { refundAmount, percent } = calculateRefundAmount(booking)

    let refundId = null

    // Process Cashfree refund if applicable
    if (refundAmount > 0 && booking.cashfree_order_id) {
      const requestedRefundId = `refund_${booking_id}_${Date.now()}`
      try {
        const res = await fetch(`${CASHFREE_BASE}/orders/${booking.cashfree_order_id}/refunds`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-version': '2023-08-01',
            'x-client-id': process.env.CASHFREE_APP_ID,
            'x-client-secret': process.env.CASHFREE_SECRET_KEY,
          },
          body: JSON.stringify({
            refund_amount: refundAmount / 100, // Cashfree expects rupees; DB stores paise
            refund_id: requestedRefundId,
            refund_note: reason || 'Customer cancellation',
          }),
        })
        const refund = await res.json()
        if (!res.ok) {
          console.error('Cashfree refund failed:', refund)
          return {
            statusCode: 502,
            body: JSON.stringify({ error: 'Refund could not be processed. Please contact support.' }),
          }
        }
        refundId = refund.refund_id || requestedRefundId
      } catch (refundErr) {
        console.error('Cashfree refund failed:', refundErr)
        return {
          statusCode: 502,
          body: JSON.stringify({ error: 'Refund could not be processed. Please contact support.' }),
        }
      }
    }

    // Update booking in DB
    const { data: updated, error: updateError } = await supabase
      .from('bookings')
      .update({
        status: refundAmount > 0 ? 'refunded' : 'cancelled',
        refund_amount: refundAmount,
        cashfree_refund_id: refundId,
        cancellation_reason: reason || 'Customer requested cancellation',
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', booking_id)
      .select()
      .single()

    if (updateError) {
      // Refund already processed — log critically so it can be resolved manually
      console.error('CRITICAL: Refund processed but booking DB update failed', {
        refundId,
        booking_id,
        updateError,
      })
      throw updateError
    }

    // Notify owner on WhatsApp
    await notifyOwnerCancellation(updated, percent)

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        refundAmount,
        refundPercent: percent,
        booking: updated,
      }),
    }
  } catch (err) {
    console.error('cancel-booking error:', err)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Cancellation failed' }),
    }
  }
}

async function notifyOwnerCancellation(booking, refundPercent) {
  const phone = process.env.TEXTMEBOT_PHONE
  const apiKey = process.env.TEXTMEBOT_API_KEY
  if (!phone || !apiKey) return

  const name = booking.guest_name || 'Customer'
  const refundAmount = (booking.refund_amount / 100).toFixed(0)

  const message = encodeURIComponent(
    `❌ Booking Cancelled - Namma United\n` +
    `👤 ${name}\n` +
    `📅 ${booking.slot_date} at ${booking.slot_time}\n` +
    `💸 Refund: ₹${refundAmount} (${refundPercent}%)\n` +
    `📝 Reason: ${booking.cancellation_reason}`
  )

  const url = `https://api.textmebot.com/send.php?recipient=${phone}&apikey=${apiKey}&text=${message}`

  try {
    await fetch(url)
  } catch (e) {
    console.error('WhatsApp notify failed:', e)
  }
}
