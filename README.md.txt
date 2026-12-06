# Pulse – Mobile + Backend Engineering Assessment

## Project Overview
Pulse is a simulated paid audio-call application built using React Native, Expo, TypeScript, Node.js, and Express.

Users can log in using mock OTP authentication, manage wallet balance, add mock money, and make simulated paid calls with listener Asha.

## Technology Stack
- React Native
- Expo
- TypeScript
- Node.js
- Express.js
- REST APIs

## Features
- Mock OTP login
- Wallet balance
- Mock wallet top-up
- Listener listing
- Start and end calls
- ₹1 per started minute billing
- Periodic heartbeat requests
- Duplicate billing protection
- Automatic call termination when wallet balance is insufficient

## Project Structure
```text
Pulse/
├── mobile/
│   └── App.tsx
├── backend/
│   ├── src/
│   │   └── server.ts
│   └── package.json
├── README.md
└── NOTES.md
```

## How to Run

### Backend
```bash
cd backend
npm install
npm run dev
```

### Mobile
Open another terminal:
```bash
cd mobile
npm install
npx expo start
```

Scan the QR code using Expo Go on your Android phone.

Ensure your phone and laptop are connected to the same Wi-Fi network. Update the API address in `App.tsx` if your laptop's IP address changes.

## Test Account
Phone: `+910000000001`

The development OTP is returned by the backend.

## Billing Logic
- ₹1 is charged when a call starts.
- Each newly started minute costs another ₹1.
- Heartbeats track call duration.
- Duplicate heartbeats do not charge twice.
- Calls automatically end when the wallet cannot cover the next minute.

## Limitations
- Wallet and call data are stored in memory.
- Data resets when the backend restarts.
- OTP, payments, and calls are simulated.
- No real audio or payment integration is included.

## Assessment
Pulse Mobile + Backend Engineering Assessment  
Assessment ID: `KNV-ENG-2026-001`