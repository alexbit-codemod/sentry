#!/usr/bin/env node
/**
 * Collect debarrel evaluation metrics for the current working tree.
 *
 * Usage:
 *   node scripts/debarrel-eval.mjs before
 *   node scripts/debarrel-eval.mjs after
 *   node scripts/debarrel-eval.mjs after --imports-only
 *   node scripts/debarrel-eval.mjs after --skip-test --skip-madge
 *   node scripts/debarrel-eval.mjs before-prod --production --profile --skip-test --skip-typecheck
 *
 * Environment overrides:
 *   DEBARREL_BUILD_CMD   (default: pnpm run build)
 *   DEBARREL_TEST_CMD    (default: CI=true node scripts/test.js --ci --maxWorkers=50%)
 *   DEBARREL_TYPECHECK_CMD (default: pnpm run typecheck)
 */

import {execSync} from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const config = {
  commands: {
    build: process.env.DEBARREL_BUILD_CMD ?? 'pnpm run build',
    test:
      process.env.DEBARREL_TEST_CMD ??
      'CI=true node scripts/test.js --ci --maxWorkers=50%',
    typecheck: process.env.DEBARREL_TYPECHECK_CMD ?? 'pnpm run typecheck',
  },
  srcDirs: ['static/app', 'static/gsApp', 'static/gsAdmin', 'tests/js'],
  distDir: 'src/sentry/static/sentry/dist',
  extensions: ['.ts', '.tsx', '.js', '.jsx'],
  pathAliases: [
    {prefix: 'sentry/', base: 'static/app/'},
    {prefix: '@sentry/scraps/', base: 'static/app/components/core/'},
    {prefix: 'getsentry/', base: 'static/gsApp/'},
    {prefix: 'admin/', base: 'static/gsAdmin/'},
    {prefix: 'sentry-test/', base: 'tests/js/sentry-test/'},
    {prefix: 'sentry-fixture/', base: 'tests/js/fixtures/'},
    {prefix: 'getsentry-test/', base: 'tests/js/getsentry-test/'},
  ],
  outDir: '.debarrel-eval',
};

const MODULE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
const IMPORT_FROM_RE =
  /(?:import\s+(?:type\s+)?[\s\S]*?\sfrom|export\s+(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?)\s+from)\s+['"]([^'"]+)['"]/g;
const DYNAMIC_IMPORT_RE = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

function parseArgs(argv) {
  const flags = new Set();
  const positional = [];

  for (const arg of argv) {
    if (arg.startsWith('--')) {
      flags.add(arg);
      continue;
    }
    positional.push(arg);
  }

  return {
    label: positional[0] ?? 'run',
    importsOnly: flags.has('--imports-only'),
    skipBuild: flags.has('--skip-build') || flags.has('--imports-only'),
    skipTest: flags.has('--skip-test') || flags.has('--imports-only'),
    skipTypecheck: flags.has('--skip-typecheck') || flags.has('--imports-only'),
    skipMadge: flags.has('--skip-madge') || flags.has('--imports-only'),
    productionBuild: flags.has('--production'),
    profile: flags.has('--profile'),
  };
}

function effectiveLabel(args) {
  const parts = [args.label];
  if (args.productionBuild) {
    parts.push('prod');
  }
  return parts.join('-');
}

function summarizeRspackStats(stats, statsPath) {
  const assets = stats.assets ?? [];
  return {
    statsFile: statsPath,
    modules: stats.modules?.length ?? 0,
    chunks: stats.chunks?.length ?? 0,
    assets: assets.length,
    rspackTimeMs: stats.time ?? null,
    assetsSizeBytes: assets.reduce((sum, asset) => sum + (asset.size ?? 0), 0),
    assetsSizeMb: Number(
      (assets.reduce((sum, asset) => sum + (asset.size ?? 0), 0) / 1024 / 1024).toFixed(2)
    ),
  };
}

