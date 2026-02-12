import { test, expect } from '@playwright/test';
import path from 'path';

// This file is used to log in and save the authentication state (cookies/storage)
const authFile = path.join(__dirname, 'auth.json');

test('authenticate', async ({ page }) => {
    const loginUrl = process.env.LOGIN_URL;
    const username = process.env.USERNAME;
    const password = process.env.PASSWORD;

    if (!loginUrl) throw new Error('LOGIN_URL environment variable is missing');

    console.log(`Navigating to ${loginUrl}`);
    await page.goto(loginUrl);

    // If username/password are provided, attempt to log in
    if (username && password) {
        // We use robust selectors that work for most modern applications or specific ones identified earlier
        // Try filling by label, then placeholder, then generic input order
        try {
            const userField = page.getByLabel(/User|Email|ID/i)
                .or(page.getByPlaceholder(/User|Email|ID/i))
                .or(page.locator('input[type="text"], input[type="email"]').first());

            await userField.fill(username);

            const passField = page.getByLabel(/Password/i)
                .or(page.getByPlaceholder(/Password/i))
                .or(page.locator('input[type="password"]'));

            await passField.fill(password);

            const submitBtn = page.getByRole('button', { name: /Login|Sign in|Submit/i })
                .or(page.locator('button[type="submit"], input[type="submit"]'))
                .first();

            await submitBtn.click();

            // Wait for navigation or network idle to ensure session is established
            await page.waitForLoadState('networkidle');
        } catch (e) {
            console.log('Login form elements not found or login failed. Saving state as-is.');
        }
    }

    // Save storage state for ZAP to use
    await page.context().storageState({ path: authFile });
    console.log(`Auth state saved to ${authFile}`);
});
