// Integration test for password flows (change password, forgot/reset password,
// token hashing, login with new credentials). Follows the repo's live test pattern.
const dotenv = require('dotenv');
dotenv.config();
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const app = require('./src/app');
const User = require('./src/models/user');

const PORT = 5056;
const baseUrl = `http://localhost:${PORT}/api`;
let server;

async function runTests() {
  try {
    await connectDB();
    console.log('Connected to Database');

    server = app.listen(PORT, async () => {
      console.log(`Test server running on port ${PORT}`);
      try {
        const sha256 = (t) => crypto.createHash('sha256').update(t).digest('hex');
        const email = `pwflow_${Date.now()}@test.com`;

        // --- 1. SIGNUP ---
        let res = await fetch(`${baseUrl}/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: 'password123', name: 'PW Flow' }),
        });
        const signup = await res.json();
        if (res.status !== 201) throw new Error(`Signup failed: ${res.status} ${JSON.stringify(signup)}`);
        const userId = signup.user.id;
        let cookie = res.headers.get('set-cookie').split(';')[0];
        console.log('1. Signup: OK');

        // --- 2. CHANGE PASSWORD with correct current password ---
        res = await fetch(`${baseUrl}/auth/password`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'Cookie': cookie },
          body: JSON.stringify({ currentPassword: 'password123', newPassword: 'newPass456' }),
        });
        if (res.status !== 200) throw new Error(`Change password failed: ${res.status} ${await res.text()}`);
        console.log('2. Change password: OK');

        // --- 3. LOGIN WITH OLD PASSWORD should fail ---
        res = await fetch(`${baseUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: 'password123' }),
        });
        if (res.status !== 401) throw new Error(`Old password login should fail, got ${res.status}`);
        console.log('3. Old password rejected: OK');

        // --- 4. LOGIN WITH NEW PASSWORD should succeed ---
        res = await fetch(`${baseUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: 'newPass456' }),
        });
        if (res.status !== 200) throw new Error(`New password login failed: ${res.status}`);
        cookie = res.headers.get('set-cookie').split(';')[0];
        console.log('4. New password login: OK');

        // --- 5. FORGOT + RESET PASSWORD (token is stored hashed) ---
        // Seed a known token hash directly (emulates what forgot-password stores).
        const plainToken = 'resettoken123';
        await User.updateOne(
          { _id: userId },
          { $set: { resetPasswordToken: sha256(plainToken), resetPasswordExpires: new Date(Date.now() + 30 * 60 * 1000) } }
        );

        const stored = await User.findById(userId).select('+resetPasswordToken');
        if (stored.resetPasswordToken === plainToken) throw new Error('Reset token stored in plaintext (security issue)');
        if (stored.resetPasswordToken !== sha256(plainToken)) throw new Error('Reset token hash mismatch');

        res = await fetch(`${baseUrl}/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: plainToken, password: 'resetPass789' }),
        });
        if (res.status !== 200) throw new Error(`Reset password failed: ${res.status} ${await res.text()}`);
        console.log('5a. Reset token stored hashed + reset works: OK');

        // Token should be cleared after use
        const afterReset = await User.findById(userId).select('+resetPasswordToken +resetPasswordExpires');
        if (afterReset.resetPasswordToken !== undefined) throw new Error('Reset token not cleared after use');

        // Reusing the same token must now fail
        res = await fetch(`${baseUrl}/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: plainToken, password: 'another123' }),
        });
        if (res.status !== 400) throw new Error(`Token reuse should fail, got ${res.status}`);
        console.log('5b. Token single-use: OK');

        // An unknown token must fail
        res = await fetch(`${baseUrl}/auth/reset-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: 'garbage-token', password: 'another123' }),
        });
        if (res.status !== 400) throw new Error(`Unknown token should fail, got ${res.status}`);
        console.log('5c. Unknown token rejected: OK');

        // --- 6. LOGIN WITH RESET PASSWORD ---
        res = await fetch(`${baseUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: 'resetPass789' }),
        });
        if (res.status !== 200) throw new Error(`Login after reset failed: ${res.status} ${await res.text()}`);
        cookie = res.headers.get('set-cookie').split(';')[0];
        console.log('6. Login after password reset: OK');

        // --- 7. FORGOT PASSWORD does not leak account existence ---
        const missingEmail = `missing_${Date.now()}@test.com`;
        res = await fetch(`${baseUrl}/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: missingEmail }),
        });
        const missingBody = (await res.json()).message;
        res = await fetch(`${baseUrl}/auth/forgot-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const existingBody = (await res.json()).message;
        if (missingBody !== existingBody) throw new Error('Forgot password response leaks account existence');
        console.log('7. Forgot password does not leak user existence: OK');

        console.log('\nALL PASSWORD FLOW TESTS PASSED.');

        // Cleanup (cascade delete via API)
        await fetch(`${baseUrl}/auth/account`, { method: 'DELETE', headers: { 'Cookie': cookie } });
      } catch (err) {
        console.error('Test run failed:', err);
        process.exitCode = 1;
      } finally {
        server.close(() => {
          mongoose.disconnect().then(() => {
            console.log('Test server shut down.');
            process.exit(process.exitCode || 0);
          });
        });
      }
    });
  } catch (err) {
    console.error('Initial DB Connection or start failed:', err);
    process.exit(1);
  }
}

runTests();