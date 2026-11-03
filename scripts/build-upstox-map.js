const https = require('https');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

console.log('Downloading Upstox instruments...');
const req = https.get({
  hostname: 'assets.upstox.com',
  path: '/market-quote/instruments/exchange/NSE.csv.gz',
  headers: { 'User-Agent': 'Mozilla/5.0' }
}, (res) => {
  if (res.statusCode !== 200) {
    console.error('Download failed, status:', res.statusCode);
    process.exit(1);
  }

  const gunzip = zlib.createGunzip();
  let csvData = '';
  res.pipe(gunzip);

  gunzip.on('data', (chunk) => {
    csvData += chunk.toString();
  });

  gunzip.on('end', () => {
    const lines = csvData.split('\n');
    console.log('Parsing', lines.length, 'lines...');
    
    const symbolMap = {
      '^NSEI': 'NSE_INDEX|Nifty 50',
      '^NSEBANK': 'NSE_INDEX|Nifty Bank',
      'NIFTY 50': 'NSE_INDEX|Nifty 50',
      'BANK NIFTY': 'NSE_INDEX|Nifty Bank',
      'NIFTY_FIN_SERVICE.NS': 'NSE_INDEX|Nifty Fin Service',
      '^NSEMDCP50': 'NSE_INDEX|NIFTY MID SELECT',
    };

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(',').map(s => s.replace(/^"|"$/g, ''));
      if (parts.length >= 12 && parts[11] === 'NSE_EQ') {
        const key = parts[0];
        const sym = parts[2];
        if (key && sym) {
          symbolMap[sym] = key;
          symbolMap[sym + '.NS'] = key;
        }
      }
    }

    const outPath = path.join(__dirname, '..', 'lib', 'upstox-map.json');
    fs.writeFileSync(outPath, JSON.stringify(symbolMap, null, 2));
    console.log('Successfully saved upstox-map.json with entries:', Object.keys(symbolMap).length);
  });
});

req.on('error', (err) => {
  console.error('Request error:', err);
});
