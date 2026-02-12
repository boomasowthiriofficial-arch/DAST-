const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

async function convert() {
    const mdPath = 'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\a32f1cf0-c46d-4087-99e5-001b225716ac\\methodology.md';
    const outputPath = path.join(__dirname, 'Methodology.pdf');

    if (!fs.existsSync(mdPath)) {
        console.error('Source markdown file not found');
        process.exit(1);
    }

    const content = fs.readFileSync(mdPath, 'utf8');

    // Simple HTML wrapper for the methodology
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Methodology - Authenticated DAST Pipeline</title>
        <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 40px auto; padding: 20px; }
            h1 { color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
            h2 { color: #2980b9; margin-top: 30px; }
            h3 { color: #34495e; }
            code { background: #f4f4f4; padding: 2px 5px; border-radius: 3px; font-family: 'Courier New', Courier, monospace; }
            pre { background: #f4f4f4; padding: 15px; border-radius: 5px; overflow-x: auto; }
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            th { background-color: #f2f2f2; }
            .mermaid { background: #fff; border: 1px dashed #ccc; padding: 10px; text-align: center; font-style: italic; }
        </style>
    </head>
    <body>
        ${content
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^\- (.*$)/gim, '<ul><li>$1</li></ul>').replace(/<\/ul>\s*<ul>/g, '') // Basic list flattening
            .replace(/```mermaid([\s\S]*?)```/g, '<div class="mermaid">Mermaid Diagram: $1</div>')
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/\| (.*) \|/g, (match, p1) => {
                const cells = p1.split(' | ').map(c => `<td>${c}</td>`).join('');
                return `<tr>${cells}</tr>`;
            })
            // Wrap tr in table
            .replace(/(<tr>.*<\/tr>)+/g, '<table>$1</table>')
            .replace(/\n\n/g, '<br>')}
    </body>
    </html>
    `;

    console.log('Starting browser...');
    const browser = await chromium.launch();
    const page = await browser.newPage();

    console.log('Setting content...');
    await page.setContent(html);

    console.log('Generating PDF...');
    await page.pdf({
        path: outputPath,
        format: 'A4',
        margin: { top: '50px', bottom: '50px', left: '50px', right: '50px' },
        printBackground: true
    });

    console.log(`PDF created successfully at: ${outputPath}`);
    await browser.close();
}

convert().catch(err => {
    console.error('Error creating PDF:', err);
    process.exit(1);
});
