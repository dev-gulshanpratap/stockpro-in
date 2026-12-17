import { generateVAPIDKeys } from 'web-push';
import { randomBytes } from 'node:crypto';
if (!process.stdout.isTTY) throw Error('Run interactively in a private terminal');
const keys = generateVAPIDKeys();
console.log('Set these values privately in Vercel. Never share this output or commit it.');
console.log('NEXT_PUBLIC_VAPID_PUBLIC_KEY=' + keys.publicKey);
console.log('VAPID_PRIVATE_KEY=' + keys.privateKey);
console.log('SP_ALERT_CRON_SECRET=' + randomBytes(32).toString('hex'));
