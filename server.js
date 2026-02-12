const express = require('express');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const spawn_cross = require('cross-spawn'); // Using cross-spawn for better Windows support

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static('public'));
app.use(express.json());

// Helper to run commands and capture output
function runCommand(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        // On Windows, if we are running node directly, we might not need shell: true
        // and shell: true can sometimes cause ENOENT if the path has spaces.
        const useShell = options.shell !== undefined ? options.shell : (command !== process.execPath);

        console.log(`[DEBUG] Spawning: ${command} ${args.join(' ')} (shell: ${useShell})`);

        const child = spawn_cross(command, args, { ...options, shell: useShell });
        let stdout = '';
        let stderr = '';

        child.stdout.on('data', (data) => {
            const msg = data.toString();
            stdout += msg;
            process.stdout.write(msg);
        });
        child.stderr.on('data', (data) => {
            const msg = data.toString();
            stderr += msg;
            process.stderr.write(msg);
        });

        child.on('error', (err) => {
            console.error(`[DEBUG] Spawn error: ${err.message}`);
            reject(err);
        });

        child.on('close', (code) => {
            if (code === 0) resolve(stdout);
            else reject(new Error(stderr || `Process exited with code ${code}`));
        });
    });
}

// POST /start-scan
app.post('/start-scan', async (req, res) => {
    const { targetUrl, loginUrl, username, password } = req.body;

    if (!targetUrl) {
        return res.status(400).json({ error: 'Target URL is required' });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportName = `report-${timestamp}`;
    const reportPath = path.join(__dirname, 'public', 'reports', reportName);

    try {
        // 1. Authenticate with Playwright
        console.log(`[*] Authenticating ${targetUrl}...`);
        const playwrightEnv = {
            ...process.env,
            TARGET_URL: targetUrl,
            LOGIN_URL: loginUrl || targetUrl,
            USERNAME: username || '',
            PASSWORD: password || ''
        };

        // We run the specific spec file by calling the playwright cli script directly with node
        const playwrightCli = path.join(__dirname, 'node_modules', '@playwright', 'test', 'cli.js');
        await runCommand(process.execPath, [playwrightCli, 'test', 'tests/auth.spec.ts'], { env: playwrightEnv });
        console.log('[*] Authentication successful. Session saved.');

        // 2. Trigger ZAP Scan
        console.log(`[*] Starting ZAP scan for ${targetUrl}...`);
        // Note: zap_manager.js handles the ZAP CLI complexities
        const scanResult = await runCommand(process.execPath, ['zap_manager.js', targetUrl, reportPath]);

        // Assume ZAP generates a file 'report.pdf' or 'report.html' in the directory
        res.json({
            success: true,
            reportUrl: `/reports/${reportName}/report.html`,
            pdfReportUrl: `/reports/${reportName}/report.pdf`,
            alertCount: 0
        });

    } catch (err) {
        console.error('[!] Scan Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// Ensure reports directory exists
const reportsDir = path.join(__dirname, 'public', 'reports');
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
}

app.listen(PORT, () => {
    console.log(`DAST Shield server running at http://localhost:${PORT}`);
});
