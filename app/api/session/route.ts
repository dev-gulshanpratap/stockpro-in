import { calendar } from '@/lib/calendar';
import { usableCredential } from '@/lib/upstox-service';
import { istDate } from '@/lib/sessions';
export const dynamic = 'force-dynamic';
export async function GET() {
  const token = usableCredential(process.env.UPSTOX_ACCESS_TOKEN);
  let exp = 0;
  try {
    if (token) exp = Number(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).exp) * 1000;
  } catch {}
  // Only expose a coarse expiry warning. A decoded date cannot establish token validity.
  const reminder = !token
    ? 'unconfigured'
    : !Number.isFinite(exp) || !exp
      ? 'unknown'
      : exp <= Date.now()
        ? 'expired'
        : exp - Date.now() < 7 * 86400000
          ? 'soon'
          : 'none';
  const days = await calendar();
  return Response.json(
    {
      reminder,
      calendar: days.some((d) => d.date.slice(0, 4) === istDate(Date.now()).slice(0, 4)),
      days: days.filter((d) => d.date >= istDate(Date.now())).slice(0, 16),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
