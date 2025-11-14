import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const files = formData.getAll('files');
  const meta = files.map((f: any) => ({ name: f.name, size: f.size, type: f.type }));
  // For demo purposes we do not persist files server-side.
  return NextResponse.json({ ok: true, files: meta });
}
