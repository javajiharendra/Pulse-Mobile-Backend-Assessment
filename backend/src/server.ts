import express from "express";
import cors from "cors";
import { randomInt, randomUUID } from "crypto";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 4000;
const CALLER = "+910000000001";

// --------------------
// DATA STORAGE
// --------------------

type User = {
  phone: string;
  balance: number;
};

type Call = {
  id: string;
  phone: string;
  listenerId: string;
  status: "active" | "ended";
  startedAt: number;
  endedAt?: number;
  billedMinutes: number;
};

const users = new Map<string, User>();

users.set(CALLER, {
  phone: CALLER,
  balance: 0
});

const otpStore = new Map<
  string,
  { code: string; expiresAt: number }
>();

const sessions = new Map<string, string>();
const calls = new Map<string, Call>();

const listeners = [
  { id: "asha", name: "Asha" }
];

// --------------------
// AUTH MIDDLEWARE
// --------------------

function authenticate(req: any, res: any, next: any) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  const phone = token ? sessions.get(token) : undefined;

  if (!phone) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  req.phone = phone;
  next();
}

// --------------------
// HEALTH CHECK
// --------------------

app.get("/health", (_req, res) => {
  res.json({
    status: "OK",
    service: "Pulse Backend"
  });
});

// --------------------
// REQUEST OTP
// --------------------

app.post("/auth/otp/request", (req, res) => {
  const { phone } = req.body;

  if (phone !== CALLER) {
    return res.status(400).json({
      error: "Use the seeded test caller number"
    });
  }

  const code = String(randomInt(100000, 1000000));

  otpStore.set(phone, {
    code,
    expiresAt: Date.now() + 5 * 60 * 1000
  });

  // Development-only mock OTP.
  console.log("Development OTP:", code);

  res.json({
    message: "OTP generated",
    devOtp: code
  });
});

// --------------------
// VERIFY OTP
// --------------------

app.post("/auth/otp/verify", (req, res) => {
  const { phone, code } = req.body;
  const saved = otpStore.get(phone);

  if (
    !saved ||
    saved.code !== String(code) ||
    Date.now() > saved.expiresAt
  ) {
    return res.status(400).json({
      error: "Invalid or expired OTP"
    });
  }

  otpStore.delete(phone);

  const token = randomUUID();
  sessions.set(token, phone);

  res.json({
    message: "Login successful",
    token,
    phone
  });
});

// --------------------
// GET WALLET
// --------------------

app.get("/wallet", authenticate, (req: any, res) => {
  const user = users.get(req.phone)!;

  res.json({
    phone: req.phone,
    balance: user.balance
  });
});

// --------------------
// WALLET TOP-UP
// --------------------

app.post("/wallet/topups", authenticate, (req: any, res) => {
  const amount = Number(req.body.amount);

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > 10000
  ) {
    return res.status(400).json({
      error: "Invalid top-up amount"
    });
  }

  const user = users.get(req.phone)!;
  user.balance += amount;

  res.json({
    message: "Top-up successful",
    balance: user.balance
  });
});

// --------------------
// GET LISTENERS
// --------------------

app.get("/listeners", authenticate, (_req, res) => {
  res.json(listeners);
});

// --------------------
// START CALL
// --------------------

app.post("/calls", authenticate, (req: any, res) => {
  const phone = req.phone;
  const { listener_id } = req.body;

  const user = users.get(phone)!;

  if (!listeners.some(l => l.id === listener_id)) {
    return res.status(404).json({
      error: "Listener not found"
    });
  }

  const existing = [...calls.values()].find(
    c => c.phone === phone && c.status === "active"
  );

  if (existing) {
    return res.status(409).json({
      error: "Call already active",
      call: existing
    });
  }

  if (user.balance < 1) {
    return res.status(400).json({
      error: "Insufficient balance. Please top up."
    });
  }

  // Prepay the first started minute.
  user.balance -= 1;

  const call: Call = {
    id: randomUUID(),
    phone,
    listenerId: listener_id,
    status: "active",
    startedAt: Date.now(),
    billedMinutes: 1
  };

  calls.set(call.id, call);

  res.status(201).json({
    message: "Call started",
    call,
    balance: user.balance
  });
});

// --------------------
// HEARTBEAT AND BILLING
// --------------------

app.post("/calls/:id/heartbeat", authenticate, (req: any, res) => {
  const phone = req.phone;
  const call = calls.get(String(req.params.id));

  if (!call || call.phone !== phone) {
    return res.status(404).json({
      error: "Call not found"
    });
  }

  const user = users.get(phone)!;

  if (call.status === "ended") {
    return res.json({
      status: "ended",
      balance: user.balance
    });
  }

  const elapsedSeconds =
    (Date.now() - call.startedAt) / 1000;

  const requiredMinutes = Math.ceil(
    elapsedSeconds / 60
  );

  const due = Math.max(
    0,
    requiredMinutes - call.billedMinutes
  );

  const charge = Math.min(due, user.balance);

  user.balance -= charge;
  call.billedMinutes += charge;

  // If a new minute cannot be prepaid,
  // end the call without any extra debit.
  if (call.billedMinutes < requiredMinutes) {
    call.status = "ended";
    call.endedAt = Date.now();
  }

  res.json({
    status: call.status,
    elapsedSeconds: Math.floor(elapsedSeconds),
    balance: user.balance,
    billedMinutes: call.billedMinutes
  });
});

// --------------------
// END CALL
// --------------------

app.post("/calls/:id/end", authenticate, (req: any, res) => {
  const call = calls.get(String(req.params.id));

  if (!call || call.phone !== req.phone) {
    return res.status(404).json({
      error: "Call not found"
    });
  }

  if (call.status === "active") {
    call.status = "ended";
    call.endedAt = Date.now();
  }

  res.json({
    message: "Call ended",
    status: call.status,
    balance: users.get(req.phone)!.balance
  });
});

// --------------------
// SERVER
// --------------------

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Pulse backend running on port ${PORT}`);
});