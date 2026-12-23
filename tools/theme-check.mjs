import { check } from '@shopify/theme-check-node';
const root = process.argv[2];
const offenses = await check(root);
const sev = ['ERROR','WARNING','INFO'];
const by = {};
for (const o of offenses) { (by[o.severity] ||= []).push(o); }
for (const s of [0,1,2]) for (const o of (by[s]||[])) console.log(`${sev[s]} ${o.check} ${o.uri.replace('file://'+root,'')}:${o.start?.line+1} ${o.message}`);
console.log('TOTAL', offenses.length, 'errors', (by[0]||[]).length, 'warnings', (by[1]||[]).length, 'info', (by[2]||[]).length);
