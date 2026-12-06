const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const hashPassword = require("./auth_users.js").hashPassword;
const crypto = require('crypto');
const public_users = express.Router();

// Base URL of the running bookshop server, used by the Axios client functions below.
const BASE_URL = process.env.BOOKSHOP_URL || `http://localhost:${process.env.PORT || 5000}`;

// Case-insensitive exact match, so "chinua achebe" finds "Chinua Achebe".
const sameText = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

// Returns { isbn: book } for every book whose `field` matches `value`.
const filterBooks = (field, value) => {
  const matches = {};
  for (const isbn of Object.keys(books)) {
    if (sameText(books[isbn][field], value)) matches[isbn] = books[isbn];
  }
  return matches;
};


public_users.post("/register", async (req,res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: "Username and password must be strings" });
  }
  if (!isValid(username)) {
    return res.status(409).json({ message: `User ${username} already exists` });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }
  try {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = await hashPassword(password, salt);
    // Hashing is asynchronous, so another request for the same username may have
    // completed in the meantime. Check again; the check and push below run without
    // yielding to the event loop, so only one of two simultaneous requests can win.
    if (!isValid(username)) {
      return res.status(409).json({ message: `User ${username} already exists` });
    }
    users.push({ username, passwordHash, salt });
    return res.status(201).json({ message: `User ${username} successfully registered. Now you can login` });
  } catch (err) {
    return res.status(500).json({ message: "Registration failed" });
  }
});

// Get the book list available in the shop
public_users.get('/',function (req, res) {
  return res.status(200).send(JSON.stringify(books, null, 4));
});

// Get book details based on ISBN
public_users.get('/isbn/:isbn',function (req, res) {
  const isbn = req.params.isbn;
  const book = books[isbn];
  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }
  return res.status(200).json(book);
 });

// Get book details based on author
public_users.get('/author/:author',function (req, res) {
  const matches = filterBooks('author', req.params.author);
  if (Object.keys(matches).length === 0) {
    return res.status(404).json({ message: `No books found by author ${req.params.author}` });
  }
  return res.status(200).json(matches);
});

// Get all books based on title
public_users.get('/title/:title',function (req, res) {
  const matches = filterBooks('title', req.params.title);
  if (Object.keys(matches).length === 0) {
    return res.status(404).json({ message: `No books found with title ${req.params.title}` });
  }
  return res.status(200).json(matches);
});

//  Get book review
public_users.get('/review/:isbn',function (req, res) {
  const isbn = req.params.isbn;
  const book = books[isbn];
  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }
  return res.status(200).json(book.reviews);
});


// ---------------------------------------------------------------------------
// Tasks 10-13: the same four lookups, done with Axios and async/await.
// Each function makes a real HTTP request to the server's endpoints above and
// returns the response data, or throws an Error with the server's message.
// ---------------------------------------------------------------------------

const toError = (error) => {
  const message = error.response && error.response.data && error.response.data.message
    ? error.response.data.message
    : error.message;
  const wrapped = new Error(message);
  wrapped.status = error.response ? error.response.status : 500;
  return wrapped;
};

// Task 10: get all books
async function getAllBooks() {
  try {
    const response = await axios.get(`${BASE_URL}/`);
    return response.data;
  } catch (error) {
    throw toError(error);
  }
}

// Task 11: get book details by ISBN
async function getBookByISBN(isbn) {
  try {
    const response = await axios.get(`${BASE_URL}/isbn/${encodeURIComponent(isbn)}`);
    return response.data;
  } catch (error) {
    throw toError(error);
  }
}

// Task 12: get books by author
async function getBooksByAuthor(author) {
  try {
    const response = await axios.get(`${BASE_URL}/author/${encodeURIComponent(author)}`);
    return response.data;
  } catch (error) {
    throw toError(error);
  }
}

// Task 13: get books by title
async function getBooksByTitle(title) {
  try {
    const response = await axios.get(`${BASE_URL}/title/${encodeURIComponent(title)}`);
    return response.data;
  } catch (error) {
    throw toError(error);
  }
}

// Routes that serve results through the Axios functions, so they can be tested with cURL.
const sendAsync = (lookup) => async (req, res) => {
  try {
    const data = await lookup(req);
    return res.status(200).json(data);
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message });
  }
};

public_users.get('/async/books', sendAsync(() => getAllBooks()));
public_users.get('/async/isbn/:isbn', sendAsync((req) => getBookByISBN(req.params.isbn)));
public_users.get('/async/author/:author', sendAsync((req) => getBooksByAuthor(req.params.author)));
public_users.get('/async/title/:title', sendAsync((req) => getBooksByTitle(req.params.title)));

module.exports.general = public_users;
module.exports.getAllBooks = getAllBooks;
module.exports.getBookByISBN = getBookByISBN;
module.exports.getBooksByAuthor = getBooksByAuthor;
module.exports.getBooksByTitle = getBooksByTitle;

// Run `node router/general.js` (with the server running) to exercise all four functions.
if (require.main === module) {
  (async () => {
    try {
      console.log("getAllBooks():", JSON.stringify(await getAllBooks(), null, 2));
      console.log("getBookByISBN('1'):", JSON.stringify(await getBookByISBN('1'), null, 2));
      console.log("getBooksByAuthor('Jane Austen'):", JSON.stringify(await getBooksByAuthor('Jane Austen'), null, 2));
      console.log("getBooksByTitle('Things Fall Apart'):", JSON.stringify(await getBooksByTitle('Things Fall Apart'), null, 2));
      await getBookByISBN('999').catch((e) => console.log(`getBookByISBN('999') error -> ${e.status}: ${e.message}`));
    } catch (error) {
      console.error("Request failed:", error.message);
      process.exitCode = 1;
    }
  })();
}
