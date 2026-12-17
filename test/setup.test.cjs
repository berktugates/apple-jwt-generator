const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { generateKeyPairSync } = require('node:crypto');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { verify } = require('jsonwebtoken');

const entry = path.resolve(__dirname, '../jwt.js');
const identifiers = {
  APPLE_TEAM_ID: 'TESTTEAM',
  APPLE_KEY_ID: 'TESTKEY',
  APPLE_SERVICE_ID: 'com.example.test',
};
const { privateKey, publicKey } = generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

for (const source of ['file', 'inline']) {
  test(`reads a generated test key from ${source} configuration`, () => {
    const cwd = mkdtempSync(path.join(tmpdir(), 'apple-jwt-setup-'));
    try {
      const keySettings = source === 'file'
        ? { APPLE_KEY_PATH: './test-key.p8' }
        : { APPLE_PRIVATE_KEY: privateKey.trim().replace(/\n/g, '\\n') };
      if (source === 'file') writeFileSync(path.join(cwd, 'test-key.p8'), privateKey, { mode: 0o600 });
      const dotenv = Object.entries({ ...identifiers, ...keySettings })
        .map(([name, value]) => `${name}=${value}`).join('\n');
      writeFileSync(path.join(cwd, '.env'), dotenv, { mode: 0o600 });

      const output = execFileSync(process.execPath, [entry], { cwd, env: {}, encoding: 'utf8' });
      const token = output.trim().split(/\r?\n/).at(-1);
      const { header, payload } = verify(token, publicKey, {
        algorithms: ['ES256'],
        audience: 'https://appleid.apple.com',
        issuer: identifiers.APPLE_TEAM_ID,
        subject: identifiers.APPLE_SERVICE_ID,
        complete: true,
      });
      assert.equal(header.kid, identifiers.APPLE_KEY_ID);
      assert.equal(payload.exp - payload.iat, 180 * 24 * 60 * 60);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

test('fails with clear setup guidance when no key is configured', () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'apple-jwt-setup-'));
  try {
    const result = spawnSync(process.execPath, [entry], { cwd, env: {}, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Apple private key not found/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

for (const keyId of [undefined, '', '   ']) {
  test(`rejects a missing or blank Apple key ID (${JSON.stringify(keyId)})`, () => {
    const cwd = mkdtempSync(path.join(tmpdir(), 'apple-jwt-setup-'));
    try {
      const env = { ...identifiers, APPLE_KEY_PATH: './test-key.p8' };
      if (keyId === undefined) delete env.APPLE_KEY_ID;
      else env.APPLE_KEY_ID = keyId;
      writeFileSync(path.join(cwd, 'test-key.p8'), privateKey, { mode: 0o600 });

      const result = spawnSync(process.execPath, [entry], { cwd, env, encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /APPLE_KEY_ID is required/);
      assert.doesNotMatch(result.stdout, /JWT Token:/);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

for (const name of ['APPLE_TEAM_ID', 'APPLE_SERVICE_ID']) {
  for (const value of [undefined, '', '   ']) {
    test('rejects a missing or blank ' + name + ' (' + JSON.stringify(value) + ')', () => {
      const cwd = mkdtempSync(path.join(tmpdir(), 'apple-jwt-identifiers-'));
      try {
        const env = { ...identifiers, APPLE_KEY_PATH: './test-key.p8' };
        if (value === undefined) delete env[name];
        else env[name] = value;
        writeFileSync(path.join(cwd, 'test-key.p8'), privateKey, { mode: 0o600 });

        const result = spawnSync(process.execPath, [entry], { cwd, env, encoding: 'utf8' });
        assert.equal(result.status, 1);
        assert.match(result.stderr, /APPLE_TEAM_ID and APPLE_SERVICE_ID variables are required/);
        assert.doesNotMatch(result.stdout, /JWT Token:/);
      } finally {
        rmSync(cwd, { recursive: true, force: true });
      }
    });
  }
}
