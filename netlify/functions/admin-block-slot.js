const { createClient } = require('@supabase/supabase-js')

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const ADMIN_EMAIL = process.env.ADMIN_EMAIL

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' }
  }

  // ── Verify JWT ────────────────────────────────────────────────────────────
  const token = (event.headers['authorization'] || '').replace(/^Bearer\s+/i, '')
  if (!token) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Missing auth token' }) }
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Invalid or expired session' }) }
  }

  // ── Confirm admin identity ────────────────────────────────────────────────
  if (!ADMIN_EMAIL || user.email !== ADMIN_EMAIL) {
    return { statusCode: 403, body: JSON.stringify({ error: 'Admin access required' }) }
  }

  try {
    const { action, slot_date, slot_time, duration_hours, reason, block_id } = JSON.parse(event.body)

    if (action === 'block') {
      if (!slot_date || !slot_time) {
        return { statusCode: 400, body: JSON.stringify({ error: 'slot_date and slot_time are required' }) }
      }

      const { data, error } = await supabase
        .from('blocked_slots')
        .insert([{
          slot_date,
          slot_time,
          duration_hours: duration_hours || 1,
          reason: reason || null,
          created_by: user.id,
        }])
        .select()
        .single()

      if (error) throw error

      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: true, block: data }),
      }
    }

    if (action === 'unblock') {
      if (!block_id) {
        return { statusCode: 400, body: JSON.stringify({ error: 'block_id is required' }) }
      }

      const { error } = await supabase
        .from('blocked_slots')
        .delete()
        .eq('id', block_id)

      if (error) throw error

      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ success: true }),
      }
    }

    return { statusCode: 400, body: JSON.stringify({ error: 'action must be "block" or "unblock"' }) }
  } catch (err) {
    console.error('admin-block-slot error:', err)
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message || 'Operation failed' }),
    }
  }
}
