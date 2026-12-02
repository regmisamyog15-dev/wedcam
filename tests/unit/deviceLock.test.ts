import { describe, it, expect, beforeEach } from 'vitest';
import {
  getLockedDeviceIdentity,
  lockDeviceIdentity,
  isDeviceLocked,
  getShortDeviceTag,
  saveStoredSession,
  getStoredSession
} from '../../src/lib/session';

// Simple in-memory localStorage & document.cookie mock for Node Vitest environment
const memStorage = new Map<string, string>();
let memCookie = '';

beforeEach(() => {
  memStorage.clear();
  memCookie = '';
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => (memStorage.has(k) ? memStorage.get(k)! : null),
      setItem: (k: string, v: string) => memStorage.set(k, String(v)),
      removeItem: (k: string) => memStorage.delete(k),
      clear: () => memStorage.clear()
    },
    configurable: true
  });
  Object.defineProperty(globalThis, 'document', {
    value: {
      get cookie() {
        return memCookie;
      },
      set cookie(val: string) {
        const pair = val.split(';')[0];
        const [k] = pair.split('=');
        const existing = memCookie
          ? memCookie.split('; ').filter((entry) => !entry.startsWith(`${k}=`))
          : [];
        existing.push(pair);
        memCookie = existing.join('; ');
      }
    },
    configurable: true
  });
});

describe('Permanent Device Identity Lock', () => {
  it('locks displayName and deviceId permanently on first lock and ignores subsequent attempts to overwrite', () => {
    expect(isDeviceLocked()).toBe(false);
    expect(getLockedDeviceIdentity()).toBeNull();

    const first = lockDeviceIdentity('Samyog Regmi');
    expect(isDeviceLocked()).toBe(true);
    expect(first.displayName).toBe('Samyog Regmi');
    expect(first.deviceId.length).toBeGreaterThanOrEqual(8);
    expect(getShortDeviceTag(first.deviceId).length).toBe(6);

    // Attempting to lock again with a different name or ID MUST keep the original locked identity
    const second = lockDeviceIdentity('Someone Else', 'fake-override-id-12345');
    expect(second.deviceId).toBe(first.deviceId);
    expect(second.displayName).toBe('Samyog Regmi');
  });

  it('recovers locked device identity from persistent cookie if localStorage is cleared', () => {
    const locked = lockDeviceIdentity('Priya Shrestha');
    memStorage.clear();

    const restored = getLockedDeviceIdentity();
    expect(restored).not.toBeNull();
    expect(restored?.deviceId).toBe(locked.deviceId);
    expect(restored?.displayName).toBe('Priya Shrestha');
  });

  it('enforces locked identity inside saveStoredSession and getStoredSession', () => {
    const locked = lockDeviceIdentity('Kiran Thapa');
    saveStoredSession({
      eventId: 'evt-1',
      token: 'tok-abc',
      displayName: 'Wrong Name',
      sessionId: 'local',
      consentFace: false
    });

    const stored = getStoredSession('evt-1');
    expect(stored?.displayName).toBe('Kiran Thapa');
    expect(stored?.sessionId).toBe(locked.deviceId);
  });
});
