# Cashfree sandbox for image credits

Use an isolated test database and mock image generator. Sandbox charges are simulated but the credits can be spent in the connected workspace. Keep the sandbox keys out of production. There is no live payment mode.

1. Set CASHFREE_SANDBOX_APP_ID and CASHFREE_SANDBOX_SECRET in the backend environment, or in the root .env for development Compose. Use Cashfree test credentials only. Never put them in frontend variables.
2. Restart the API and frontend. The existing startup schema initializer creates credit_entries. Older usage is not backfilled.
3. Configure the test website domain as described in [Cashfree hosted checkout](https://www.cashfree.com/docs/payments/online/web/redirect). In the Cashfree sandbox dashboard, subscribe to payment success events at your public HTTPS test API endpoint /api/v1/billing/webhook. Use the unmodified request body for signature verification. Local checkout can also verify through the authenticated order check without a public webhook.
4. Sign in and open the profile menu, then Buy credits & view history (/credits). Choose Starter, enter a test mobile number and complete the sandbox checkout. Confirm that the balance increases by 500 once. If checkout is interrupted, use Check payment on the pending entry before starting a new order.
5. To allocate credits manually, sign in as admin, open /admin and select + Credits in the user list. Confirm the account and amount. This grant is independent of any payment.

The server defines the three test packages in backend/app/api/billing.py. The history shows the latest 100 account entries. Pending orders have no effect on the balance. The API checks Cashfree's order ID, customer, INR amount and paid status before posting a purchase. Webhook retries and checkout verification share the same conditional database update. Generation refunds restore credits for failed jobs and do not issue monetary refunds.
