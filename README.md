# Natures Kitchen Tea Stall

QR ordering for tea, coffee and beverage shops, built to stop "khata" (credit) losses.

1. The customer scans a QR code outside the shop, and the menu opens in their phone's browser.
2. They add items and pay by UPI. **No payment means no order.**
3. When the payment is confirmed, they get a **token number**.
4. Inside, the **KOT screen** shows every paid order by token. Staff type the token the customer shows. If it matches a paid order, they hand it over. Unpaid, wrong or already-collected tokens are rejected.

Built with Next.js (React) and Supabase (Postgres database, login, live updates). Both have free plans that are enough for a small shop.

---

## What's included

| Part | Where | What it does |
| --- | --- | --- |
| Customer menu | `/s/<shopId>` | Menu by category, cart, Pay button |
| Token page | `/s/<shopId>/o/<orderId>` | Big token number, order and payment reference |
| Owner login | `/login` | Email and password sign-up / sign-in |
| Shops | `/dashboard` | List shops, add a shop |
| KOT screen | `/dashboard/<shopId>/kot` | Live paid orders, "Match & hand over", print 58mm slip, beep on new order |
| Menu editor | `/dashboard/<shopId>/menu` | Prices, in stock, "Counter only" items, pause QR orders, sample menu |
| Shop QR | `/dashboard/<shopId>/qr` | Printable QR poster |

**Cigarettes:** many payment gateways do not allow tobacco. Cigarettes are set to "Counter only": customers see them on the menu but pay at the counter.

**Payments:** every new shop starts in **test mode** (payment is simulated, no money moves). Live PhonePe payments are switched on per shop by the operator (see step 5).

---

## Setup (about 30 minutes)

### 1. Create a Supabase project (free)

1. Sign up at https://supabase.com and create a new project. Pick the Mumbai region.
2. Open **SQL Editor → New query**, paste everything from `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings → API** and copy the **Project URL**, the **anon public** key and the **service_role** key.
4. Optional: under **Authentication → Sign In / Providers → Email**, turn off "Confirm email" if you don't want owners to confirm by email.

### 2. Run it on your computer

Install Node.js 20 or newer, then run:

```bash
cp .env.example .env.local      # then fill in the Supabase values
npm install
npm run dev
```

Open http://localhost:3000, click **Open shop dashboard**, create an account, add a shop, and tap **Add sample tea shop menu**. Open **Shop QR → Open customer menu** in another tab, place an order and pay (test mode). The order appears on the KOT screen with token 1.

### 3. Put it online (free)

1. Push this folder to a GitHub repository.
2. At https://vercel.com, click **Add New → Project**, import the repository, and add the same environment variables as `.env.local`.
3. Set `NEXT_PUBLIC_SITE_URL` to the Vercel address (for example `https://natures-kitchen-tea-stall.vercel.app`), then redeploy.
4. In Supabase, go to **Authentication → URL Configuration** and set **Site URL** to the same address.

### 4. Set up the shop

1. Sign in, add the shop and set up its menu and prices.
2. Print the poster from **Shop QR** and put it outside.
3. Keep the **KOT screen** open on a phone, tablet or PC at the counter.

**Printer:** a 58mm Bluetooth thermal printer works with an Android phone. Install a print-service app such as RawBT, pair the printer, then tap **Print** on a ticket in the KOT screen. The slip is sized for 58mm paper.

### 5. Switch on real payments (Cashfree)

Cashfree confirms each payment automatically, so the token only appears after the money has arrived.

1. Sign up at https://merchant.cashfree.com and complete KYC. Describe the business as a tea and beverage stall, with `https://natureskitchen.vercel.app` as the website. Keep cigarettes as "Counter only": payment gateways generally don't allow tobacco.
2. In the Cashfree dashboard, switch to **Test mode** and open **Developers → API Keys**. Copy the **App ID** and **Secret Key**.
3. In Vercel → Settings → Environment Variables, add `CASHFREE_ENV=sandbox`, `CASHFREE_CLIENT_ID` (the App ID) and `CASHFREE_CLIENT_SECRET` (the Secret Key). Redeploy.
4. In Cashfree → **Developers → Webhooks**, add `https://natureskitchen.vercel.app/api/cashfree/webhook` for payment events. (Orders also send this address automatically.)
5. In Supabase **Table Editor → shops**, change the shop's `payment_mode` from `test` to `cashfree`.
6. Place a test order. The cart asks for a mobile number (Cashfree requires one), then opens Cashfree's test payment page. After paying with Cashfree's test UPI or card details, you come back to the token page.
7. When Cashfree approves the account for live payments, switch the dashboard to **Production**, copy the production keys, set `CASHFREE_ENV=production` with the new keys in Vercel, and redeploy.

**How payment is checked:** the token is only given after the server asks Cashfree for the order and gets `PAID` with the exact amount. The webhook is checked with Cashfree's signature (HMAC-SHA256 of the timestamp and body, using the Secret Key), and even then the server re-checks the order with Cashfree. Prices always come from the database, never from the customer's phone.

PhonePe Payment Gateway is also supported (`payment_mode = phonepe`, with the `PHONEPE_*` variables in `.env.example`).

---

## Project layout

```
app/
  page.jsx                       landing page
  s/[shopId]/page.jsx            customer menu
  s/[shopId]/o/[orderId]/page.jsx  token page
  login/page.jsx                 owner login
  dashboard/...                  shops, KOT, menu, QR
  api/shops/[shopId]/menu        public menu (server)
  api/orders                     create order, start payment
  api/orders/[orderId]           order status (+ PhonePe check)
  api/orders/[orderId]/test-pay  test mode only
  api/cashfree/webhook           Cashfree callback (signature checked)
  api/phonepe/webhook            PhonePe callback
components/                      UI pieces
lib/
  order.js                       cart validation and pricing
  cashfree.js                    Cashfree orders, status, webhook signature
  phonepe.js                     PhonePe Standard Checkout v2
  payments.js                    confirm payment, give token
supabase/schema.sql              tables, security rules, token and hand-over functions
tests/                           unit tests and database tests
```

## Tests

```bash
npm test                         # cart pricing and validation
```

`tests/db-flow.sql` checks the database rules (tokens, hand-over, owners can't see each other's orders) against a local Postgres loaded with `tests/supabase-stubs.sql` and `supabase/schema.sql`.

## Known limits

- One PhonePe account per deployment (all shops on `phonepe` mode use the same credentials). For several shops with their own PhonePe accounts, store credentials per shop.
- The PhonePe integration follows PhonePe's Standard Checkout v2 docs but has not been run against PhonePe's sandbox yet. Test it there before going live, especially the webhook's Authorization header.
- Staff accounts: each shop currently has one owner login. Share it with counter staff, or add a staff role later.
