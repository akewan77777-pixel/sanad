import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

export function normalizePhone(input: string): string {
  const digits = (input || '').replace(/[^\d]/g, '');
  let d = digits;
  if (d.startsWith('0020')) d = d.slice(4);
  if (d.startsWith('20') && d.length === 12) d = '0' + d.slice(2);
  if (d.length === 10 && d.startsWith('1')) d = '0' + d;
  return d;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [scheme, saltHex, keyHex] = stored.split('$');
    if (scheme !== 'scrypt' || !saltHex || !keyHex) return false;
    const key = (await scryptAsync(password, Buffer.from(saltHex, 'hex'), 64)) as Buffer;
    const expected = Buffer.from(keyHex, 'hex');
    if (expected.length !== key.length) return false;
    return timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function newToken(): string {
  return randomBytes(32).toString('base64url');
}

export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'كلمة المرور لازم 8 أحرف على الأقل';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'لازم تحتوي على حروف وأرقام';
  return null;
}
