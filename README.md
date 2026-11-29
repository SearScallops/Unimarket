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

## Tech stack

- **Front end:** HTML, CSS and JavaScript (no framework)
- **Back end:** Node.js with Express
- **Database:** PostgreSQL (plain SQL, our own schema)
- **Other libraries:** `pg`, `cookie-parser`, `dotenv`, `multer` (photo uploads), `@ericblade/quagga2` (barcode scanning)

## Setup

You need **Node.js** (version 20 or newer), **PostgreSQL** and **Git** or **GitHub Desktop**.

### 1. Get the code

Clone this repo with GitHub Desktop, or run:

```
git clone https://github.com/casjack00-boop/Unicode.git
cd Unicode
npm install
```

### 2. Create the database

Open **SQL Shell (psql)** and log in as the `postgres` user, then run:

```sql
CREATE USER unimarket WITH PASSWORD 'choose-a-password';
CREATE DATABASE unimarket OWNER unimarket;
```

### 3. Create the tables

Log in to SQL Shell again, this time with **Database:** `unimarket` and **Username:** `unimarket`. Then run these in order (change the path to where your folder is):

```
\i 'C:/Users/YOURNAME/Documents/GitHub/Unicode/db/schema.sql'
\i 'C:/Users/YOURNAME/Documents/GitHub/Unicode/db/messaging.sql'
\i 'C:/Users/YOURNAME/Documents/GitHub/Unicode/db/isbn.sql'
\i 'C:/Users/YOURNAME/Documents/GitHub/Unicode/db/seed.sql'
```

Use forward slashes `/` in the path. Run `seed.sql` **only once**, because running it again duplicates the sample listings.

If you already ran `seed.sql` before the photos were added, don't run it again. Copy only the `INSERT INTO listing_photos` block at the bottom of `seed.sql` into SQL Shell.

### 4. Add your settings file

Create a file named `.env` in the main project folder:

```
DATABASE_URL=postgres://unimarket:choose-a-password@localhost:5432/unimarket
PORT=3000
```

**Never commit `.env`.** It holds your database password. `.gitignore` already keeps it, `node_modules` and `uploads` out of GitHub.

### 5. Start the server

```
node --watch server/index.js
```

Open **http://localhost:3000**. `--watch` restarts the server when you save a file.

### 6. Log in

Enter a UT Tyler email on the login page. The 6-digit code is printed in the Command Prompt window where the server is running:

```
[DEV] Verification code for you@patriots.uttyler.edu: 123456
```

## Project structure

```
db/
  schema.sql        users, codes, sessions, listings, photos, ratings, roommate posts
  messaging.sql     conversations and messages
  isbn.sql          ISBN column for textbook listings
  seed.sql          4 sample students, 10 sample listings and their photos
server/
  index.js          starts Express and connects all the routes
  db.js             PostgreSQL connection
  requireUser.js    login check used by protected routes
  isbn.js           ISBN-10 / ISBN-13 validation
  routes/           auth, listings, photos, ratings, profiles, messages, books, roommates
public/             every page (HTML, CSS, JS) and images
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

## Known limitations

- Verification codes are printed in the server window instead of emailed. Sending real email needs an email service before UniMarket can go online.
- UniMarket runs locally and is not hosted yet, so the "Get the app" QR code is a placeholder.
- Messaging works for item listings. The roommate finder's "Message them" button is coming soon.
- Live barcode scanning needs HTTPS or localhost.

## Team

| Name | Built |
|---|---|
| Cassidy | Project setup, landing page, sign-up and login, seller ratings, roommate finder, listing photos, bug fixes and merging everyone's work |
| Tay | Item page and sample data |
| Kenny | Photo uploads |
| Cade | Browse, search and filters |
| Alaiya | Post an Item and My Listings |
| Gia | Profiles, messaging and ISBN lookup |

UT Tyler student project. Not an official university service.
