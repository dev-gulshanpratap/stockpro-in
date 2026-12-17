// Decoder for the LTPC subset of the Upstox V3 FeedResponse wire format.
// Only 0 (varint), 1 (fixed64), 2 (length-delimited) and 5 (fixed32) are accepted.
type Field = number | Buffer;
function decode(data: Buffer) {
  let p = 0;
  const fields = new Map<number, Field[]>();
  const uint = () => {
    let n = 0;
    for (let i = 0; i < 10 && p < data.length; i++) {
      const b = data[p++];
      n += (b & 127) * 2 ** (i * 7);
      if (b < 128 && Number.isSafeInteger(n)) return n;
    }
    throw Error('Bad varint');
  };
  while (p < data.length) {
    const k = uint(),
      id = Math.floor(k / 8),
      wire = k % 8;
    if (!id) throw Error('Bad tag');
    let value: Field;
    if (wire === 0) value = uint();
    else if (wire === 1) {
      value = data.readDoubleLE(p);
      p += 8;
    } else if (wire === 2) {
      const n = uint();
      if (n > data.length - p) throw Error('Bad length');
      value = data.subarray(p, p + n);
      p += n;
    } else if (wire === 5) {
      value = data.readFloatLE(p);
      p += 4;
    } else throw Error('Unknown type');
    if (!fields.has(id)) fields.set(id, []);
    fields.get(id)!.push(value);
  }
  return fields;
}
export interface Tick {
  key: string;
  last: number;
  trade: number;
  time: number;
}
export function ticks(data: Buffer, now = Date.now()) {
  const out: Tick[] = [];
  if (data.length > 512000) return out;
  try {
    const msg = decode(data),
      time = msg.get(3)?.[0];
    if (typeof time !== 'number' || !Number.isFinite(time) || time > now + 1500 || now - time > 15000)
      return out;
    for (const row of msg.get(2) || []) {
      if (!Buffer.isBuffer(row)) continue;
      const map = decode(row),
        key = map.get(1)?.[0],
        value = map.get(2)?.[0];
      if (!Buffer.isBuffer(key) || !Buffer.isBuffer(value)) continue;
      const obj = decode(value).get(1)?.[0];
      if (!Buffer.isBuffer(obj)) continue;
      const price = decode(obj),
        last = price.get(1)?.[0],
        trade = price.get(2)?.[0];
      if (
        typeof last === 'number' &&
        Number.isFinite(last) &&
        last > 0 &&
        typeof trade === 'number' &&
        Number.isSafeInteger(trade) &&
        trade <= time + 1500 &&
        trade >= now - 60000
      )
        out.push({ key: key.toString('utf8'), time, trade, last });
    }
  } catch {
    return [];
  }
  return out;
}
