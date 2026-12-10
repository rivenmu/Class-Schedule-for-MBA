import { build } from '../engine/node_modules/esbuild/lib/main.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');

const CSS = `
/* ── 3D 增强层（只挂在三张图卡上） ───────────────────── */
.g3d-wrap{position:absolute;inset:0;z-index:4;border-radius:inherit;overflow:hidden;background:#fff}
.g3d-wrap canvas{width:100%;height:100%;display:block}
.g3d-lb{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font-family:var(--mono);font-size:12px;
  letter-spacing:.02em;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .3s}
.g3d-lb.on{opacity:1}
.g3d-lb.n{background:rgba(255,255,255,.82);padding:1px 4px;border-radius:3px}
.g3d-toggle{position:absolute;right:12px;top:10px;z-index:7;font-family:var(--mono);font-size:11px;letter-spacing:.08em;
  padding:5px 9px;border:1px solid rgba(11,13,19,.16);border-radius:999px;background:rgba(255,255,255,.86);
  color:#3B54D6;cursor:pointer;transition:.2s}
.g3d-toggle:hover{border-color:#3B54D6}
.g3d-toggle[aria-pressed="true"]{background:#3B54D6;border-color:#3B54D6;color:#fff}
.g3d-tip{position:absolute;left:14px;bottom:12px;z-index:7;font-family:var(--mono);font-size:12px;line-height:1.55;
  color:#2A2F3A;background:rgba(255,255,255,.92);border:1px solid rgba(11,13,19,.12);border-radius:10px;
  padding:8px 11px;opacity:0;transform:translateY(4px);transition:.2s;pointer-events:none;max-width:70%}
.g3d-tip.on{opacity:1;transform:none}
.g3d-tip b{color:#0B0D13}
.chartcard,.mod.wave,.s08 .pane{position:relative}
`;

async function produce() {
  const r = await build({
    entryPoints: [resolve(here, 'src/main.js')],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: true,
    legalComments: 'none',
    write: false,
    logLevel: 'warning',
    nodePaths: [resolve(repo, 'engine/node_modules')],
  });
  const js = r.outputFiles[0].text;
  let html = readFileSync(resolve(repo, 'index.html'), 'utf8');
  if (!html.includes('applyTheme(i);')) throw new Error('hook point missing');

  // 3D 层样式
  html = html.replace('</style>', CSS + '\n</style>');
  // 每次翻页把舞台切到对应幕
  html = html.replace('applyTheme(i);', 'applyTheme(i); window.__gl3d && window.__gl3d.enter(i);');
  // 引擎
  const block = `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>\n</body>`;
  html = html.replace('</body>', () => block);
  writeFileSync(resolve(repo, 'hybrid.html'), html);
  console.log(`built ${resolve(repo, 'hybrid.html')}  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
}

await produce();