function timeProfileBuild(name, command, label) {
  const start = performance.now();
  const statsPath = path.join(repoRoot, config.outDir, `rspack-stats-${label}.json`);

  try {
    const output = execSync(command, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      maxBuffer: 200 * 1024 * 1024,
    });
    writeFileSync(statsPath, output);
    const stats = JSON.parse(output);

    return {
      name,
      command,
      ok: true,
      seconds: Number(((performance.now() - start) / 1000).toFixed(2)),
      profile: summarizeRspackStats(stats, path.relative(repoRoot, statsPath)),
    };
  } catch (error) {
    return {
      name,
      command,
      ok: false,
      seconds: Number(((performance.now() - start) / 1000).toFixed(2)),
      profile: {
        ok: false,
        reason: error.stderr?.toString?.() ?? error.message,
      },
    };
  }
}

function getGitInfo() {
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const commit = execSync('git rev-parse HEAD', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return {branch, commit};
  } catch {
    return {branch: null, commit: null};
  }
}

function timeCommand(name, command) {
  const start = performance.now();

  try {
    execSync(command, {cwd: repoRoot, stdio: 'inherit'});
    return {
      name,
      command,
      ok: true,
      seconds: Number(((performance.now() - start) / 1000).toFixed(2)),
    };
  } catch {
    return {
      name,
      command,
      ok: false,
      seconds: Number(((performance.now() - start) / 1000).toFixed(2)),
    };
  }
}

function walk(dir) {
  const absDir = path.join(repoRoot, dir);
  if (!existsSync(absDir)) {
    return [];
  }

  return readdirSync(absDir).flatMap(file => {
    const fullPath = path.join(absDir, file);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      return walk(path.join(dir, file));
    }
    if (!config.extensions.includes(path.extname(fullPath))) {
      return [];
    }

    return [fullPath];
  });
}

function getDirSize(dir) {
  const absDir = path.join(repoRoot, dir);
  if (!existsSync(absDir)) {
    return {bytes: 0, files: 0};
  }

  return readdirSync(absDir).reduce(
    (total, file) => {
      const fullPath = path.join(absDir, file);
      const stats = statSync(fullPath);

      if (stats.isDirectory()) {
        const nested = getDirSize(path.join(dir, file));
        return {
          bytes: total.bytes + nested.bytes,
          files: total.files + nested.files,
        };
      }

      return {
        bytes: total.bytes + stats.size,
        files: total.files + 1,
      };
    },
    {bytes: 0, files: 0}
  );
}

function resolveCandidatePath(importPath, fromFile) {
  if (importPath.startsWith('.')) {
    return path.normalize(path.join(path.dirname(fromFile), importPath));
  }

  const alias = config.pathAliases.find(({prefix}) => importPath.startsWith(prefix));
  if (!alias) {
    return undefined;
  }

  return path.join(repoRoot, alias.base, importPath.slice(alias.prefix.length));
}

function resolveImportTarget(importPath, fromFile) {
  if (importPath.endsWith('/index')) {
    return {kind: 'barrel', reason: 'explicit-index-suffix'};
  }

  const candidate = resolveCandidatePath(importPath, fromFile);
  if (candidate === undefined) {
    return {kind: 'external'};
  }

  for (const ext of MODULE_EXTENSIONS) {
    if (existsSync(`${candidate}${ext}`)) {
      return {kind: 'direct', resolved: `${candidate}${ext}`};
    }
  }

  for (const ext of MODULE_EXTENSIONS) {
    const indexPath = path.join(candidate, `index${ext}`);
    if (existsSync(indexPath)) {
      return {kind: 'barrel', reason: 'directory-index', resolved: indexPath};
    }
  }

  return {kind: 'unknown', resolved: candidate};
}

function collectImportPaths(content) {
  const paths = [];

  for (const regex of [IMPORT_FROM_RE, DYNAMIC_IMPORT_RE]) {
    regex.lastIndex = 0;
    let match = regex.exec(content);
    while (match) {
      paths.push(match[1]);
      match = regex.exec(content);
    }
  }

  return paths;
}

