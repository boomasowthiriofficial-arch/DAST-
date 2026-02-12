# Authenticated DAST Shield

A modern, web-based interface for running authenticated Dynamic Application Security Testing (DAST) scans.

## Features
- **Modern UI**: Dark-themed, responsive interface.
- **Automated Login**: Uses Playwright to handle complex authentication flows.
- **ZAP Integration**: Leverages OWASP ZAP for deep security scanning.
- **HTML Reports**: Generates detailed security reports.

## Prerequisites
- **Node.js**: v16 or higher.
- **OWASP ZAP**: Installed and added to PATH (or configured in `zap_manager.js`).
- **Playwright**: Browsers installed (`npx playwright install`).

## Setup
1. Clone / Copy the project.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Install Playwright browsers:
   ```bash
   npx playwright install chromium
   ```

## Running
Start the DAST Shield server:
```bash
node server.js
```
Then open your browser to `http://localhost:3000`.

## Configuration
- `ZAP_PATH`: Environment variable to specify the ZAP executable path.
- `PORT`: Server port (default: 3000).
