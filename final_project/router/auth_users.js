const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
let books = require("./booksdb.js");
const regd_users = express.Router();

// Registered users: { username, passwordHash, salt }. Plain-text passwords are never stored.
let users = [];

// Secret used to sign session JWTs. Set JWT_SECRET in the environment to keep
// tokens valid across restarts; otherwise a random secret is generated at startup.
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

// Password hashing with Node's built-in scrypt (no extra dependency).
const hashPassword = (password, salt) => new Promise((resolve, reject) => {
  crypto.scrypt(password, salt, 64, (err, key) => err ? reject(err) : resolve(key));
});

const isValid = (username)=>{ //returns boolean
  // A username is valid (available) when it is a non-empty string not already registered.
  if (typeof username !== 'string' || username.trim() === '') return false;
  return !users.some((user) => user.username === username);
}

const authenticatedUser = async (username,password)=>{ //returns boolean
  const user = users.find((u) => u.username === username);
  if (!user) return false;
  const candidate = await hashPassword(password, user.salt);
  return crypto.timingSafeEqual(candidate, user.passwordHash);
}

//only registered users can login
regd_users.post("/login", async (req,res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  try {
    if (!(await authenticatedUser(username, password))) {
      return res.status(401).json({ message: "Invalid login. Check username and password" });
    }
  } catch (err) {
    return res.status(500).json({ message: "Login failed" });
  }
  const accessToken = jwt.sign({ username }, JWT_SECRET, { expiresIn: 60 * 60 });
  req.session.authorization = { accessToken, username };
  return res.status(200).json({ message: "User successfully logged in", username });
});

// Add or update a book review (one review per user per book)
regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const book = books[isbn];
  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }
  const review = (req.body && req.body.review) || req.query.review;
  if (typeof review !== 'string' || review.trim() === '') {
    return res.status(400).json({ message: "Review text is required" });
  }
  // Reviews are keyed by username, so each user only ever writes their own entry
  // and concurrent reviews from different users cannot overwrite each other.
  const existed = Object.prototype.hasOwnProperty.call(book.reviews, req.user);
  book.reviews[req.user] = review.trim();
  return res.status(existed ? 200 : 201).json({
    message: existed
      ? `Review for ISBN ${isbn} updated by ${req.user}`
      : `Review for ISBN ${isbn} added by ${req.user}`,
    reviews: book.reviews
  });
});

// Delete the logged-in user's review for a book
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const book = books[isbn];
  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }
  if (!Object.prototype.hasOwnProperty.call(book.reviews, req.user)) {
    return res.status(404).json({ message: `No review by ${req.user} for ISBN ${isbn}` });
  }
  delete book.reviews[req.user];
  return res.status(200).json({
    message: `Review for ISBN ${isbn} by ${req.user} deleted`,
    reviews: book.reviews
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
module.exports.hashPassword = hashPassword;
module.exports.JWT_SECRET = JWT_SECRET;
