import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase env variables. Check .env.local')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ─── Booking helpers ──────────────────────────────────────────────────────────

export async function getBookedSlots(date) {
  const { data, error } = await supabase
    .from('booked_slots')
    .select('slot_time, duration_hours')
    .eq('slot_date', date)
  if (error) throw error
  return data || []
}

export async function createBooking(payload) {
  const { data, error } = await supabase
    .from('bookings')
    .insert([payload])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getMyBookings(userId) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('user_id', userId)
    .order('slot_date', { ascending: false })
  if (error) throw error
  return data || []
}

export async function getBookingById(id) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function updateBooking(id, updates) {
  const { data, error } = await supabase
    .from('bookings')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── Admin helpers ────────────────────────────────────────────────────────────

// Returns customer bookings for a date (for admin view — shows who booked)
export async function getAdminBookingsForDate(date) {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, guest_name, guest_phone, slot_time, duration_hours, status')
    .eq('slot_date', date)
    .in('status', ['confirmed', 'pending'])
    .order('slot_time')
  if (error) throw error
  return data || []
}

// Returns admin-blocked slots for a date
export async function getBlockedSlotsForDate(date) {
  const { data, error } = await supabase
    .from('blocked_slots')
    .select('id, slot_time, duration_hours, reason')
    .eq('slot_date', date)
    .order('slot_time')
  if (error) throw error
  return data || []
}

// ─── Profile helpers ──────────────────────────────────────────────────────────

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  if (error && error.code !== 'PGRST116') throw error
  return data
}

export async function upsertProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...updates })
    .select()
    .single()
  if (error) throw error
  return data
}
