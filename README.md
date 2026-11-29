# UniMarket

A buy-and-sell marketplace for verified UT Tyler students. Students sign up with their school email, list textbooks, furniture, electronics and dorm gear, and meet up on campus to trade. No strangers, no shipping.

UniMarket is a Progressive Web App (PWA): it runs in any browser and can be added to a phone's home screen.

## Features

| Feature | What it does |
|---|---|
| Student verification | Sign up with a `@patriots.uttyler.edu` email and a 6-digit code |
| Browse and search | Search by title, description, category, author or ISBN; filter by category, condition, department and housing; sort by price or date |
| Item page | Up to 3 photos, price, condition, description, meeting spot and seller |
| Post an item | Sell form with photo uploads and textbook details (department, course, edition, author, ISBN) |
| ISBN lookup | Type or scan a textbook barcode to fill in the book details automatically (Open Library) |
| My Listings | Mark items sold, relist them, or remove them |
| Seller ratings | Rate a seller 1 to 5 stars with a comment; one rating per seller, and you can't rate yourself |
| Messaging | Private chat between a buyer and seller about a listing, with an inbox and unread counts |
| Profiles | Your own profile (edit, log out) and other students' profiles with their listings and ratings |
| Roommate finder | Post a roommate ad with budget, move-in date, lease length and on/off campus; filter by location and budget |
| Offers and reservations | Buyers make offers, sellers accept and reserve items, and unconfirmed reservations expire |
| Campus meetups | Suggested campus meeting spots and recurring seller availability |
| Saved items and alerts | Wishlist, recently viewed, saved searches, price alerts and notifications |
| Recommendations | Personalised suggestions (off unless the student turns them on) and textbook requests by class |
| Seller tools | Listing drafts, price guidance, duplicate listing and a listing overview |
| Community safety | Report and block users, disputes, a help center and support tickets |
| Moderation | Moderators can review reports and suspend accounts |
| Settings | Accessibility and appearance options, notification and privacy preferences |
| Login protection | At most 5 codes an hour, a 60-second wait between codes and 5 tries per code |

## Tech stack

- **Front end:** HTML, CSS and JavaScript (no framework)
- **Back end:** Node.js with Express
- **Database:** PostgreSQL (plain SQL, our own schema)
- **Other libraries:** `pg`, `cookie-parser`, `dotenv`, `multer` (photo uploads), `@ericblade/quagga2` (barcode scanning), `nodemailer` (email codes)

## Setup

You need **Node.js** (version 20 or newer), **PostgreSQL** and **Git** or **GitHub Desktop**.

### 1. Get the code

Clone this repo with GitHub Desktop, or run:

```
git clone https://github.com/casjack00-boop/Unicode.git
cd Unicode
npm install
```

### 2. Create a new, empty database

Open **SQL Shell (psql)** and log in as the `postgres` user, then run:

