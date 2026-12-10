// Bulk problem seeder. Safe to re-run: skips problems whose slug already exists.
// Expected outputs are COMPUTED from reference solutions below (no hand-typed answers).
//
// Needs an ADMIN account (see README step: UPDATE "User" SET role='ADMIN' WHERE email='...').
//
//   BACKEND_URL=https://your-api.onrender.com LOGIN=you@mail.com PASSWORD=pass node server/scripts/seed-problems.mjs
//   DRY_RUN=1 node server/scripts/seed-problems.mjs     (prints generated tests, no network)

const DRY = !!process.env.DRY_RUN;
const BASE = (process.env.BACKEND_URL || "").replace(/\/$/, "");
const LOGIN = process.env.LOGIN;
const PASSWORD = process.env.PASSWORD;
if (!DRY && (!BASE || !LOGIN || !PASSWORD)) {
  console.error("Set BACKEND_URL, LOGIN and PASSWORD (or DRY_RUN=1).");
  process.exit(1);
}

// deterministic PRNG so re-runs generate identical tests
let seed = 12345;
const rnd = (a, b) => { seed = (seed * 1664525 + 1013904223) % 4294967296; return a + (seed % (b - a + 1)); };
const arr = (n, lo, hi) => Array.from({ length: n }, () => rnd(lo, hi));
const nums = (a) => a.join(" ");

const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

