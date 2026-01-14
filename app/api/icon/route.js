import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function GET() {
  const filePath = path.join(process.cwd(), 'asset', 'macch-logo.png');
  const buf = await fs.readFile(filePath);

  return new NextResponse(buf, {
    headers: {
      'Content-Type': 'image/png',
      // cache lâu vì đây là static asset
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
  });
}

