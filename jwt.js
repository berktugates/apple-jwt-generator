require('dotenv').config();
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const privateKey = (() => {
  if (process.env.APPLE_PRIVATE_KEY && process.env.APPLE_PRIVATE_KEY.trim()) {
    return process.env.APPLE_PRIVATE_KEY.replace(/\\n/g, '\n');
  }

  if (process.env.APPLE_KEY_PATH && process.env.APPLE_KEY_PATH.trim()) {
    const absolutePath = path.isAbsolute(process.env.APPLE_KEY_PATH)
      ? process.env.APPLE_KEY_PATH
      : path.join(process.cwd(), process.env.APPLE_KEY_PATH);
    return fs.readFileSync(absolutePath, 'utf8');
  }

  throw new Error('Apple private key not found. Define either APPLE_PRIVATE_KEY or APPLE_KEY_PATH variables.');
})();

const issuedAt = Math.floor(Date.now() / 1000);
const payload = {
  iss: process.env.APPLE_TEAM_ID,
  iat: issuedAt,
  exp: issuedAt + (86400 * 180),
  aud: 'https://appleid.apple.com',
  sub: process.env.APPLE_SERVICE_ID
};

if (!payload.iss?.trim() || !payload.sub?.trim()) {
  throw new Error('The APPLE_TEAM_ID and APPLE_SERVICE_ID variables are required.');
}

const keyId = process.env.APPLE_KEY_ID?.trim();
if (!keyId) {
  throw new Error('APPLE_KEY_ID is required. Use the Key ID for your Sign in with Apple private key.');
}

const token = jwt.sign(payload, privateKey, {
  algorithm: 'ES256',
  header: { kid: keyId }
});

console.log('JWT Token:');
console.log(token);