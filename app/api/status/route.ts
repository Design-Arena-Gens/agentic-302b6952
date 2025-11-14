import { NextRequest, NextResponse } from 'next/server';

const jobs: Record<string, { surname: string; status: string; etaDays: number }>= {
  'AB1234': { surname: 'Smith', status: 'In paint preparation', etaDays: 2 },
  'DJ-5678': { surname: 'Naidoo', status: 'Awaiting parts delivery', etaDays: 4 },
  'WIP-9012': { surname: 'De Jongh', status: 'Panel beating in progress', etaDays: 3 }
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ref = (searchParams.get('ref') ?? '').toUpperCase();
  const surname = (searchParams.get('surname') ?? '').toLowerCase();
  const job = jobs[ref];
  if (!job || job.surname.toLowerCase() !== surname) {
    return NextResponse.json({ found: false });
  }
  return NextResponse.json({ found: true, status: job.status, etaDays: job.etaDays });
}
