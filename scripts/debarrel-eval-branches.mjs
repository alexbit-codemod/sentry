#!/usr/bin/env node
/**
 * Run debarrel eval on two git branches and print a comparison report.
 *
 * Usage:
 *   node scripts/debarrel-eval-branches.mjs
 *   node scripts/debarrel-eval-branches.mjs --base master --head ref/remove-barrel-files
 *   node scripts/debarrel-eval-branches.mjs --production --profile --skip-test --skip-typecheck
 *   node scripts/debarrel-eval-branches.mjs --stash
 *
 * This script checks out each branch in turn. Commit or stash local changes first,
 * or pass --stash to auto-stash and restore afterward.
 */

import {execSync, spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evalScript = path.join(repoRoot, 'scripts/debarrel-eval.mjs');
const compareScript = path.join(repoRoot, 'scripts/debarrel-compare.mjs');

function parseArgs(argv) {
  const options = {
    base: 'master',
    head: 'ref/remove-barrel-files',
    stash: false,
    forwardArgs: [],
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--base') {
      options.base = argv[++i];
      continue;
    }
    if (arg === '--head') {
      options.head = argv[++i];
      continue;
    }
    if (arg === '--stash') {
      options.stash = true;
      continue;
    }
    options.forwardArgs.push(arg);
  }

  return options;
}

function git(command, {ignoreError = false} = {}) {
  try {
    return execSync(`git ${command}`, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  } catch (error) {
    if (ignoreError) {
      return null;
    }
    throw error;
  }
}

function runNode(scriptPath, args) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: repoRoot,
    stdio: 'inherit',
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function ensureCleanEnough(allowStash) {
  const status = git('status --porcelain');
  if (!status) {
    return {
      stashed: false,
      stashPopped: false,
      originalBranch: git('rev-parse --abbrev-ref HEAD'),
    };
  }

  if (!allowStash) {
    console.error(
      'Working tree has uncommitted changes. Commit/stash them first, or rerun with --stash.'
    );
    process.exit(1);
  }

  const originalBranch = git('rev-parse --abbrev-ref HEAD');
  // Stash tracked changes only so untracked scripts/debarrel-*.mjs stay on disk.
  git('stash push -m "debarrel-eval temporary stash"');
  return {stashed: true, stashPopped: false, originalBranch};
}

function popStashIfNeeded(state) {
  if (state.stashed && !state.stashPopped) {
    git('stash pop');
    state.stashPopped = true;
  }
}

function checkout(branchOrCommit) {
  execSync(`git checkout ${branchOrCommit}`, {cwd: repoRoot, stdio: 'inherit'});
}

function restore(state) {
  checkout(state.originalBranch);
  if (state.stashed && !state.stashPopped) {
    git('stash pop');
    state.stashPopped = true;
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const hasLocalChanges = Boolean(git('status --porcelain'));
  const state = ensureCleanEnough(options.stash || hasLocalChanges);

  console.log(`Base branch: ${options.base}`);
  console.log(`Head branch: ${options.head}`);
  console.log('');

  try {
    checkout(options.base);
    runNode(evalScript, ['before', ...options.forwardArgs]);

    checkout(options.head);
    popStashIfNeeded(state);
    runNode(evalScript, ['after', ...options.forwardArgs]);

    runNode(compareScript, []);
  } finally {
    console.log('\nRestoring original branch...');
    restore(state);
  }
}

main();
