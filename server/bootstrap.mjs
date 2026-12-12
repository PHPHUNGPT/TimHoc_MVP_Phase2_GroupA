import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<16)){console.error('Node.js 22.16+ is required (recommended 24 LTS). Current: '+process.version);process.exit(1);}
if(existsSync('.env'))loadEnvFile('.env');
await import(process.argv.includes('--api')?'./index.mjs':'./next.mjs');
