import { describe, it, expect } from 'vitest';
import { validateEnquiry, normaliseAuPhone, validatePhotos, sanitiseAttribution, makeReference, todayInPerth } from '../../src/lib/enquiry/schema';
import { sniffImageType } from '../../src/lib/enquiry/deliver';

const NOW = new Date('2026-11-29T02:00:00Z'); // 10am Perth
const valid = {
  name: 'Sam Citizen',
  phone: '0412 345 678',
  email: '',
  suburb: 'Como',
  service: 'lawn-mowing-and-edging',
  description: 'Front and back lawn, fortnightly please.',
  preferredDate: '',
  contactMethod: 'sms',
  consent: 'on',
};

describe('normaliseAuPhone', () => {
  it.each([
    ['0412 345 678', '+61412345678', '0412 345 678'],
    ['+61 412 345 678', '+61412345678', '0412 345 678'],
    ['61412345678', '+61412345678', '0412 345 678'],
    ['(08) 9123 4567', '+61891234567', '(08) 9123 4567'],
  ])('%s', (raw, e164, display) => {
    expect(normaliseAuPhone(raw)).toEqual({ e164, display });
  });
  it.each(['12345', '0512 345 678', '04123456789', 'abc'])('rejects %s', (raw) => {
    expect(normaliseAuPhone(raw)).toBeNull();
  });
});

describe('validateEnquiry', () => {
  it('accepts a valid enquiry and normalises it', () => {
    const r = validateEnquiry(valid, NOW);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.phone).toBe('+61412345678');
      expect(r.data.email).toBeNull();
      expect(r.data.preferredDate).toBeNull();
    }
  });

  it('reports every missing required field', () => {
    const r = validateEnquiry({}, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['consent', 'contactMethod', 'description', 'name', 'phone', 'service', 'suburb'].sort());
  });

  it('requires email when email is the chosen contact method', () => {
    const r = validateEnquiry({ ...valid, contactMethod: 'email' }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.email).toBeDefined();
  });

  it('rejects a bad email even when optional', () => {
    const r = validateEnquiry({ ...valid, email: 'not-an-email' }, NOW);
    expect(r.ok).toBe(false);
  });

  it('rejects past dates using Perth time', () => {
    expect(validateEnquiry({ ...valid, preferredDate: '2026-11-28' }, NOW).ok).toBe(false);
    expect(validateEnquiry({ ...valid, preferredDate: '2026-11-29' }, NOW).ok).toBe(true);
  });

  it('rejects unknown contact methods and odd service values', () => {
    expect(validateEnquiry({ ...valid, contactMethod: 'carrier-pigeon' }, NOW).ok).toBe(false);
    expect(validateEnquiry({ ...valid, service: '<script>' }, NOW).ok).toBe(false);
  });

  it('strips control characters from text', () => {
    const r = validateEnquiry({ ...valid, name: 'Sam\u0000 Citizen' }, NOW);
    expect(r.ok && r.data.name).toBe('Sam Citizen');
  });
});

describe('photos', () => {
  it('limits count, type and size', () => {
    expect(validatePhotos([{ name: 'a.jpg', type: 'image/jpeg', size: 1000 }])).toBeNull();
    expect(validatePhotos(Array(6).fill({ name: 'a.jpg', type: 'image/jpeg', size: 1 }))).toMatch(/up to 5/);
    expect(validatePhotos([{ name: 'a.pdf', type: 'application/pdf', size: 1 }])).toMatch(/supported/);
    expect(validatePhotos([{ name: 'big.jpg', type: 'image/jpeg', size: 9e6 }])).toMatch(/larger/);
  });
  it('sniffs real file types from bytes', () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe('image/jpeg');
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe('image/png');
    expect(sniffImageType(new TextEncoder().encode('<html><script>x'))).toBeNull();
  });
});

describe('helpers', () => {
  it('keeps only known attribution keys', () => {
    expect(sanitiseAttribution({ utmSource: 'google', evil: 'x', referrer: 42 })).toEqual({ utmSource: 'google' });
  });
  it('makes Perth-dated references', () => {
    expect(makeReference(NOW)).toMatch(/^EG-20261129-[A-Z2-9]{4}$/);
    expect(todayInPerth(new Date('2026-11-29T17:30:00Z'))).toBe('2026-11-30');
  });
});
