# Coffee for Kishan

Personal Buy Me a Coffee style support page hosted on GitHub Pages and powered by self-hosted [YouPI-PG](https://github.com/youpi-pg/YouPI-PG).

## Architecture (Zero Secrets & Zero Public UPI ID in Static Site)

- **Static frontend (this repo):** Pure HTML, CSS, ES modules, and self-hosted OFL fonts (`Anybody`, `Instrument Sans`). No API keys, webhook secrets, or payee UPI IDs are stored in this repository.
- **Server-side bridge (`youpi-tip-api` on Oracle Cloud):** Keeps credentials and the receiving UPI ID private on the server, accepts any amount from ₹1 to ₹1,00,000 (up to 2 decimal places), generates dynamic QR codes and app launch links on demand, creates YouPI-PG checkout sessions with rotated `X-Merchant-Key`, verifies raw-body HMAC-SHA256 V2 webhooks, deduplicates by `X-Gateway-Delivery-Id`, and serves opt-in supporter notes without exposing emails or full UTRs.
- **Verification:** Read-only credit-alert email observation (`OBSERVED_SUCCESS` / `NOT_RECONCILED`) plus manual UTR / bank statement CSV reconciliation (`MANUAL_REVIEW` / `RECONCILED`).

## Supported Payment Methods

- **YouPI-PG UPI Checkout** (any amount ₹1+, tracked session + UTR submission)
- **Apps & Dynamic QR:** Server-generated QR code, downloadable PNG, plus deep links for Google Pay, PhonePe, Paytm, BHIM, Amazon Pay, CRED, WhatsApp Pay, Navi, UPI Lite, and RuPay Credit on UPI
- **Bank Transfer / Cards / International:** Request flows for NEFT/IMPS/RTGS, Cards, PayPal, Wise (config slots in `config.js`)