function analyzeImports() {
  const files = config.srcDirs.flatMap(dir => walk(dir));

  let totalImports = 0;
  let barrelImports = 0;
  let directImports = 0;
  let externalImports = 0;
  let unknownImports = 0;

  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    const importPaths = collectImportPaths(content);

    for (const importPath of importPaths) {
      totalImports++;
      const resolution = resolveImportTarget(importPath, file);

      switch (resolution.kind) {
        case 'barrel':
          barrelImports++;
          break;
        case 'direct':
          directImports++;
          break;
        case 'external':
          externalImports++;
          break;
        default:
          unknownImports++;
          break;
      }
    }
  }

  const localImports = barrelImports + directImports + unknownImports;

  return {
    filesScanned: files.length,
    totalImports,
    barrelImports,
    directImports,
    externalImports,
    unknownImports,
    barrelImportPercent:
      localImports === 0 ? 0 : Number(((barrelImports / localImports) * 100).toFixed(2)),
  };
}

function analyzeCircularDeps() {
  const madgeTargets = config.srcDirs
    .map(dir => path.join(repoRoot, dir))
    .filter(dir => existsSync(dir));

  if (madgeTargets.length === 0) {
    return {ok: false, skipped: true, reason: 'no source directories found'};
  }

  try {
    const output = execSync(
      [
        'npx',
        '--yes',
        'madge',
        ...madgeTargets,
        '--circular',
        '--extensions',
        'ts,tsx',
        '--ts-config',
        'tsconfig.json',
        '--json',
      ].join(' '),
      {
        cwd: repoRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    ).trim();

    const cycles = output ? JSON.parse(output) : [];
    return {
      ok: true,
      skipped: false,
      cycleCount: Array.isArray(cycles) ? cycles.length : 0,
      cycles: Array.isArray(cycles) ? cycles.slice(0, 20) : [],
    };
  } catch (error) {
    const stderr = error.stderr?.toString?.() ?? error.message;
    return {
      ok: false,
      skipped: true,
      reason: 'madge failed or is unavailable',
      detail: String(stderr).trim().split('\n').slice(-3).join('\n'),
    };
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const label = effectiveLabel(args);
  const git = getGitInfo();
  const profileBuildCommand =
    'NO_TS_FORK=1 NODE_ENV=production pnpm exec rspack --mode production --profile --json --config ./rspack.config.ts';
  const buildCommand = args.profile
    ? profileBuildCommand
    : args.productionBuild
      ? 'NODE_ENV=production pnpm run build-production'
      : config.commands.build;

  const results = {
    label,
    timestamp: new Date().toISOString(),
    git,
    options: args,
    timings: [],
    profile: null,
    imports: analyzeImports(),
    bundle: {
      distDir: config.distDir,
      bytes: 0,
      files: 0,
      kb: 0,
      mb: 0,
    },
    circularDeps: args.skipMadge
      ? {skipped: true, reason: 'disabled via flag'}
      : analyzeCircularDeps(),
  };

  if (!args.skipBuild) {
    const buildTiming = args.profile
      ? timeProfileBuild('build', buildCommand, label)
      : timeCommand('build', buildCommand);
    results.timings.push(buildTiming);
    if (buildTiming.profile) {
      results.profile = buildTiming.profile;
    }

    const bundleStats = getDirSize(config.distDir);
    results.bundle.bytes = bundleStats.bytes;
    results.bundle.files = bundleStats.files;
    results.bundle.kb = Number((bundleStats.bytes / 1024).toFixed(2));
    results.bundle.mb = Number((bundleStats.bytes / 1024 / 1024).toFixed(2));
  }

  if (!args.skipTypecheck) {
    results.timings.push(timeCommand('typecheck', config.commands.typecheck));
  }

  if (!args.skipTest) {
    results.timings.push(timeCommand('test', config.commands.test));
  }

  mkdirSync(path.join(repoRoot, config.outDir), {recursive: true});
  const outPath = path.join(repoRoot, config.outDir, `debarrel-eval-${label}.json`);
  writeFileSync(outPath, `${JSON.stringify(results, null, 2)}\n`);

  console.log(`\nSaved results to ${path.relative(repoRoot, outPath)}`);
  console.log(JSON.stringify(results, null, 2));
}

main();
