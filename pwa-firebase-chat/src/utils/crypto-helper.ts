
import packageJson from '../../package.json';
import config from './config';

const appVersion = packageJson.version;

export interface EncryptedSession {
  encrypt(message: string): Promise<string>
  decrypt(payload: string, seed?: string): Promise<string>
}

export interface EncryptedSessionSeed {
  userID: string
  roomID: string
}

class CryptoSessionImpl implements EncryptedSession {
  private readonly key: CryptoKey;

  private constructor(key: CryptoKey) {
    this.key = key
  }

  private static async generateKey(seed: string): Promise<CryptoKey> {

    const enc = new TextEncoder()
    const material = await crypto.subtle.importKey(
      'raw',
      enc.encode(seed),
      'PBKDF2',
      false,
      ['deriveKey']
    )
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode('static-salt'),
        iterations: 100_000,
        hash: 'SHA-256'
      },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    )
  }

  static async create(seed: string): Promise<EncryptedSession> {
    const key = await this.generateKey(seed)
    return new CryptoSessionImpl(key)
  }

  async encrypt(message: string): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      this.key,
      new TextEncoder().encode(message)
    )
    // Convert encrypted data to a base64 string
    const encryptedArray = new Uint8Array(encrypted);
    const encryptedBase64 = btoa(String.fromCodePoint(...encryptedArray));
    const encryptedBase64iv = btoa(String.fromCodePoint(...iv));
    const base64VersionKey = btoa(config.APP_VERSION_KEY || "");

    const encryptedResult = {
      data: encryptedBase64 + base64VersionKey + appVersion,
      sessionId: encryptedBase64iv + base64VersionKey + appVersion
    };

    return JSON.stringify(encryptedResult)
  }

  async decrypt(payload: string, seed?: string): Promise<string> {
    const parsed = JSON.parse(payload);

    const key = seed ? await CryptoSessionImpl.generateKey(seed) : this.key
    const encodedAppKey = btoa(config.APP_VERSION_KEY || "");
    const encryptedPart = parsed.data.split(encodedAppKey)[0];
    const ivPart = parsed.sessionId.split(encodedAppKey)[0];
    const encryptedArray = new Uint8Array(atob(encryptedPart).split("").map(char => char.codePointAt(0) ?? 0));
    const ivArray = new Uint8Array(atob(ivPart).split("").map(char => char.codePointAt(0) ?? 0));
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivArray },
      key,
      encryptedArray
    );
    return new TextDecoder().decode(decrypted);
  }
}

const sessionCache: Record<string, Promise<EncryptedSession>> = {}

export default function createEncryptedSession(params: EncryptedSessionSeed): Promise<EncryptedSession> {
  const seed = `${params.userID}${params.roomID}`
  if (Object.prototype.hasOwnProperty.call(sessionCache, seed)) {
    return sessionCache[seed]
  }

  sessionCache[seed] = CryptoSessionImpl.create(seed)
  return sessionCache[seed]
}
