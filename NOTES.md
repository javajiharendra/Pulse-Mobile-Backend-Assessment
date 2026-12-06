# Pulse – Technical Notes

## 1. Architecture
The project contains two main components:

- Mobile: React Native, Expo, and TypeScript.
- Backend: Node.js, Express.js, and TypeScript.

The mobile application communicates with the backend through REST APIs.

## 2. Technical Decisions

### Authentication
Mock OTP authentication is used instead of a real SMS provider.

### Wallet
Wallet balance and mock top-ups are managed by the backend.

### Call Management
Calls are simulated without real audio communication.

### Billing
The backend controls call billing.

- ₹1 is charged when a call starts.
- Each newly started minute costs another ₹1.
- Repeated heartbeats within the same minute do not cause duplicate charges.

### Heartbeat
The mobile application sends periodic heartbeat requests to track call duration and billing.

## 3. Testing
The following features were tested successfully:

- OTP generation and verification.
- Wallet balance and top-up.
- Listener listing.
- Call creation.
- Call termination.
- Minute-based wallet deductions.
- Duplicate heartbeat protection.
- Android mobile application.

## 4. AI Assistance and Manual Correction
AI assistance was used for development guidance and debugging.

During development, the call creation request initially used `listenerId`, while the backend expected `listener_id`.

I manually corrected the field name and tested the call creation successfully.

## 5. Limitations
- Data is stored in memory and resets when the backend restarts.
- OTP is simulated.
- No real payment gateway is integrated.
- No real audio calling is implemented.

## 6. Future Improvements
- Add database persistence.
- Improve authentication security.
- Integrate a payment gateway.
- Implement real-time audio calling.
- Add automated tests.