const problems = [
  {
    title: "Sum of Two Numbers", slug: "sum-of-two-numbers", difficulty: "EASY", tags: ["math", "basics"],
    statement: "Read two integers A and B and print their sum.\n\nInput: two integers separated by a space.\nOutput: A + B.",
    constraints: "-10^9 <= A, B <= 10^9", hints: ["Use a 64-bit integer type (long long / long)."],
    solve: (s) => { const [a, b] = s.trim().split(/\s+/).map(Number); return String(a + b); },
    samples: [["2 3\n", "2 + 3 = 5"], ["-5 10\n", "-5 + 10 = 5"]],
    hidden: ["1000000000 1000000000\n", "0 0\n", "-1000000000 -1000000000\n", `${rnd(1, 999999)} ${rnd(1, 999999)}\n`],
  },
  {
    title: "Even or Odd", slug: "even-or-odd", difficulty: "EASY", tags: ["math", "basics"],
    statement: "Read an integer N. Print EVEN if N is even, otherwise print ODD.",
    constraints: "-10^9 <= N <= 10^9", hints: ["Check N % 2. In some languages -3 % 2 is -1, so compare with 0."],
    solve: (s) => (Number(s.trim()) % 2 === 0 ? "EVEN" : "ODD"),
    samples: [["4\n", "4 is divisible by 2"], ["7\n", "7 is not divisible by 2"]],
    hidden: ["-3\n", "0\n", "1000000000\n", "-1000000000\n"],
  },
  {
    title: "Maximum of Array", slug: "maximum-of-array", difficulty: "EASY", tags: ["arrays"],
    statement: "Read N, then N integers. Print the largest.\n\nInput: first line N, second line N integers.\nOutput: the maximum value.",
    constraints: "1 <= N <= 10^5, -10^9 <= a[i] <= 10^9", hints: ["Track the maximum while reading."],
    solve: (s) => { const t = s.trim().split(/\s+/).map(Number); return String(Math.max(...t.slice(1))); },
    samples: [["5\n1 9 3 7 2\n", "9 is the largest"], ["3\n-5 -2 -9\n", "-2 is the largest"]],
    hidden: ["1\n42\n", "4\n10 10 10 10\n", `8\n${nums(arr(8, -100, 100))}\n`, `20\n${nums(arr(20, -1000000, 1000000))}\n`],
  },
  {
    title: "Factorial", slug: "factorial", difficulty: "MEDIUM", tags: ["math", "loops"],
    statement: "Read an integer N and print N! (N factorial).",
    constraints: "0 <= N <= 20", hints: ["0! = 1.", "20! fits in a signed 64-bit integer."],
    solve: (s) => { let r = 1n; for (let i = 2n; i <= BigInt(s.trim()); i++) r *= i; return r.toString(); },
    samples: [["5\n", "5! = 120"], ["0\n", "0! = 1"]],
    hidden: ["1\n", "10\n", "15\n", "20\n"],
  },
  {
    title: "Palindrome Check", slug: "palindrome-check", difficulty: "MEDIUM", tags: ["strings"],
    statement: "Read a string S (no spaces). Print YES if it reads the same forwards and backwards, otherwise NO.",
    constraints: "1 <= |S| <= 10^5, lowercase letters", hints: ["Compare characters from both ends moving inwards."],
    solve: (s) => { const t = s.trim(); return t === [...t].reverse().join("") ? "YES" : "NO"; },
    samples: [["madam\n", "madam reversed is madam"], ["hello\n", "hello reversed is olleh"]],
    hidden: ["a\n", "abccba\n", "abca\n", "racecars\n"],
  },
  {
    title: "Reverse a String", slug: "reverse-a-string", difficulty: "EASY", tags: ["strings"],
    statement: "Read a string S (no spaces) and print it reversed.",
    constraints: "1 <= |S| <= 10^5", hints: ["Iterate from the last character to the first."],
    solve: (s) => [...s.trim()].reverse().join(""),
    samples: [["hello\n", "hello reversed"], ["peakcoder\n", "peakcoder reversed"]],
    hidden: ["a\n", "abcdef\n", "zzzz\n", "level\n"],
  },
  {
    title: "Count Vowels", slug: "count-vowels", difficulty: "EASY", tags: ["strings"],
    statement: "Read a lowercase string S (no spaces) and print how many vowels (a, e, i, o, u) it contains.",
    constraints: "1 <= |S| <= 10^5", hints: ["Check each character against 'aeiou'."],
    solve: (s) => String([...s.trim()].filter((c) => "aeiou".includes(c)).length),
    samples: [["education\n", "e, u, a, i, o = 5"], ["rhythm\n", "no vowels"]],
    hidden: ["aeiou\n", "bcdfg\n", "programming\n", "competitiveprogramming\n"],
  },
  {
    title: "Sum of Digits", slug: "sum-of-digits", difficulty: "EASY", tags: ["math", "loops"],
    statement: "Read a non-negative integer N and print the sum of its digits.",
    constraints: "0 <= N <= 10^18", hints: ["Use N % 10 and N / 10, or read N as a string."],
    solve: (s) => String([...s.trim()].reduce((a, c) => a + Number(c), 0)),
    samples: [["123\n", "1 + 2 + 3 = 6"], ["9045\n", "9 + 0 + 4 + 5 = 18"]],
    hidden: ["0\n", "7\n", "999999999999999999\n", "1000000000000000000\n"],
  },
  {
    title: "Prime Check", slug: "prime-check", difficulty: "MEDIUM", tags: ["math", "number-theory"],
    statement: "Read an integer N. Print PRIME if N is a prime number, otherwise print NOT PRIME.",
    constraints: "1 <= N <= 10^9", hints: ["Only test divisors up to sqrt(N).", "1 is not prime."],
    solve: (s) => (isPrime(Number(s.trim())) ? "PRIME" : "NOT PRIME"),
    samples: [["7\n", "7 has no divisors other than 1 and 7"], ["12\n", "12 = 3 x 4"]],
    hidden: ["1\n", "2\n", "999999937\n", "1000000000\n"],
  },
  {
    title: "GCD of Two Numbers", slug: "gcd-of-two-numbers", difficulty: "MEDIUM", tags: ["math", "number-theory"],
    statement: "Read two positive integers A and B and print their greatest common divisor.",
    constraints: "1 <= A, B <= 10^18 (fits in 64-bit)", hints: ["Euclid's algorithm: gcd(a, b) = gcd(b, a % b)."],
    solve: (s) => { const [a, b] = s.trim().split(/\s+/).map(BigInt); const g = (x, y) => (y === 0n ? x : g(y, x % y)); return g(a, b).toString(); },
    samples: [["12 18\n", "common divisors 1,2,3,6 -> 6"], ["17 5\n", "coprime -> 1"]],
    hidden: ["100 10\n", "1 1\n", "1000000000000000000 500000000000000000\n", "270 192\n"],
  },
  {
    title: "Nth Fibonacci Number", slug: "nth-fibonacci-number", difficulty: "MEDIUM", tags: ["math", "dp"],
    statement: "The Fibonacci sequence is F(0)=0, F(1)=1, F(n)=F(n-1)+F(n-2). Read N and print F(N).",
    constraints: "0 <= N <= 80", hints: ["Iterate with two variables.", "Use a 64-bit integer."],
    solve: (s) => { let a = 0n, b = 1n; for (let i = 0; i < Number(s.trim()); i++) [a, b] = [b, a + b]; return a.toString(); },
    samples: [["6\n", "0,1,1,2,3,5,8 -> F(6)=8"], ["10\n", "F(10)=55"]],
    hidden: ["0\n", "1\n", "50\n", "80\n"],
  },
  {
    title: "FizzBuzz", slug: "fizzbuzz", difficulty: "EASY", tags: ["loops", "basics"],
    statement: "Read N. For each i from 1 to N print on its own line: FizzBuzz if i is divisible by 3 and 5, Fizz if by 3, Buzz if by 5, otherwise the number i.",
    constraints: "1 <= N <= 1000", hints: ["Check divisibility by 15 first."],
    solve: (s) => { const n = Number(s.trim()); const o = []; for (let i = 1; i <= n; i++) o.push(i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : String(i)); return o.join("\n"); },
    samples: [["5\n", "1, 2, Fizz, 4, Buzz"], ["15\n", "ends with FizzBuzz"]],
    hidden: ["1\n", "3\n", "30\n", "100\n"],
  },
  {
    title: "Second Largest Element", slug: "second-largest-element", difficulty: "MEDIUM", tags: ["arrays"],
    statement: "Read N, then N integers (at least two distinct values exist). Print the second largest DISTINCT value.",
    constraints: "2 <= N <= 10^5", hints: ["Track the largest and second largest in one pass."],
    solve: (s) => { const t = s.trim().split(/\s+/).map(Number).slice(1); const u = [...new Set(t)].sort((a, b) => b - a); return String(u[1]); },
    samples: [["5\n4 9 9 2 7\n", "distinct: 9,7,4,2 -> 7"], ["2\n-1 -2\n", "-2"]],
    hidden: ["3\n5 5 1\n", `10\n${nums([...arr(9, 1, 50), 100])}\n`, "6\n10 20 30 40 50 60\n", "4\n7 7 7 8\n"],
  },
  {
    title: "Binary Search", slug: "binary-search", difficulty: "MEDIUM", tags: ["binary-search", "arrays"],
    statement: "Read N, a sorted (ascending, distinct) array of N integers, then a target T. Print the 0-based index of T, or -1 if it is absent.",
    constraints: "1 <= N <= 10^5", hints: ["Maintain lo/hi and halve the range each step: O(log N)."],
    solve: (s) => { const t = s.trim().split(/\s+/).map(Number); const n = t[0]; const a = t.slice(1, 1 + n); return String(a.indexOf(t[1 + n])); },
    samples: [["5\n1 3 5 7 9\n7\n", "7 is at index 3"], ["4\n2 4 6 8\n5\n", "5 is absent"]],
    hidden: ["1\n10\n10\n", "1\n10\n3\n", "6\n-9 -4 0 2 8 15\n-9\n", "6\n-9 -4 0 2 8 15\n15\n"],
  },
  {
    title: "Pair With Given Sum", slug: "pair-with-given-sum", difficulty: "MEDIUM", tags: ["arrays", "hashing"],
    statement: "Read N, N integers, then a target K. Print YES if two DIFFERENT positions i != j exist with a[i] + a[j] = K, otherwise NO.",
    constraints: "2 <= N <= 10^5", hints: ["Store seen values in a hash set and look for K - x."],
    solve: (s) => { const t = s.trim().split(/\s+/).map(Number); const n = t[0]; const a = t.slice(1, 1 + n); const k = t[1 + n]; const seen = new Set(); for (const x of a) { if (seen.has(k - x)) return "YES"; seen.add(x); } return "NO"; },
    samples: [["5\n2 7 11 15 1\n9\n", "2 + 7 = 9"], ["3\n1 2 3\n10\n", "no pair"]],
    hidden: ["2\n5 5\n10\n", "2\n5 6\n10\n", "4\n-3 4 3 90\n0\n", "6\n1 2 3 4 5 6\n11\n"],
  },
  {
    title: "Balanced Parentheses", slug: "balanced-parentheses", difficulty: "HARD", tags: ["stack", "strings"],
    statement: "Read a string made only of ( ) [ ] { }. Print YES if the brackets are balanced and properly nested, otherwise NO.",
    constraints: "1 <= |S| <= 10^5", hints: ["Use a stack: push openers, pop and match on closers."],
    solve: (s) => { const st = []; const m = { ")": "(", "]": "[", "}": "{" }; for (const c of s.trim()) { if ("([{".includes(c)) st.push(c); else if (st.pop() !== m[c]) return "NO"; } return st.length ? "NO" : "YES"; },
    samples: [["{[()]}\n", "properly nested"], ["([)]\n", "interleaved -> not balanced"]],
    hidden: ["()\n", "(\n", ")(\n", "((()))[]{}\n"],
  },
  {
    title: "Maximum Subarray Sum", slug: "maximum-subarray-sum", difficulty: "HARD", tags: ["arrays", "dp"],
    statement: "Read N and N integers. Print the largest possible sum of a non-empty contiguous subarray.",
    constraints: "1 <= N <= 10^5, -10^4 <= a[i] <= 10^4", hints: ["Kadane's algorithm: best ending here = max(a[i], best + a[i])."],
    solve: (s) => { const a = s.trim().split(/\s+/).map(Number).slice(1); let best = a[0], cur = a[0]; for (let i = 1; i < a.length; i++) { cur = Math.max(a[i], cur + a[i]); best = Math.max(best, cur); } return String(best); },
    samples: [["9\n-2 1 -3 4 -1 2 1 -5 4\n", "subarray 4,-1,2,1 = 6"], ["3\n-3 -1 -2\n", "all negative -> -1"]],
    hidden: ["1\n5\n", "5\n1 2 3 4 5\n", `30\n${nums(arr(30, -50, 50))}\n`, `200\n${nums(arr(200, -10000, 10000))}\n`],
  },
  {
    title: "Count Primes up to N", slug: "count-primes-up-to-n", difficulty: "HARD", tags: ["math", "sieve"],
    statement: "Read N and print how many prime numbers are in the range [1, N].",
    constraints: "1 <= N <= 10^6", hints: ["Use the Sieve of Eratosthenes: O(N log log N)."],
    solve: (s) => { const n = Number(s.trim()); let c = 0; for (let i = 2; i <= n; i++) if (isPrime(i)) c++; return String(c); },
    samples: [["10\n", "2, 3, 5, 7 -> 4"], ["2\n", "only 2 -> 1"]],
    hidden: ["1\n", "100\n", "1000\n", "1000000\n"],
  },
].map((p) => {
  // build final tests with computed outputs
  const mk = (input, isSample, explanation) => ({ input, output: p.solve(input) + "\n", isSample, explanation });
  p.tests = [
    ...p.samples.map(([i, e]) => mk(i, true, e)),
    ...p.hidden.filter(Boolean).map((i) => mk(i, false)),
  ];
  return p;
});

