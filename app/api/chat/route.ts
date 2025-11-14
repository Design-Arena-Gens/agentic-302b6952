import { NextRequest, NextResponse } from 'next/server';
import { generateAgentReply } from '@/lib/agent';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const reply = generateAgentReply({
      messages: body.messages ?? [],
      language: body.language ?? 'en',
      uploads: body.uploads ?? []
    });
    return NextResponse.json({ reply });
  } catch (e) {
    return NextResponse.json({ reply: 'Sorry, something went wrong.' }, { status: 200 });
  }
}
