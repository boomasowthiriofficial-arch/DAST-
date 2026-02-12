const spawn = require('cross-spawn'); // Using cross-spawn for better Windows support
const fs = require('fs');
const path = require('path');

/**
 * ZAP Manager
 * Orchestrates OWASP ZAP scans natively on Windows.
 */

const targetUrl = process.argv[2];
const reportPath = process.argv[3];

if (!targetUrl || !reportPath) {
    console.error('Usage: node zap_manager.js <targetUrl> <reportPath>');
    process.exit(1);
}

// 1. Extract Cookies from auth.json
const authFile = path.join(__dirname, 'auth.json');
let cookieHeader = '';

if (fs.existsSync(authFile)) {
    try {
        const state = JSON.parse(fs.readFileSync(authFile, 'utf8'));
        cookieHeader = state.cookies.map(c => `${c.name}=${c.value}`).join('; ');
        console.log('[ZAP] Extracted cookies from auth.json');
    } catch (e) {
        console.error('[ZAP] Failed to parse auth.json:', e.message);
    }
}

// 2. Locate ZAP
let zapPath = process.env.ZAP_PATH;

if (!zapPath) {
    const commonPaths = [
        path.join(__dirname, 'ZAP', 'zap.bat'), // Local ZAP folder
        path.join(__dirname, 'ZAP', 'Zed Attack Proxy', 'zap.bat'),
        'C:\\Program Files\\ZAP\\Zed Attack Proxy\\zap.bat',
        'C:\\Program Files\\OWASP\\Zed Attack Proxy\\zap.bat',
        'C:\\Program Files (x86)\\ZAP\\Zed Attack Proxy\\zap.bat',
        'zap.bat' // Fallback to PATH
    ];
    zapPath = commonPaths.find(p => fs.existsSync(p)) || 'zap.bat';
}

console.log(`[DEBUG] zapPath: ${zapPath}`);
console.log(`[DEBUG] zapDir: ${path.dirname(zapPath)}`);
console.log(`[DEBUG] zapExists: ${fs.existsSync(zapPath)}`);
console.log(`[ZAP] Executing: ${zapPath}`);
console.log(`[ZAP] Scanning: ${targetUrl}`);

// Ensure report directory exists
if (!fs.existsSync(reportPath)) {
    fs.mkdirSync(reportPath, { recursive: true });
}

// 3. Construct ZAP CLI Arguments
const zapArgs = [
    '-cmd',
    '-quickurl', targetUrl,
    '-quickout', path.join(reportPath, 'report.html'),
    '-config', 'replacer.full_list(0).description=AuthCookie',
    '-config', 'replacer.full_list(0).enabled=true',
    '-config', 'replacer.full_list(0).matchtype=REQ_HEADER',
    '-config', 'replacer.full_list(0).matchstr=Cookie',
    '-config', 'replacer.full_list(0).regex=false',
    '-config', `replacer.full_list(0).replacement=${cookieHeader}`,
    '-config', 'replacer.full_list(0).initiators=[spider,active]'
];

// Use cmd.exe /c for batch files to avoid path resolution issues with shell: true
// Setting cwd is critical because ZAP's batch file expects to be in its own directory
const zapBin = path.basename(zapPath);
const zapDir = path.dirname(zapPath);

const zapProcess = spawn('cmd.exe', ['/c', zapBin, ...zapArgs], {
    cwd: zapDir
});

zapProcess.stdout.on('data', (data) => {
    const msg = data.toString();
    if (msg.trim()) console.log(`[ZAP]: ${msg.trim()}`);
});

zapProcess.stderr.on('data', (data) => {
    const msg = data.toString();
    if (msg.trim()) console.error(`[ZAP Error]: ${msg.trim()}`);
});

zapProcess.on('error', (err) => {
    console.error(`[!] Failed to start ZAP process: ${err.message}`);
});

zapProcess.on('close', (code) => {
    const reportExists = fs.existsSync(path.join(reportPath, 'report.html'));
    if (code === 0 || (code === 1 && reportExists)) {
        if (reportExists) {
            console.log('[ZAP] Scan complete. Report generated.');
            process.exit(0);
        }
    }
    console.error(`[ZAP] Process exited with code ${code}. Report generated: ${reportExists}`);
    process.exit(code || 1);
});
