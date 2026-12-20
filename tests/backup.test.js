const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

global.window = { crypto: webcrypto };
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'backup.js'), 'utf8'));
const backup = global.window.WOODYZ_BACKUP;

test('encrypted backups round-trip and reject wrong passwords or tampering', async () => {
  const payload = { type: 'woodyz-database-backup', stores: { products: [{ id: 'active' }] } };
  const encrypted = await backup.encrypt(payload, 'a-private-test-passphrase');

  assert.deepEqual(await backup.decrypt(encrypted, 'a-private-test-passphrase'), payload);
  await assert.rejects(backup.decrypt(encrypted, 'a-different-passphrase'), /incorrect|integrity/i);

  const corrupted = structuredClone(encrypted);
  corrupted.ciphertext = `${corrupted.ciphertext[0] === 'A' ? 'B' : 'A'}${corrupted.ciphertext.slice(1)}`;
  await assert.rejects(backup.decrypt(corrupted, 'a-private-test-passphrase'), /incorrect|integrity/i);
});

test('encrypted backups reject unsupported formats before decryption', async () => {
  await assert.rejects(
    backup.decrypt({ format: 'unknown' }, 'a-private-test-passphrase'),
    /not a supported/i
  );
});
