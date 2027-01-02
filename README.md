# Lothalt

For contract packers who pack by hand. A tablet looks down at the packing table and checks each box for this job's label, barcode, lot code and date. It says pass, stop, or can't read it. "Can't read it" is never a pass.

It checks the label and its codes only. It doesn't check contents or allergens, and never says that a product is safe.

![A stop at the table: one wrong character in the lot code](docs/screenshots/stop.png)

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5247
```

The database is made on first start. "Try it with practice boxes" on the home page opens a sample workspace with 14 pictures of made-up boxes, without an account or a camera. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. The camera works only over https, or on your own computer. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `SMTP_URL` | Messages stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Messages from the contact page go to the outbox |

## Where the pictures go
Nowhere. The barcode reader and the print reader run in the tablet's browser, from the app's own address. Only the readings are saved. An owner can choose to save pictures of boxes that were stopped or not readable. A browser test watches every request while the camera runs.

## How often is it right?
Nobody has tried it on a real packing line. The test used 3,240 pictures made by a program, in 12 jobs the checker had not seen. The checker was frozen first, and then scored. After that it was changed once, because it could miss one changed figure in a net weight, and a letter O in place of a zero. It was frozen again and scored a second time on the same pictures. The table has the second score. The first was 0 wrong boxes passed and 88 good boxes held. One job could not start, because its first box or artwork was refused. Its 270 pictures are left out below.

| Check, on the same pictures | Wrong boxes passed | Good boxes held |
|---|---|---|
| Lothalt | 0 of 2,200 | 96 of 550 |
| Barcode alone | 1,374 of 2,200 | 0 of 550 |
| Barcode, and codes read as text | 267 of 2,200 | 12 of 550 |

Lothalt holds many more good boxes than the simpler checks: 17 in 100. Light that shines back from the label is the weak spot. It held 52 of 55 good boxes. In all other pictures it was 44 of 495. And 0 of 2,200 does not mean it can never happen.

A smaller set has only the closest faults: a letter O for a zero, a letter I for a one, and one other figure in a line such as the net weight. 0 of 117 passed, and 19 of 154 good boxes were held. The first version let 13 of the 117 pass. One of the 12 jobs in it is left out, because the new checker refused its first box.

The method page in the app has every fault, every kind of picture, and the pictures beyond the limits.

## Tests
```sh
npm run typecheck
npm test                       # checker, API, isolation between workspaces
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
```

## Where things are
| Folder | What |
|---|---|
| `src/engine` | The checker: finds the barcode, lays the picture over the artwork, compares print and colour, compares and reads the codes, and knows when a new box has come. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Jobs, approvals, runs, the log, the report, screens and API |
| `src/server` | Accounts, workspaces, plans, mail |
| `migrations` | Database changes, run on start |
| `models` | The print reader and its licence. We trained nothing |
| `study` | Makes the tuning boxes and the practice boxes, runs the checker over a folder, and scores it |
| `tools` | Copies the readers into `public/reader`, and takes the pictures for the site |
| `brand` | Logo and colours |

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
