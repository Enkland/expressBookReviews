# Express Book Reviews — Final Project

Server-side online bookstore built with Node.js, Express, express-session, JSON Web Tokens and Axios.
Forked from [ibm-developer-skills-network/expressBookReviews](https://github.com/ibm-developer-skills-network/expressBookReviews).

Author: Enkopazion Teshome — B.Sc. Computer Engineering, American University of Ras Al Khaimah (AURAK)

## Install and run

```bash
cd final_project
npm install
node index.js          # or: npm start (uses nodemon)
```

The server listens on `http://localhost:5000` (override with `PORT`).
Optional environment variables: `JWT_SECRET` (defaults to a random secret generated at startup),
`BOOKSHOP_URL` (base URL used by the Axios functions in `general.js`).

## Data

Books come from `final_project/router/booksdb.js`, an object keyed by ISBN (`1` to `10`).
Each book has `author`, `title` and `reviews` (an object of `username: review`).
Data is held in memory, so it resets when the server restarts.

## Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | – | All books |
| GET | `/isbn/:isbn` | – | Book by ISBN |
| GET | `/author/:author` | – | Books by author (case-insensitive exact match) |
| GET | `/title/:title` | – | Books by title (case-insensitive exact match) |
| GET | `/review/:isbn` | – | Reviews for a book |
| POST | `/register` | – | Register `{ "username", "password" }` |
| POST | `/customer/login` | – | Log in; stores a JWT in the session (cookie `connect.sid`) |
| PUT | `/customer/auth/review/:isbn` | session | Add or update your review `{ "review": "..." }` (also accepts `?review=`) |
| DELETE | `/customer/auth/review/:isbn` | session | Delete your review |
| GET | `/async/books`, `/async/isbn/:isbn`, `/async/author/:author`, `/async/title/:title` | – | Same lookups served through the Axios functions |

Status codes: `200` OK, `201` created, `400` missing or invalid input, `401` wrong credentials,
`403` not logged in, `404` not found, `409` username taken.

## Authentication

This follows the starter project's design: `POST /customer/login` signs a JWT (1 hour expiry) and stores it in
`req.session.authorization`. The middleware in `index.js` verifies it for every `/customer/auth/*` route and sets
`req.user`. With cURL, keep the session cookie in a cookie jar:

```bash
curl -c cookies.txt -X POST http://localhost:5000/customer/login -H "Content-Type: application/json" -d '{"username":"enko_test","password":"SecurePass123!"}'
curl -b cookies.txt -X PUT http://localhost:5000/customer/auth/review/1 -H "Content-Type: application/json" -d '{"review":"Great book"}'
```

Passwords are hashed with Node's built-in `crypto.scrypt` and a random per-user salt, compared with
`crypto.timingSafeEqual`, and never returned by the API. Passwords must be at least 8 characters.

## general.js — Axios functions (Tasks 10–13)

`final_project/router/general.js` exports four async/await functions that make real HTTP requests with Axios:

- `getAllBooks()` → `GET /`
- `getBookByISBN(isbn)` → `GET /isbn/:isbn`
- `getBooksByAuthor(author)` → `GET /author/:author`
- `getBooksByTitle(title)` → `GET /title/:title`

Each returns the response data or throws an `Error` carrying the server's message and HTTP status.
With the server running, `node router/general.js` calls all four and prints the results.

## Concurrent access

Node runs each request handler on a single thread, and every read-modify-write of the shared in-memory data
runs without an `await` in between, so two requests can never interleave inside one update. Specifically:

- Reviews are stored per username (`book.reviews[username]`), so users writing reviews at the same time never overwrite each other, and a user can only change or delete their own review.
- Registration hashes the password asynchronously, then checks the username again right before saving, so only one of several simultaneous registrations of the same name succeeds.

This is in-memory state for a single process. There is no database and no transaction guarantee across
multiple server processes or restarts.

`final_project/test/concurrency_test.js` checks both cases against a running server
(20 parallel registrations of one username → exactly one `201`; 10 users reviewing one book at once → all 10 kept).

## Testing

`submission/` holds the exact cURL commands and their actual output for each assignment question:
`githubrepo`, `getallbooks`, `getbooksbyISBN`, `getbooksbyauthor`, `getbooksbytitle`, `getbookreview`,
`register`, `login`, `reviewadded`, `deletereview`, plus `generaljs_test` and `concurrency_test`.
`submission/ANSWERS.md` collects every answer (command + output) in one place, ready to paste.

## Files changed from the starter

- Modified: `final_project/index.js`, `final_project/router/auth_users.js`, `final_project/router/general.js`, `final_project/package.json`, `README.md`
- Added: `final_project/package-lock.json`, `final_project/test/concurrency_test.js`, `submission/*`
