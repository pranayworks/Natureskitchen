# Paytoken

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

---

## Scam protection

These checks are built in and covered by automatic tests (`npm test`, plus `tests/run-db-tests.sh` for the database).

| Scam | What stops it |
| --- | --- |
| Showing a screenshot of someone else's token | The token screen shows a **live ticking clock** with a pulsing green LIVE dot, so a frozen screenshot is easy to spot. Once a token is handed over it can't be used again. |
| Re-using an old token (yesterday's, or one already collected) | Tokens only match today's orders, and each can be handed over once. The KOT says when it was already handed over. |
| Making up a token number | Only paid orders have tokens; unknown numbers are refused. |
| Changing the price in the browser | Prices and totals are always taken from the database; anything the phone sends is ignored. Quantities are limited to 1–20, and ₹0 / counter-only / out-of-stock / other shops' items are refused. |
| Getting a token without paying | Test payments are refused once a shop is on live payments. Live tokens are only issued after the server asks Cashfree directly and gets PAID for the **exact** amount. Coming back from the payment page or a fake "success" screen does nothing. |
| Fake payment notification | Cashfree webhooks must carry a valid signature, and the server still re-checks with Cashfree. Replays don't create extra tokens. |
| Two payments at the same moment | The database hands out tokens one at a time (tested with 30 simultaneous payments: tokens 1–30, no duplicates). |
| Guessing other people's orders | Every order link carries a long random secret; without it the order can't be seen, paid or rated. |
| Flooding the shop with orders | One phone can have at most 8 unpaid orders in 10 minutes. Unpaid orders never appear on the KOT. |
| Spam feedback | Only paid orders can be rated, once, with the order's secret; notes are cleaned and capped at 200 characters. |
| Staff or other owners meddling | Shop owners can't mark orders paid, change amounts, or switch on live payments themselves; other shops' owners can't see your orders, menu or sales. |

**Start of every shift:** open the KOT screen and tap **🔔 Turn on order sound** (browsers only allow sound after a tap). Keep the phone's media volume up and the phone on charge; the screen stays on while the KOT is open. Each new paid order rings every 5 seconds and flashes a banner until someone taps **Seen**.

**Rules for counter staff**

1. Type the customer's token on the KOT screen and hand over only when it says **Matched**.
2. Glance at the customer's phone: the green **LIVE** clock must be ticking. A frozen screen is a screenshot.
3. Never accept a UPI "payment successful" screenshot instead of a token. If someone says they paid but got no token, check the Cashfree dashboard before giving anything.
4. Check the QR poster every morning: scammers sometimes paste their own QR sticker over a shop's QR. The menu page must show the shop's name.

## Rush hour and limits

Load-tested on a local copy of the database: 40 customers ordering and paying at the same moment ran at about 1,700 orders per second with no failures, and 80 phones (half ordering, half refreshing their token page) ran at about 600 requests per second. Over 28,000 test orders got tokens with no gaps or duplicates. The free Supabase server is smaller than that test machine, but a tea stall's rush is a tiny fraction of this.

What keeps it light:
- The public menu is cached at Vercel's edge for 15 seconds, so a crowd opening the menu costs one server call per 15 seconds.
- The token page checks for updates every 5 seconds while the tea is being made (10 seconds after 2 minutes, 15 seconds once ready), pauses while the phone screen is off, stops once collected, and backs off if the server is busy.
- Customers don't use live (Realtime) connections; only the KOT screen does.
- An index keeps the "N orders ahead of you" count fast.

Plan limits to keep in mind:
- **Vercel Hobby** is for personal, non-commercial use and includes 1 million function calls a month (about 25,000 orders). Before the shop uses it for real business, upgrade the Vercel team to **Pro**.
- **Supabase Free** allows 200 live connections (the KOT screens use 1–2) and pauses a project after a week with little activity; a shop that takes orders daily stays active. Supabase **Pro** adds daily backups.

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

## Daily WhatsApp summary

Owners turn it on in **Settings → Daily sales summary on WhatsApp** by entering their number.
Every night at about 11 pm India time, Vercel runs `/api/cron/daily-summary`, which sends each shop
that had QR orders that day a WhatsApp message. Shops with no orders get nothing (each message costs money).
The **Sales report** page also has a free **Share on WhatsApp** button that works without any setup.

Setup:
1. In Meta for Developers, create an app with WhatsApp, add and verify a business phone number,
   and create a permanent access token (System user). Put it in `WHATSAPP_TOKEN`, and the number's ID in `WHATSAPP_PHONE_NUMBER_ID`.
2. In WhatsApp Manager → Message templates, create a **Utility** template named `paytoken_daily_summary`, language **English**, body:

   ```
   Daily sales summary for {{1}} on {{2}}:
   Sales: ₹{{3}} from {{4}} orders
   Items sold: {{5}}
   Top item: {{6}}
   Busiest hour: {{7}}
   {{8}}
   ```
3. Set `CRON_SECRET` to a long random text in Vercel, then redeploy.

## Wait timer

The customer's token page shows "Ready in about N min". It is worked out from how quickly the shop
finished its recent orders today (the median time between orders being marked Ready or handed over),
multiplied by the orders ahead. Until a shop has a few finished orders it assumes 1.5 minutes per order.

## Clients (Paytoken team)

Open **/admin/clients** (needs your account ID in `PLATFORM_ADMIN_IDS`).

- **Add a new client:** shop name, type (tea, bakery, tiffin, juice), owner's email and WhatsApp, plan. This creates the
  owner's login, their shop with a sample menu for that type, and a short link like `/ravi-tea`. Then tap
  **Send welcome on WhatsApp**: the owner opens the link, sets a password and lands in their dashboard.
  The link works once, for about an hour; **New login link** makes another.
  For the link to open the welcome page directly, add `https://YOUR-SITE/welcome` under
  Supabase → Authentication → URL Configuration → Redirect URLs (otherwise it lands on the home page and is forwarded).
- **Record payment:** saves the amount and extends "paid until" by 1/3/6/12 months. Overdue and "renews soon" shops are flagged.
- **Pause / Resume:** a paused shop's customers see "ordering is paused"; the owner sees a renew notice.
- **Shop's bank (Cashfree Easy Split):** add the owner's bank account or UPI ID and PAN. Once Cashfree marks it ACTIVE,
  each customer payment is split at checkout and the shop's share (default 100%, editable) settles to the shop's own bank.
  Easy Split has to be switched on for your Cashfree account by Cashfree support first. Paytoken keeps only the last 4 digits.
