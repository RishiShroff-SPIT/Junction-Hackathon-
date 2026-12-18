# PartRelay

PartRelay connects factories, dealers and repair shops in the Nagpur industrial area. The buyer and supplier interfaces use the same API and database.

## Run on your laptop

Use Node.js 24 or newer. Extract this entire archive. On Windows double-click Start PartRelay.cmd, or run `node server.mjs` from the extracted folder. Open http://127.0.0.1:8151 in two separate tabs. Keep the terminal open. No npm installation is needed for local use. The server listens only on the same computer. Stop with Ctrl+C. Restart from the same directory to keep your data in partrelay.sqlite. Keep that database private.

## Demonstration

1. In the first tab select Supplier, create a supplier account, then choose Paste stock. Paste these three lines without a header.

```
Deep Groove Ball Bearing,SKF 6205,2,350
Inductive Proximity Sensor,LJ12A3,6,480
Timing Belt,HTD 5M,4,620
```

2. In a separate tab select Buyer and create a different username. Select the same industrial area. Search for 6205. Open the listing and request a pickup.
3. Check Requests on the supplier tab. Confirm stock and enter the collection address, contact and preparation time. The available count drops immediately on the server. Accept in the buyer tab and mark collected after handoff. Cancellation releases held stock.
4. Post an urgent request for a missing part. All supplier accounts can see the company name and request details until one supplier offers stock. The first offer takes the request. Confirm the offer on the buyer tab. For stock found offline the supplier is responsible for setting it aside.
5. To sign out or enable desktop notifications, select your company initials. New activity appears on Requests. Mark all as read clears the badge.

## Scope

Sessions are per tab and expire in 12 hours. Active pages poll every three seconds. Background tabs can be throttled. Desktop alerts require browser permission and a supported browser. No closed-browser push, SMS or email. Addresses, prices, company names and stock are supplier-entered. Distances are approximate. Holds remain until cancelled or collected. Urgent deadlines are advisory.

## Development

Run `node test.mjs` for integration tests using an isolated in-memory SQLite database. The local server reads relay.html, public/, api.mjs and drizzle/*.sql. The Sites build uses worker/index.ts and the same API with D1. Hosted accounts are bound to the signed-in Sites identity. Only people with Site access can register. Local and hosted databases are separate. The hosted application requires the platform identity headers from the trusted Sites gateway. Do not expose the development server to the Internet. Before operating an open marketplace, plan account recovery, supplier verification, abuse controls, backups and retention.

For a Sites build, install with `npm ci`, then run `npm run build`. Database declarations are in db/schema.ts. After modifying the schema use `npm run db:generate` and preserve all existing migrations. Site registration and deployment are managed separately. The local version does not need deployment credentials.
