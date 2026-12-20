import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('SEO, favicon, and OpenGraph assets', () => {
  it('provides src/app/icon.svg as a valid SVG favicon', () => {
    const iconPath = path.join(ROOT, 'src/app/icon.svg');
    expect(fs.existsSync(iconPath)).toBe(true);
    const svg = fs.readFileSync(iconPath, 'utf8');
    expect(svg).toContain('<svg');
  });

  it('provides public/og-image.png with valid PNG signature', () => {
    const ogPath = path.join(ROOT, 'public/og-image.png');
    expect(fs.existsSync(ogPath)).toBe(true);
    const buf = fs.readFileSync(ogPath);
    expect(buf.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  });

  it('configures OpenGraph, Twitter Card, and accurate lesson count copy in src/app/layout.tsx', () => {
    const layoutPath = path.join(ROOT, 'src/app/layout.tsx');
    const source = fs.readFileSync(layoutPath, 'utf8');
    expect(source).toContain('13 课');
    expect(source).toContain('6 大 Harness');
    expect(source).toContain('18 个真实 Git Commit');
    expect(source).not.toContain('14 课真实 Git Commit');
    expect(source).toContain('openGraph');
    expect(source).toContain('twitter');
    expect(source).toContain('og-image.png');
    expect(source).toContain('summary_large_image');
  });
});
