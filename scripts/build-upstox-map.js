// Optional maintenance command. It is never executed during install or build.
const { gunzipSync } = require('node:zlib');
const { writeFile, rename } = require('node:fs/promises');
const path = require('node:path');

function instruments(rows) {
  if (!Array.isArray(rows)) throw Error('Invalid instrument list');
  const map = {
    'BSE-BANK.BO': 'BSE_INDEX|BANKEX',
    '^BSESN': 'BSE_INDEX|SENSEX',
    '^NSEMDCP50': 'NSE_INDEX|Nifty Midcap 50',

    '^NSEI': 'NSE_INDEX|Nifty 50',
    '^NSEBANK': 'NSE_INDEX|Nifty Bank',
    'NIFTY_FIN_SERVICE.NS': 'NSE_INDEX|Nifty Fin Service',
  };
  const ambiguous = new Set();
  for (const item of rows) {
    if (
      item?.segment !== 'NSE_EQ' ||
      !/^NSE_EQ\|[A-Z0-9]+$/.test(item.instrument_key) ||
      !item.trading_symbol ||
      !/^[A-Z0-9&_.-]{1,45}$/.test(item.trading_symbol)
    )
      continue;
    const sym = item.trading_symbol + '.NS';
    if (map[sym] && map[sym] !== item.instrument_key) ambiguous.add(sym);
    map[sym] = item.instrument_key;
  }
  for (const sym of ambiguous) delete map[sym];
  return map;
}
async function refresh() {
  const res = await fetch('https://assets.upstox.com/market-quote/instruments/exchange/NSE.json.gz', {
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw Error('Instrument download failed. Existing file kept.');
  const raw = Buffer.from(await res.arrayBuffer());
  const rows = JSON.parse((raw[0] === 31 && raw[1] === 139 ? gunzipSync(raw) : raw).toString('utf8'));
  const map = instruments(rows);
  if (Object.keys(map).length < 1000 || !map['TCS.NS'] || !map['RELIANCE.NS'])
    throw Error('Incomplete instrument list. Existing file kept.');
  const dest = path.join(__dirname, '../lib/upstox-map.json');
  await writeFile(dest + '.tmp', JSON.stringify(map, null, 2) + '\n');
  await rename(dest + '.tmp', dest);
  console.log('Updated', Object.keys(map).length, 'instrument keys');
}
if (require.main === module)
  refresh().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { instruments };
