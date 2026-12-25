# Stickman Duel Online

A browser-based, real-time 2-player stickman fighting game. Players join the same room from different devices using a five-character code.

## Run locally

1. Install Node.js 18 or newer.
2. In this folder, run:
   ```bash
   npm install
   npm start
   ```
3. Open `http://localhost:3000`.

To test on two devices on the same Wi-Fi, open `http://YOUR_COMPUTER_LAN_IP:3000` on both devices. Allow the app through your computer firewall if prompted.

## Put it online

Deploy this folder as a **Node web service** on a host such as Render:

- Build command: `npm install`
- Start command: `npm start`
- Runtime: Node
- No database or environment variables required for this starter.

After deployment, open the public HTTPS URL on both devices. Player 1 selects **Create Room** and shares the code; Player 2 enters it and selects **Join Fight**.

## Controls

- Move: Left/Right arrows or A/D
- Jump: Up arrow or W
- Attack: Space
- Touch devices: on-screen buttons

## Notes

The server relays room membership and runs the simple game simulation. This is a starter game, not a production anti-cheat system. Rooms are held in memory, so they disappear when the server restarts; use a single server instance for this version.
