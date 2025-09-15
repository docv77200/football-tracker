import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  const body = await request.json();
  const filePath = path.join(process.cwd(), 'public', 'previous-drive.json');
  fs.writeFileSync(filePath, JSON.stringify(body, null, 2));
  return NextResponse.json({ message: 'Saved previous drive' });
}

export async function GET() {
  const filePath = path.join(process.cwd(), 'public', 'previous-drive.json');
  const data = fs.readFileSync(filePath, 'utf8');
  return NextResponse.json(JSON.parse(data));
}
