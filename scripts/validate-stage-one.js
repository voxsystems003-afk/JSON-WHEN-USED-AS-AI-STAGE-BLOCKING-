#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { runStageOne } = require('../src/stage-one');

function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    process.stderr.write('Usage: node scripts/validate-stage-one.js <input.json>\n');
    process.exitCode = 64;
    return;
  }
  let input;
  try {
    input = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), inputPath), 'utf8'));
  } catch (error) {
    process.stderr.write('Could not read input envelope: ' + error.message + '\n');
    process.exitCode = 64;
    return;
  }
  const root = path.resolve(__dirname, '..');
  const schemas = {
    sceneStateSchema: JSON.parse(fs.readFileSync(path.join(root, 'scene-state/scene-state.schema.json'), 'utf8')),
    patchSchema: JSON.parse(fs.readFileSync(path.join(root, 'scene-state/json-patch.schema.json'), 'utf8'))
  };
  const result = runStageOne(input, schemas);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  process.exitCode = result.verdict === 'TRUE' ? 0 : result.verdict === 'FALSE' ? 1 : 2;
}
main();
