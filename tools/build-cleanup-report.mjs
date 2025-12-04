import fs from 'node:fs';

function read(p) {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return '';
  }
}

function readJSON(p) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

const depJson = readJSON('tools/depcruise.json');
const madgeTxt = read('tools/madge.txt');
const knip = readJSON('tools/knip.json');
const tsprune = read('tools/tsprune.txt');
const sloc = read('tools/sloc.txt');
const jscpd =
  readJSON('tools/jscpd-report.json') ||
  readJSON('tools/jscpd-report.json.gz');

function section(title, body) {
  return `## ${title}\n\n${body.trim()}\n`;
}

let cycles = 0;
if (madgeTxt) {
  const match = madgeTxt.match(/Found (\\d+) circular/);
  cycles = match ? Number(match[1]) : 0;
}

const unusedFiles = knip?.files?.unused ?? [];
const unusedExports = knip?.exports?.unused ?? [];
const dupCount = jscpd?.statistics?.total?.clones || 0;
const dupLines = jscpd?.statistics?.total?.duplicatedLines || 0;

const plan = `# CLEANUP_PLAN (initial)

${section('Summary Metrics', `

- SLOC snapshot:

\`\`\`
${sloc || 'n/a'}
\`\`\`

- Circular dependencies (madge): ${cycles}
- Duplicate code (jscpd): ${dupCount} clones, ${dupLines || 0} lines
- Unused files (knip): ${unusedFiles.length}
- Unused exports (knip): ${unusedExports.length}

`)}

${section('High-Value Targets', `

- **Delete**: Unused files (knip), fully-orphaned modules (depcruise “orphan” if present).
- **Merge/Dedup**: Functions/components detected by jscpd (see tools/jscpd-report.json).
- **Break Cycles**: See tools/madge.txt + tools/depcruise.html for cycle paths.
- **Prune Exports**: Items listed in tools/tsprune.txt and knip exports.

`)}

${section('Batch Workflow', `

For each batch (10–30 files max):

1) Plan (delete / merge / simplify).
2) Refactor with auto-import updates.
3) Run \`npm run verify:safe\`.
4) If any check fails: revert this batch, diagnose root-cause, fix without adding “band-aids”.
5) Commit with a clear message; append decisions to this file.

`)}

${section('Detailed Listings', `

### Unused files (knip)
${unusedFiles.slice(0, 200).map(f => '- ' + f).join('\\n') || '_none detected_'}

### Unused exports (knip)
${unusedExports.slice(0, 200).map(e => '- ' + e.file + ' :: ' + e.name).join('\\n') || '_none detected_'}

### Duplicate fragments (jscpd – see report for exact locations)
- Total clones: ${dupCount}, duplicated lines: ${dupLines || 0}

### Circular deps (see tools/madge.txt for paths)
\`\`\`
${(madgeTxt || '').slice(0, 4000)}
\`\`\`

`)}

${section('Non-Negotiables', `

- Fix root causes; prefer deletion/simplification over new code.
- No new deps unless essential and documented.
- Small, reversible commits with passing \`verify:safe\`.

`)}
`;

fs.writeFileSync('CLEANUP_PLAN.md', plan, 'utf8');
console.log('Wrote CLEANUP_PLAN.md');