```sql
CREATE USER unimarket WITH PASSWORD 'choose-a-password';
CREATE DATABASE unimarket OWNER unimarket;
\c unimarket
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

The last line turns on the search add-on that Browse uses. It needs the `postgres` user, so run it before step 3.

### 3. Create the tables and sample data

Log in to SQL Shell again, this time with **Database:** `unimarket` and **Username:** `unimarket`. Then run these two lines (change the path to where your folder is):

```
\i 'C:/Users/YOURNAME/Documents/GitHub/Unicode/db/setup.sql'
\i 'C:/Users/YOURNAME/Documents/GitHub/Unicode/db/seed.sql'
```

`setup.sql` builds all 25 tables in the right order. It **only works on a new, empty database**: if it says the schema isn't empty, make a new database instead. `seed.sql` adds 4 sample students and 10 sample listings with photos. Run it once.

Use forward slashes `/` in the path.

### 4. Add your settings file

Create a file named `.env` in the main project folder:

```
DATABASE_URL=postgres://unimarket:choose-a-password@localhost:5432/unimarket
PORT=3000
```

To email the login codes, add a Gmail account and its 16-letter **app password** (no spaces):

```
GMAIL_USER=yourapp@gmail.com
GMAIL_APP_PASSWORD=abcdefghijklmnop
```

For local testing, set `UNIMARKET_MAIL_MODE=console` to print codes in the server window without sending email. Otherwise Gmail is selected when both credentials are present; Resend is also supported. An incomplete configuration without a working provider fails rather than printing codes. Production requires email delivery and rejects console mode.

Production also requires `UNIMARKET_CODE_SECRET`, a private 32-byte random key encoded as 64 hexadecimal characters. Generate it locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and store it in the deployment secret manager or ignored `.env`. Never commit it. Without a valid key, production code issuance and verification return 503. Keep the same key across app instances and restarts; rotating it invalidates outstanding codes but does not invalidate existing sessions. Development without a configured key uses a random process-local key. Pending codes from older versions or a development restart must be requested again.

Authentication throttles count valid-format requests before database access: per transport peer, 60 code requests and 200 verification submissions per 10 minutes; per process, 120 code requests and 600 verification submissions per minute. Each account may request ten codes per rolling hour with a 60-second minimum interval. Each code expires after ten minutes and permits five incorrect attempts; across resends, ten incorrect attempts per account are allowed using a conservative 70-minute window based on code issuance time. Both requesting and verifying are blocked when that account budget is exhausted. Attempts persist in PostgreSQL across restarts and successful sign-ins; existing sessions are unaffected. Excess requests receive HTTP 429 with a Retry-After header. IPv6 /64 addresses share a counter; forwarded headers are not trusted. These bounded in-memory counters reset on restart and are not shared across replicas. Behind a reverse proxy, the proxy is the transport peer, so use a trusted-proxy/edge rate-limiting design before public deployment. Shared campus networks may require tuning. Expired codes older than 24 hours are pruned for the issuing account on successful code issuance; global retention maintenance is separate.

**Never commit `.env`.** It holds your passwords. `.gitignore` already keeps it, `node_modules` and `uploads` out of GitHub.

### 5. Start the server

```
node --watch server/index.js
```

Open **http://localhost:3000**. `--watch` restarts the server when you save a file.

### 6. Log in

Enter a UT Tyler email on the login page. With Gmail set up, the 6-digit code arrives by email (check Junk if it doesn't show up). Without Gmail, it prints in the Command Prompt window where the server is running:

```
[DEV] Verification code for you@patriots.uttyler.edu: 123456
```

## Project structure

```
db/
  setup.sql         runs every table script below in order (new database only)
  schema.sql        users, codes, sessions, listings, photos, ratings, roommate posts
  messaging.sql     conversations and messages (plus message-replies.sql)
  isbn.sql          ISBN column for textbook listings
  *.sql             offers, meetups, notifications, safety, reputation, support and more
  seed.sql          4 sample students, 10 sample listings and their photos
server/
  index.js          starts Express and connects all the routes
  db.js             PostgreSQL connection
  mail.js           emails the login codes (Gmail)
  requireUser.js    login check used by protected routes
  isbn.js           ISBN-10 / ISBN-13 validation
  routes/           auth, listings, photos, ratings, profiles, messages, books, roommates,
                    transactions, notifications, safety, moderation, support and more
public/             every page (HTML, CSS, JS) and images
test/               automated tests (run with npm test)
docs/               QA checklist and feature notes
uploads/            photos students upload (not committed)
```

## Security

- All SQL uses placeholders (`$1`, `$2`), never text pasted into a query, so it is protected from SQL injection.
- Login tokens are stored hashed (SHA-256), never in plain text.
- Only the owner can edit, sell or remove a listing or roommate post.
- Only the two people in a conversation can read it.
- Pages show user text with `textContent`, not `innerHTML`, so it is protected from script injection.
- Every form is checked again on the server, and the database has CHECK and UNIQUE rules as a backup.
- Photo uploads are limited to JPG, PNG and WEBP, 5 MB each, 3 per listing.
- Login codes are rate limited: 5 an hour, 60 seconds apart, 5 tries each.
- Suspended accounts are logged out and blocked.
- 119 automated tests (`npm test`).

## Known limitations

- UniMarket runs locally and is not hosted yet, so the "Get the app" QR code is a placeholder.
- Messaging works for item listings. The roommate finder's "Message them" button is coming soon.
- Live barcode scanning needs HTTPS or localhost.

## Team

| Name | Built |
|---|---|
| Cassidy | Project setup, landing page, sign-up and login, emailed login codes, seller ratings, roommate finder, listing photos, bug fixes and merging everyone's work |
| Tay | Item page and sample data |
| Kenny | Photo uploads |
| Cade | Browse, search and filters |
| Alaiya | Post an Item and My Listings |
| Gia | Profiles, messaging, ISBN lookup, offers and reservations, safety and moderation, settings, notifications and automated tests |

UT Tyler student project. Not an official university service.
