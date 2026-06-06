-- Migrate payment columns from Razorpay to Cashfree.
-- Run this on databases that were created with the original 001_init.sql.
alter table public.bookings rename column razorpay_order_id   to cashfree_order_id;
alter table public.bookings rename column razorpay_payment_id to cashfree_payment_id;
alter table public.bookings rename column razorpay_refund_id  to cashfree_refund_id;