async function json(res) { const t = await res.text(); try { return JSON.parse(t); } catch { return { raw: t }; } }

async function main() {
  if (DRY) {
    for (const p of problems) {
      console.log(`\n== ${p.title} [${p.difficulty}] (${p.tests.length} tests)`);
      for (const t of p.tests.slice(0, 2)) console.log(`  in: ${JSON.stringify(t.input.slice(0, 40))}  out: ${JSON.stringify(t.output.slice(0, 30))}`);
    }
    return;
  }

  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ emailOrUsername: LOGIN, password: PASSWORD }),
  });
  if (!loginRes.ok) { console.error("Login failed:", loginRes.status, await json(loginRes)); process.exit(1); }
  const token = (loginRes.headers.get("authorization") || "").split(" ")[1];
  if (!token) { console.error("No Authorization header returned (check CORS exposedHeaders)."); process.exit(1); }
  const auth = { Authorization: `Bearer ${token}` };
  console.log("Logged in.");

  const existingRes = await fetch(`${BASE}/problems`, { headers: auth });
  const existing = new Set(((await json(existingRes)).data || []).map((x) => x.titleSlug));

  let created = 0, skipped = 0;
  for (const p of problems) {
    if (existing.has(p.slug)) { console.log(`- skip "${p.title}" (exists)`); skipped++; continue; }
    const res = await fetch(`${BASE}/problems`, {
      method: "POST", headers: { "Content-Type": "application/json", ...auth },
      body: JSON.stringify({ title: p.title, titleSlug: p.slug, statement: p.statement, constraints: p.constraints, hints: p.hints, difficulty: p.difficulty, tags: p.tags, timeLimit: 2, memoryLimit: 256 }),
    });
    const data = await json(res);
    if (!res.ok) { console.error(`✗ ${p.title}:`, res.status, JSON.stringify(data)); continue; }
    const id = data.data?.id;
    console.log(`✓ "${p.title}" (${id})`);
    created++;

    for (const t of p.tests) {
      const form = new FormData();
      form.append("inputFile", new Blob([t.input], { type: "text/plain" }), "input.txt");
      form.append("outputFile", new Blob([t.output], { type: "text/plain" }), "output.txt");
      form.append("isSample", String(t.isSample));
      if (t.explanation) form.append("explanation", t.explanation);
      const tr = await fetch(`${BASE}/problems/${id}/testcases`, { method: "POST", headers: auth, body: form });
      if (!tr.ok) console.log(`   ✗ testcase failed`, tr.status, JSON.stringify(await json(tr)));
    }
  }
  console.log(`\nDone. created=${created} skipped=${skipped}`);
}

main().catch((e) => { console.error(e); process.exit(1); });