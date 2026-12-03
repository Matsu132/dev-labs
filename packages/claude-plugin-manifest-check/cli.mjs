#!/usr/bin/env node
import {checkPlugin} from './check.mjs';

function parse(args) {
  let market;
  let plugin;
  let repoProfile = false;
  let flags = true;
  for (let i=0;i<args.length;i++) {
    const arg = args[i];
    if (flags && arg === '--') { flags = false; continue; }
    if (flags && arg === '--repo-profile') {
      if (repoProfile) return;
      repoProfile = true;
      continue;
    }
    if (flags && arg === '--marketplace') {
      const value = args[++i];
      if (market !== undefined || !value || value.startsWith('-')) return;
      market = value;
      continue;
    }
    if (plugin !== undefined || (flags && arg.startsWith('-')) || !arg) return;
    plugin = arg;
  }
  return plugin ? {plugin,market,repoProfile} : undefined;
}
const options = parse(process.argv.slice(2));
if (!options) {
  console.error('{"code":"INPUT_ARGUMENTS"}');
  process.exitCode = 2;
} else {
  try {
    const findings = checkPlugin(options.plugin,{marketplaceRoot:options.market,repoProfile:options.repoProfile});
    console.log(JSON.stringify({findings}));
    process.exitCode = findings.length ? 1 : 0;
  } catch {
    console.error('{"code":"INPUT_READ"}');
    process.exitCode = 2;
  }
}
