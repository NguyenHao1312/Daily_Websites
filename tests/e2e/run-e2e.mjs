import fs from 'node:fs';
import path from 'node:path';
import { run } from 'node:test';
import { spec, tap } from 'node:test/reporters';

const E2E_ROOT = import.meta.dirname;
const SUITES_DIR = path.join(E2E_ROOT, 'suites');

function printUsage() {
  console.error(
    'Usage:\n' +
      '  node tests/e2e/run-e2e.mjs --self-test [--reporter=spec|tap]\n' +
      '  node tests/e2e/run-e2e.mjs [--tier=1|2|3|4|all] [--suite=<name[,name2]>] [--reporter=spec|tap]'
  );
}

function parseArgs(argv) {
  const opts = {
    selfTest: false,
    tier: 'all',
    suites: [],
    reporter: 'spec'
  };

  for (const arg of argv) {
    if (arg === '--self-test') {
      opts.selfTest = true;
    } else if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    } else if (arg.startsWith('--tier=')) {
      opts.tier = arg.slice('--tier='.length).trim();
    } else if (arg.startsWith('--suite=')) {
      const raw = arg.slice('--suite='.length).trim();
      if (!raw) {
        console.error('Error: --suite requires at least one suite name.');
        process.exit(2);
      }
      for (const item of raw.split(',')) {
        const trimmed = item.trim();
        if (trimmed) opts.suites.push(trimmed);
      }
    } else if (arg.startsWith('--reporter=')) {
      opts.reporter = arg.slice('--reporter='.length).trim();
    } else {
      console.error(`Error: Unknown CLI flag "${arg}".`);
      printUsage();
      process.exit(2);
    }
  }

  if (!['1', '2', '3', '4', 'all'].includes(opts.tier)) {
    console.error(`Error: Invalid --tier="${opts.tier}". Expected 1, 2, 3, 4, or all.`);
    process.exit(2);
  }

  if (!['spec', 'tap'].includes(opts.reporter)) {
    console.error(`Error: Invalid --reporter="${opts.reporter}". Expected spec or tap.`);
    process.exit(2);
  }

  return opts;
}

function resolveFiles(opts) {
  if (opts.selfTest) {
    const selfTestPath = path.join(E2E_ROOT, 'self-test.mjs');
    if (!fs.existsSync(selfTestPath)) {
      console.error(`Error: Missing self-test file: ${selfTestPath}`);
      process.exit(2);
    }
    return [selfTestPath];
  }

  if (!fs.existsSync(SUITES_DIR)) {
    console.error(`Error: Suites directory does not exist: ${SUITES_DIR}`);
    process.exit(2);
  }

  if (opts.suites.length > 0) {
    const resolved = [];
    for (const rawName of opts.suites) {
      const fileName = rawName.endsWith('.mjs') ? rawName : `${rawName}.test.mjs`;
      const fullPath = path.join(SUITES_DIR, fileName);
      if (!fs.existsSync(fullPath)) {
        console.error(`Error: Suite file not found for "${rawName}": ${fullPath}`);
        process.exit(2);
      }
      resolved.push(fullPath);
    }
    return resolved;
  }

  const allSuites = fs
    .readdirSync(SUITES_DIR)
    .filter((f) => f.endsWith('.test.mjs'))
    .sort()
    .map((f) => path.join(SUITES_DIR, f));

  if (allSuites.length === 0) {
    console.error(`Error: No *.test.mjs suite files found under ${SUITES_DIR}`);
    process.exit(2);
  }

  return allSuites;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const files = resolveFiles(opts);
  const testNamePatterns =
    !opts.selfTest && opts.tier !== 'all'
      ? [new RegExp(`\\[Tier ${opts.tier}\\]`)]
      : undefined;

  const stream = run({
    files,
    testNamePatterns,
    isolation: 'process',
    concurrency: 1
  });

  let executedCount = 0;
  let failedCount = 0;
  let summaryData = null;

  stream.on('test:pass', (data) => {
    if (data?.details?.type !== 'suite' && data?.name !== data?.file) {
      executedCount += 1;
    }
  });

  stream.on('test:fail', (data) => {
    if (data?.details?.type !== 'suite') {
      failedCount += 1;
      if (data?.name !== data?.file) {
        executedCount += 1;
      }
    }
  });

  stream.on('test:summary', (data) => {
    summaryData = data;
  });

  const reporter = opts.reporter === 'tap' ? tap : new spec();
  const formatted = stream.compose(reporter);

  await new Promise((resolve, reject) => {
    formatted.on('data', (chunk) => {
      process.stdout.write(chunk);
    });
    formatted.once('end', resolve);
    formatted.once('error', reject);
  });

  const ok =
    failedCount === 0 &&
    Boolean(summaryData?.success) &&
    (summaryData?.counts?.failed ?? 0) === 0 &&
    executedCount > 0;

  if (!ok) {
    if (executedCount === 0) {
      console.error(
        `\nError: Zero tests executed (tier=${opts.tier}, suites=${opts.suites.join(',') || 'all'}).`
      );
    }
    process.exitCode = 1;
  } else {
    process.exitCode = 0;
  }
}

await main();
