// Concurrency check against a running bookshop server on localhost:5000.
// 1) 20 simultaneous registrations of one username: exactly one should succeed.
// 2) 10 users log in and post reviews for the same book at the same time:
//    every review should be stored, none overwritten.
const BASE = "http://localhost:5000";

const post = (path, body, cookie) => fetch(BASE + path, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
  body: JSON.stringify(body),
});

(async () => {
  const regs = await Promise.all(
    Array.from({ length: 20 }, () => post("/register", { username: "race_user", password: "RacePass123!" }))
  );
  const codes = regs.map((r) => r.status);
  console.log("20 parallel registrations of 'race_user' ->",
    `${codes.filter((c) => c === 201).length} x 201, ${codes.filter((c) => c === 409).length} x 409`);

  const names = Array.from({ length: 10 }, (_, i) => `reader_${i}`);
  await Promise.all(names.map((u) => post("/register", { username: u, password: "ReaderPass123!" })));
  const cookies = await Promise.all(names.map(async (u) => {
    const r = await post("/customer/login", { username: u, password: "ReaderPass123!" });
    return r.headers.get("set-cookie").split(";")[0];
  }));
  const puts = await Promise.all(names.map((u, i) => fetch(`${BASE}/customer/auth/review/2`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookies[i] },
    body: JSON.stringify({ review: `Review from ${u}` }),
  })));
  console.log("10 parallel review PUTs on ISBN 2 ->", puts.map((r) => r.status).join(","));
  const reviews = await (await fetch(`${BASE}/review/2`)).json();
  const allKept = names.every((u) => reviews[u] === `Review from ${u}`);
  console.log(`Reviews stored for ISBN 2: ${Object.keys(reviews).length}; all intact: ${allKept}`);
})();
