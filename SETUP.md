# Namma United — Setup & Deployment Guide

## Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) account (free tier works)
- A [Cashfree](https://www.cashfree.com) account (test/sandbox mode for dev)
- A [Netlify](https://netlify.com) account
- WhatsApp registered with [TextMeBot](https://www.textmebot.com/)

---

## 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste the contents of `supabase/migrations/001_init.sql` → **Run**
3. Go to **Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL` / `SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY`
4. (Optional) Enable **Google Auth** under Authentication → Providers

---

## 2. Cashfree Setup

1. Sign up at [cashfree.com](https://www.cashfree.com) and open the **Developers → API Keys** section
2. Generate sandbox credentials:
   - **App ID** → `CASHFREE_APP_ID` (functions only)
   - **Secret Key** → `CASHFREE_SECRET_KEY` (functions only — never expose to frontend)
3. Set the environment mode:
   - `CASHFREE_MODE` = `sandbox` (functions) / `production` when going live
   - `VITE_CASHFREE_MODE` = same value (frontend SDK mode)

> The frontend opens checkout with the server-issued `payment_session_id`, so no Cashfree key is exposed to the browser.

---

## 3. TextMeBot WhatsApp Setup

1. Visit [textmebot.com](https://www.textmebot.com/) and follow the on-site instructions to register your WhatsApp number
2. You'll receive an API key by WhatsApp
3. Set:
   - `TEXTMEBOT_PHONE` = your WhatsApp number with country code (e.g., `+919876543210`)
   - `TEXTMEBOT_API_KEY` = the key you received

---

## 4. Local Development

```bash
cp .env.example .env.local
# Fill in all values in .env.local

npm install
npm run dev
```

For Netlify Functions locally, install the Netlify CLI:
```bash
npm install -g netlify-cli
netlify dev
```
This runs both the Vite dev server and the functions together at `http://localhost:8888`.

---

## 5. Deploy to Netlify

### Option A: Netlify CLI
```bash
netlify login
netlify init        # link or create a new site
netlify deploy --prod
```

### Option B: GitHub → Netlify UI
1. Push this repo to GitHub
2. Connect in Netlify: **New site from Git** → select repo
3. Build settings (auto-detected from `netlify.toml`):
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`

### Set Environment Variables in Netlify
Go to **Site Settings → Environment Variables** and add:

| Variable | Value |
|---|---|
| `CASHFREE_APP_ID` | Your Cashfree App ID |
| `CASHFREE_SECRET_KEY` | Your Cashfree Secret Key |
| `CASHFREE_MODE` | `sandbox` or `production` |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Your service role key |
| `TEXTMEBOT_PHONE` | Owner's WhatsApp number |
| `TEXTMEBOT_API_KEY` | TextMeBot API key |
| `VITE_SUPABASE_URL` | Same as SUPABASE_URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
| `VITE_CASHFREE_MODE` | Same as CASHFREE_MODE |

---

## 6. Supabase Auth Redirect

After deploying, go to **Supabase → Authentication → URL Configuration** and add:
- **Site URL**: `https://your-site.netlify.app`
- **Redirect URLs**: `https://your-site.netlify.app/my-bookings`

---

## 7. Customise Turf Details

Edit `src/lib/constants.js`:
```js
export const PRICE_PER_HOUR = 700          // Change price
export const TURF_ADDRESS = '...'          // Change address
export const TURF_PHONE = '+91...'         // Change phone
```

---

## Refund Policy (implemented in `netlify/functions/cancel-booking.js`)
| Time before booking | Refund |
|---|---|
| 24+ hours | 100% |
| 12–24 hours | 50% |
| < 12 hours | 0% |
