import { ticks, type Tick } from '@/lib/ltpc';
import { getInstrumentKey, upstoxData } from '@/lib/upstox-service';
import { schedule } from '@/lib/sessions';
import { INDIAN_STOCKS } from '@/lib/stocks-db';
import { calendar } from '@/lib/calendar';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// A warm process shares one upstream socket across all interested tabs.
// The one-use WebSocket URL, broker payload and credentials never go downstream.
type Subscription = (tick: Tick | null) => void;
const channels = new Map<string, Set<Subscription>>();
let socket: WebSocket | undefined,
  connecting = false,
  retryAt = 0;
function send(method: 'sub' | 'unsub', keys: string[]) {
  if (socket?.readyState === 1 && keys.length)
    socket.send(
      new TextEncoder().encode(
        JSON.stringify({ guid: crypto.randomUUID(), method, data: { mode: 'ltpc', instrumentKeys: keys } }),
      ),
    );
}
function drop() {
  retryAt = Date.now() + 30000;
  for (const listeners of [...channels.values()]) for (const notify of [...listeners]) notify(null);
}
async function connect() {
  if (socket || connecting) return;
  connecting = true;
  try {
    const info = await upstoxData('v3/feed/market-data-feed/authorize');
    const url = new URL(info?.authorized_redirect_uri);
    if (
      url.protocol !== 'wss:' ||
      !url.hostname.endsWith('.upstox.com') ||
      url.username ||
      url.password ||
      url.port
    )
      throw Error();
    if (!channels.size) return;
    const ws = new WebSocket(url);
    socket = ws;
    ws.binaryType = 'arraybuffer';
    const timeout = setTimeout(() => {
      if (ws.readyState !== 1) ws.close();
    }, 8000);
    ws.onopen = () => {
      clearTimeout(timeout);
      if (ws === socket) send('sub', [...channels.keys()]);
    };
    ws.onmessage = (event) => {
      if (socket !== ws || !(event.data instanceof ArrayBuffer)) return;
      for (const t of ticks(Buffer.from(event.data))) for (const emit of channels.get(t.key) || []) emit(t);
    };
    ws.onclose = () => {
      clearTimeout(timeout);
      if (socket === ws) {
        socket = undefined;
        drop();
      }
    };
    ws.onerror = () => {
      ws.close();
    };
  } catch {
    drop();
  } finally {
    connecting = false;
  }
}
export async function GET(req: Request) {
  const symbol = new URL(req.url).searchParams.get('symbol') || '';
  if (!INDIAN_STOCKS.some((x) => x.symbol === symbol) || req.headers.get('sec-fetch-site') === 'cross-site')
    return new Response(null, { status: 400 });
  const key = getInstrumentKey(symbol);
  if (
    !key ||
    Date.now() < retryAt ||
    !process.env.UPSTOX_ACCESS_TOKEN ||
    channels.size >= 64 ||
    schedule(Date.now(), symbol, await calendar()).status !== 'open'
  )
    return new Response(null, { status: 204 });
  let finish = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      let done = false;
      const emit: Subscription = (t) => {
        if (!t) return finish();
        if (!done)
          controller.enqueue(
            encoder.encode(
              'data: ' + JSON.stringify({ last: t.last, trade: t.trade, time: t.time }) + '\n\n',
            ),
          );
      };
      const stop = setTimeout(() => finish(), 50000);
      const ping = setInterval(() => {
        if (!done) controller.enqueue(encoder.encode(': heartbeat\n\n'));
      }, 12000);
      finish = () => {
        if (done) return;
        done = true;
        clearTimeout(stop);
        clearInterval(ping);
        req.signal.removeEventListener('abort', finish);
        const current = channels.get(key);
        current?.delete(emit);
        if (!current?.size) {
          channels.delete(key);
          send('unsub', [key]);
        }
        if (!channels.size && socket) {
          const old = socket;
          socket = undefined;
          old.close();
        }
        try {
          controller.close();
        } catch {}
      };
      if (!channels.has(key)) {
        channels.set(key, new Set());
        send('sub', [key]);
      }
      channels.get(key)!.add(emit);
      if (req.signal.aborted) return finish();
      req.signal.addEventListener('abort', finish, { once: true });
      controller.enqueue(encoder.encode('retry: 6000\n\n'));
      void connect();
    },
    cancel() {
      finish();
    },
  });
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
