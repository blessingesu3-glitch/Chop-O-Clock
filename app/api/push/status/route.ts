import { checkConfigured } from '@/lib/notifications/server';
export async function GET() { return Response.json({ available: checkConfigured() }); }
