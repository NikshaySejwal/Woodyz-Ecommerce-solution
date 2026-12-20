(() => {
  const FORMAT = 'woodyz-encrypted-backup';
  const FORMAT_VERSION = 1;
  const CIPHER = 'AES-256-GCM';
  const ITERATIONS = 600000;
  const encoder = new TextEncoder();

  function toBase64(bytes) {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  function fromBase64(value) {
    if (typeof value !== 'string' || !value || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
      throw new Error('Encrypted backup contains invalid binary data.');
    }
    const binary = atob(value);
    return Uint8Array.from(binary, character => character.charCodeAt(0));
  }

  function additionalData(envelope) {
    return encoder.encode(JSON.stringify([
      envelope.format,
      envelope.formatVersion,
      envelope.cipher,
      envelope.kdf.name,
      envelope.kdf.hash,
      envelope.kdf.iterations,
      envelope.kdf.salt,
      envelope.iv,
      envelope.createdAt
    ]));
  }

  async function deriveKey(password, salt, usages) {
    if (!window.crypto?.subtle) {
      throw new Error('Web Crypto is unavailable. Open WOODYZ on localhost or HTTPS.');
    }
    const material = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return window.crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      usages
    );
  }

  async function encrypt(payload, password) {
    if (typeof password !== 'string' || password.length < 12) {
      throw new Error('Use a backup password with at least 12 characters.');
    }
    if (!window.crypto?.subtle || !window.crypto?.getRandomValues) {
      throw new Error('Web Crypto is unavailable. Open WOODYZ on localhost or HTTPS.');
    }
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const envelope = {
      format: FORMAT,
      formatVersion: FORMAT_VERSION,
      cipher: CIPHER,
      kdf: {
        name: 'PBKDF2',
        hash: 'SHA-256',
        iterations: ITERATIONS,
        salt: toBase64(salt)
      },
      iv: toBase64(iv),
      createdAt: new Date().toISOString()
    };
    const key = await deriveKey(password, salt, ['encrypt']);
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: additionalData(envelope), tagLength: 128 },
      key,
      encoder.encode(JSON.stringify(payload))
    );
    return { ...envelope, ciphertext: toBase64(new Uint8Array(encrypted)) };
  }

  async function decrypt(envelope, password) {
    if (typeof password !== 'string' || !password) {
      throw new Error('Enter the backup passphrase.');
    }
    if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)
      || envelope.format !== FORMAT || envelope.formatVersion !== FORMAT_VERSION
      || envelope.cipher !== CIPHER || typeof envelope.createdAt !== 'string'
      || !envelope.kdf || envelope.kdf.name !== 'PBKDF2'
      || envelope.kdf.hash !== 'SHA-256' || envelope.kdf.iterations !== ITERATIONS) {
      throw new Error('This is not a supported WOODYZ encrypted backup.');
    }

    let salt;
    let iv;
    let ciphertext;
    try {
      salt = fromBase64(envelope.kdf.salt);
      iv = fromBase64(envelope.iv);
      ciphertext = fromBase64(envelope.ciphertext);
      if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16) {
        throw new Error('Invalid encrypted data length.');
      }
    } catch {
      throw new Error('The encrypted backup file is damaged or incomplete.');
    }

    let plaintext;
    try {
      const key = await deriveKey(password, salt, ['decrypt']);
      plaintext = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: additionalData(envelope), tagLength: 128 },
        key,
        ciphertext
      );
    } catch {
      throw new Error('Password is incorrect or the backup integrity check failed.');
    }

    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plaintext));
    } catch {
      throw new Error('The backup decrypted, but its contents are invalid.');
    }
  }

  window.WOODYZ_BACKUP = { encrypt, decrypt, format: FORMAT, formatVersion: FORMAT_VERSION };
})();
