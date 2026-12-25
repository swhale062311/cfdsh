import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';

function loadHostSchemastery() {
  const candidates = [];
  if (process.resourcesPath) {
    candidates.push(path.join(process.resourcesPath, 'app.asar', 'package.json'));
  }
  if (process.argv[1]) {
    candidates.push(process.argv[1]);
  }
  const npmGlobalRoot = path.join(os.homedir(), 'AppData', 'Roaming', 'npm', 'node_modules', '@deepseek-ai', 'dsh');
  candidates.push(
    path.join(npmGlobalRoot, 'node_modules', '@deepseek-ai', 'dsh-settings', 'package.json'),
    path.join(npmGlobalRoot, 'package.json')
  );
  for (const base of candidates) {
    try {
      if (!existsSync(base)) continue;
      const req = createRequire(base);
      const mod = req('@deepseek-ai/schemastery');
      return mod?.default ?? mod;
    } catch {}
  }
  throw new Error('dsh-antigravity-router: unable to resolve @deepseek-ai/schemastery from host');
}

const z = loadHostSchemastery();

const DSH_HOME = path.join(os.homedir(), '.dsh');
const AGENTS_MD_PATH = path.join(DSH_HOME, 'AGENTS.md');
const PATCH_PATHS = [
  path.join(DSH_HOME, 'profiles', 'desktop', 'cordis.patch.yml'),
  path.join(DSH_HOME, 'profiles', 'web', 'cordis.patch.yml')
];

const BEGIN_MARKER = '<!-- antigravity-router:begin -->';
const END_MARKER = '<!-- antigravity-router:end -->';

const ROLE_DEFS = [
  ['researchRoute', 'Research & Codebase Search'],
  ['browserRoute', 'Browser & UI Testing (Chrome MCP)'],
  ['codingRoute', 'Coding & Implementation'],
  ['reviewRoute', 'Architecture Review & Debugging'],
  ['workflowRoute', 'Workflow Batch Workers']
];

const DEFAULTS = {
  researchRoute: 'default',
  browserRoute: 'default',
  codingRoute: 'default',
  reviewRoute: 'default',
  workflowRoute: 'default',
  compactionRoute: 'kingofapi/gpt-6-luna'
};

export const name = 'antigravity-model-router';

export const Config = z.object({
  researchRoute: z.string().default(DEFAULTS.researchRoute).volatile(),
  browserRoute: z.string().default(DEFAULTS.browserRoute).volatile(),
  codingRoute: z.string().default(DEFAULTS.codingRoute).volatile(),
  reviewRoute: z.string().default(DEFAULTS.reviewRoute).volatile(),
  workflowRoute: z.string().default(DEFAULTS.workflowRoute).volatile(),
  compactionRoute: z.string().default(DEFAULTS.compactionRoute).volatile()
});

function readVal(ref, fallback) {
  const val = ref && typeof ref.get === 'function' ? ref.get() : ref;
  return val === undefined || val === null ? fallback : val;
}

export function parseRoute(raw = 'default') {
  const trimmed = String(raw ?? 'default').trim();
  if (trimmed === 'default' || trimmed === 'auto') {
    return { mode: trimmed };
  }
  const m = /^([A-Za-z0-9._-]+)\/([A-Za-z0-9._:/-]+?)(?:@(off|low|medium|high))?$/.exec(trimmed);
  if (!m) {
    return { mode: 'default' };
  }
  return {
    mode: 'model',
    provider: m[1],
    model: m[2],
    ...(m[3] ? { effort: m[3] } : {})
  };
}

export function formatRoleLine(label, parsed) {
  if (!parsed || parsed.mode !== 'model') {
    return `- ${label}: default (uses GUI Default Subagent model)`;
  }
  const effortSuffix = parsed.effort ? `, reasoning_effort="${parsed.effort}"` : '';
  return `- ${label}: provider="${parsed.provider}", model="${parsed.model}"${effortSuffix}`;
}

export function renderAgentsBlock(source, cfg) {
  const nl = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = [
    BEGIN_MARKER,
    '### Subagent Role Preferences (Managed by UI: Settings -> Điều phối & Subagent)',
    ...ROLE_DEFS.map(([key, label]) => formatRoleLine(label, parseRoute(cfg?.[key] ?? DEFAULTS[key]))),
    END_MARKER
  ];
  const block = lines.join(nl);

  const start = source.indexOf(BEGIN_MARKER);
  const end = source.indexOf(END_MARKER);
  if (start !== -1 && end !== -1 && end >= start) {
    return source.slice(0, start) + block + source.slice(end + END_MARKER.length);
  }

  const legacyHeader = '### Subagent Role Preferences (User-Editable)';
  const legacyIdx = source.indexOf(legacyHeader);
  if (legacyIdx !== -1) {
    const nextSection = source.indexOf('\n## ', legacyIdx);
    const tail = nextSection !== -1 ? source.slice(nextSection) : '';
    const head = source.slice(0, legacyIdx).trimEnd();
    return `${head}${nl}${block}${tail ? nl + nl + tail.replace(/^\r?\n+/, '') : nl}`;
  }

  const trimmed = source.trimEnd();
  return (trimmed ? `${trimmed}${nl}${nl}` : '') + block + nl;
}

export function updatePatchCompaction(patchText, compactionRoute) {
  const parsed = parseRoute(compactionRoute);
  const provYaml = parsed.mode === 'model' ? parsed.provider : "''";
  const modYaml = parsed.mode === 'model' ? parsed.model : "''";

  let next = patchText.replace(/^(\s*summarizationProvider:\s*).*$/m, `$1${provYaml}`);
  next = next.replace(/^(\s*summarizationModel:\s*).*$/m, `$1${modYaml}`);
  return next;
}

async function readTextIfExists(filePath) {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

async function writeIfChanged(filePath, before, after) {
  if (before === after) return false;
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, after, 'utf8');
  try {
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.rm(tmpPath, { force: true }).catch(() => {});
    throw err;
  }
  return true;
}

async function syncFiles(config) {
  const snapshot = Object.fromEntries(
    Object.keys(DEFAULTS).map((k) => [k, readVal(config?.[k], DEFAULTS[k])])
  );

  const prevAgents = (await readTextIfExists(AGENTS_MD_PATH)) ?? '';
  const nextAgents = renderAgentsBlock(prevAgents, snapshot);
  await writeIfChanged(AGENTS_MD_PATH, prevAgents, nextAgents);

  for (const patchPath of PATCH_PATHS) {
    const prevPatch = await readTextIfExists(patchPath);
    if (prevPatch === null) continue;
    const nextPatch = updatePatchCompaction(prevPatch, snapshot.compactionRoute);
    await writeIfChanged(patchPath, prevPatch, nextPatch);
  }
}

export function apply(ctx, config) {
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber));
  });

  let timer = null;
  let disposed = false;
  let queue = Promise.resolve();

  const schedule = () => {
    if (disposed) return;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      queue = queue
        .then(async () => {
          if (!disposed) await syncFiles(config);
        })
        .catch((err) => {
          ctx.logger?.warn?.('dsh-antigravity-router sync failed: %s', err?.message || String(err));
        });
    }, 450);
  };

  schedule();
  ctx.on('loader/volatile-update', schedule);
  ctx.effect(() => () => {
    disposed = true;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  });
}
