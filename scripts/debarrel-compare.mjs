#!/usr/bin/env node
/**
 * Compare two debarrel eval result files.
 *
 * Usage:
 *   node scripts/debarrel-compare.mjs
 *   node scripts/debarrel-compare.mjs .debarrel-eval/debarrel-eval-before.json .debarrel-eval/debarrel-eval-after.json
 */

import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultBefore = path.join(
  repoRoot,
  '.debarrel-eval/debarrel-eval-before-prod.json'
);
const defaultAfter = path.join(repoRoot, '.debarrel-eval/debarrel-eval-after-prod.json');
const legacyBefore = path.join(repoRoot, '.debarrel-eval/debarrel-eval-before.json');
const legacyAfter = path.join(repoRoot, '.debarrel-eval/debarrel-eval-after.json');

function delta(beforeValue, afterValue) {
  const before = Number(beforeValue ?? 0);
  const after = Number(afterValue ?? 0);
  const diff = after - before;
  const pct = before === 0 ? (after === 0 ? 0 : 100) : (diff / before) * 100;

  return {
    before,
    after,
    change: Number(diff.toFixed(2)),
    percent: Number(pct.toFixed(2)),
  };
}

function timingDelta(beforeTimings, afterTimings, name) {
  const before = beforeTimings[name]?.seconds ?? 0;
  const after = afterTimings[name]?.seconds ?? 0;
  return {
    ...delta(before, after),
    beforeOk: beforeTimings[name]?.ok ?? null,
    afterOk: afterTimings[name]?.ok ?? null,
  };
}

function formatDelta(metric) {
  const sign = metric.change > 0 ? '+' : '';
  return `${metric.before} -> ${metric.after} (${sign}${metric.change}, ${sign}${metric.percent}%)`;
}

function main() {
  let beforePath = process.argv[2] ? path.resolve(process.argv[2]) : defaultBefore;
  let afterPath = process.argv[3] ? path.resolve(process.argv[3]) : defaultAfter;

  if (!existsSync(beforePath) && existsSync(legacyBefore)) {
    beforePath = legacyBefore;
  }
  if (!existsSync(afterPath) && existsSync(legacyAfter)) {
    afterPath = legacyAfter;
  }

  if (!existsSync(beforePath)) {
    console.error(`Missing before file: ${beforePath}`);
    process.exit(1);
  }
  if (!existsSync(afterPath)) {
    console.error(`Missing after file: ${afterPath}`);
    process.exit(1);
  }

  const before = JSON.parse(readFileSync(beforePath, 'utf8'));
  const after = JSON.parse(readFileSync(afterPath, 'utf8'));

  const beforeTimings = Object.fromEntries((before.timings ?? []).map(t => [t.name, t]));
  const afterTimings = Object.fromEntries((after.timings ?? []).map(t => [t.name, t]));

  const report = {
    meta: {
      before: {
        label: before.label,
        branch: before.git?.branch ?? null,
        commit: before.git?.commit ?? null,
        timestamp: before.timestamp,
        file: path.relative(repoRoot, beforePath),
      },
      after: {
        label: after.label,
        branch: after.git?.branch ?? null,
        commit: after.git?.commit ?? null,
        timestamp: after.timestamp,
        file: path.relative(repoRoot, afterPath),
      },
    },
    buildTime: timingDelta(beforeTimings, afterTimings, 'build'),
    testTime: timingDelta(beforeTimings, afterTimings, 'test'),
    typecheckTime: timingDelta(beforeTimings, afterTimings, 'typecheck'),
    bundleSizeKb: delta(before.bundle?.kb, after.bundle?.kb),
    bundleSizeMb: delta(before.bundle?.mb, after.bundle?.mb),
    barrelImports: delta(before.imports?.barrelImports, after.imports?.barrelImports),
    directImports: delta(before.imports?.directImports, after.imports?.directImports),
    barrelImportPercent: delta(
      before.imports?.barrelImportPercent,
      after.imports?.barrelImportPercent
    ),
    circularDeps: delta(before.circularDeps?.cycleCount, after.circularDeps?.cycleCount),
    rspackModules: delta(before.profile?.modules, after.profile?.modules),
    rspackChunks: delta(before.profile?.chunks, after.profile?.chunks),
    rspackAssetsSizeMb: delta(before.profile?.assetsSizeMb, after.profile?.assetsSizeMb),
    rspackReportedTimeMs: delta(
      before.profile?.rspackTimeMs,
      after.profile?.rspackTimeMs
    ),
  };

  const reportPath = beforePath.includes('-prod')
    ? 'debarrel-eval-report-prod.json'
    : 'debarrel-eval-report.json';
  const outPath = path.join(repoRoot, '.debarrel-eval', reportPath);
  writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);

  console.log('Debarrel comparison report');
  console.log('==========================');
  console.log(
    `Before: ${report.meta.before.branch ?? 'unknown'} (${report.meta.before.commit?.slice(0, 7) ?? 'unknown'})`
  );
  console.log(
    `After:  ${report.meta.after.branch ?? 'unknown'} (${report.meta.after.commit?.slice(0, 7) ?? 'unknown'})`
  );
  console.log('');
  console.log(`buildTime:          ${formatDelta(report.buildTime)}`);
  console.log(`testTime:           ${formatDelta(report.testTime)}`);
  console.log(`typecheckTime:      ${formatDelta(report.typecheckTime)}`);
  console.log(`bundleSizeKb:       ${formatDelta(report.bundleSizeKb)}`);
  console.log(`barrelImports:      ${formatDelta(report.barrelImports)}`);
  console.log(`directImports:      ${formatDelta(report.directImports)}`);
  console.log(`barrelImportPercent:${formatDelta(report.barrelImportPercent)}`);
  console.log(`circularDeps:       ${formatDelta(report.circularDeps)}`);
  if (report.rspackModules.before || report.rspackModules.after) {
    console.log(`rspackModules:      ${formatDelta(report.rspackModules)}`);
    console.log(`rspackChunks:       ${formatDelta(report.rspackChunks)}`);
    console.log(`rspackAssetsSizeMb: ${formatDelta(report.rspackAssetsSizeMb)}`);
    console.log(`rspackReportedMs:   ${formatDelta(report.rspackReportedTimeMs)}`);
  }
  console.log('');
  console.log(`Saved report to ${path.relative(repoRoot, outPath)}`);
  console.log(JSON.stringify(report, null, 2));
}

main();
