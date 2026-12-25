import { AppStoreConnectConfig } from '../types/index.js';

const TEXT_ENCODER = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlEncodeJson(obj: Record<string, unknown>): string {
  return base64UrlEncode(TEXT_ENCODER.encode(JSON.stringify(obj)));
}

function pemToPkcs8Bytes(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, '\n').trim();
  const base64 = normalized
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, '')
    .replace(/-----END [A-Z0-9 ]+-----/g, '')
    .replace(/\s+/g, '');

  if (!base64) {
    throw new Error('Invalid private key: empty PEM content');
  }

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function validateConfig(config: AppStoreConnectConfig): void {
  if (!config.keyId || !config.issuerId || (!config.privateKey && !config.privateKeyPath)) {
    throw new Error(
      'Missing required App Store Connect configuration. Please set: ' +
      'APP_STORE_CONNECT_KEY_ID, APP_STORE_CONNECT_ISSUER_ID, and either ' +
      'APP_STORE_CONNECT_PRIVATE_KEY or APP_STORE_CONNECT_P8_PATH'
    );
  }
}

export class AuthService {
  private cachedKeyPromise?: Promise<CryptoKey>;

  constructor(private config: AppStoreConnectConfig) {}

  validateConfig(): void {
    validateConfig(this.config);
  }

  private async resolvePrivateKeyPem(): Promise<string> {
    if (this.config.privateKey) {
      return this.config.privateKey;
    }
    if (this.config.privateKeyPath) {
      const fsModule = 'node:fs/promises';
      const fs = (await import(fsModule)) as typeof import('node:fs/promises');
      return fs.readFile(this.config.privateKeyPath, 'utf-8');
    }
    throw new Error('No privateKey or privateKeyPath configured');
  }

  private async getSigningKey(): Promise<CryptoKey> {
    if (!this.cachedKeyPromise) {
      this.cachedKeyPromise = (async () => {
        const pem = await this.resolvePrivateKeyPem();
        const pkcs8 = pemToPkcs8Bytes(pem);
        return crypto.subtle.importKey(
          'pkcs8',
          pkcs8,
          { name: 'ECDSA', namedCurve: 'P-256' },
          false,
          ['sign']
        );
      })();
    }
    return this.cachedKeyPromise;
  }

  async generateToken(): Promise<string> {
    this.validateConfig();

    const now = Math.floor(Date.now() / 1000);
    const header = {
      alg: 'ES256',
      kid: this.config.keyId,
      typ: 'JWT'
    };
    const payload = {
      iss: this.config.issuerId,
      iat: now,
      exp: now + 1200, // App Store Connect tokens can be valid for up to 20 minutes
      aud: 'appstoreconnect-v1'
    };

    const signingInput = `${base64UrlEncodeJson(header)}.${base64UrlEncodeJson(payload)}`;
    const key = await this.getSigningKey();
    const signature = await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      TEXT_ENCODER.encode(signingInput)
    );

    const signatureB64 = base64UrlEncode(new Uint8Array(signature));
    return `${signingInput}.${signatureB64}`;
  }
}
