// Developer tools for the character. `npm run preview` opens a live preview on http://localhost:5199,
// `npm run check` runs every check (or one: `npm run check -- types`, `logic` or `look`), `npm run snapshots` accepts the current look as the new reference.
//
// The libraries are installed in ~/.cache/animated-character-dev rather than next to this file: the project may
// live in a synced folder (OneDrive), and syncing tens of thousands of small files there is slow and fragile.
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dev = import.meta.dirname;
const slash = p => p.replaceAll('\\', '/');
// CHARACTER_DIR points the tools at another copy of the component, e.g. an older version to compare with
const character = slash(path.resolve(process.env.CHARACTER_DIR ?? path.join(dev, '../react-native/character')));
const cache = path.join(homedir(), '.cache', 'animated-character-dev');

// ---------- libraries ----------
mkdirSync(cache, { recursive: true });
const lock = readFileSync(path.join(dev, 'package-lock.json'), 'utf8');
const installed = path.join(cache, 'installed.json');
if (!existsSync(installed) || readFileSync(installed, 'utf8') !== lock) {
  console.log('Installing the tools (only needed once, takes a few minutes)...');
  for (const f of ['package.json', 'package-lock.json']) copyFileSync(path.join(dev, f), path.join(cache, f));
  execFileSync('npm ci --ignore-scripts --no-audit --no-fund', { cwd: cache, stdio: 'inherit', shell: true });
  writeFileSync(installed, lock);
}
const require = createRequire(path.join(cache, 'index.js'));
const load = async name => import(pathToFileURL(require.resolve(name)).href);

// ---------- preview server ----------
async function serve(options) {
  // the page is served from the folder with the libraries; the code itself stays where it is
  writeFileSync(path.join(cache, 'index.html'), readFileSync(path.join(dev, 'index.html'), 'utf8').replace('/src/', `/@fs/${slash(dev)}/src/`));
  const { createServer } = await import(pathToFileURL(path.join(cache, 'node_modules/vite/dist/node/index.js')).href);
  const react = (await import(pathToFileURL(path.join(cache, 'node_modules/@vitejs/plugin-react/dist/index.mjs')).href)).default;
  const extensions = ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.jsx', '.json'];
  return createServer({
    root: cache, configFile: false, cacheDir: path.join(cache, 'node_modules', `.vite-${options.name}`), logLevel: 'warn',
    define: { global: 'window', __DEV__: 'true', 'process.env': '{}' },
    plugins: [
      {
        // libraries are looked up in the cache folder, wherever the importing file is
        name: 'libraries-from-cache', enforce: 'pre',
        async resolveId(id, importer, o) {
          if (id === '@react-native/assets-registry/registry') return path.join(dev, 'src/assets-stub.js');
          if (/^[./\0]|^[a-z]:|^virtual:/i.test(id) || !importer || slash(importer).includes('/node_modules/')) return null;
          return this.resolve(id, path.join(cache, 'index.js'), { ...o, skipSelf: true });
        },
      },
      react({ babel: { plugins: [require.resolve('@babel/plugin-transform-export-namespace-from'), require.resolve('react-native-reanimated/plugin')] } }),
    ],
    resolve: {
      extensions, dedupe: Object.keys(JSON.parse(readFileSync(path.join(dev, 'package.json'), 'utf8')).devDependencies),
      alias: [
        { find: /^react-native$/, replacement: slash(path.join(cache, 'node_modules/react-native-web')) },
        { find: '@character', replacement: character },
        { find: /^@react-native\/assets-registry\/registry$/, replacement: slash(path.join(dev, 'src/assets-stub.js')) },
      ],
    },
    optimizeDeps: {
      noDiscovery: options.name === 'logic', // no page, so no libraries to prepare
      entries: ['index.html'],
      esbuildOptions: { resolveExtensions: extensions, loader: { '.js': 'jsx' } },
    },
    server: { hmr: options.port ? undefined : false, port: options.port ?? 0, strictPort: !!options.port, fs: { strict: false } },
  });
}

// ---------- checks ----------
async function types() {
  // the config lives in the cache folder so TypeScript finds the libraries
  const modules = slash(path.join(cache, 'node_modules'));
  writeFileSync(path.join(cache, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      strict: true, jsx: 'react', module: 'esnext', moduleResolution: 'bundler', target: 'es2022', lib: ['es2022', 'dom'],
      noEmit: true, skipLibCheck: true, types: ['node'], typeRoots: [`${modules}/@types`], incremental: true, tsBuildInfoFile: 'types.tsbuildinfo',
      noUnusedLocals: true, paths: { '@character/*': [`${character}/*`], '*': [`${modules}/@types/*`, `${modules}/*`] },
    },
    include: [`${character}/*.ts`, `${character}/*.tsx`, `${slash(dev)}/src/*.ts`, `${slash(dev)}/src/*.tsx`],
  }));
  const out = await new Promise(resolve => {
    let text = '';
    const p = spawn(process.execPath, [require.resolve('typescript/lib/tsc.js'), '-p', cache]);
    p.stdout.on('data', d => { text += d; });
    p.stderr.on('data', d => { text += d; });
    p.on('close', () => resolve(text.trim()));
  });
  return out ? out.split('\n') : [];
}

async function check(update, only) {
  const logic = async () => {
    globalThis.window = globalThis; // the preview's code refers to it
    const server = await serve({ name: 'logic' });
    try { return (await server.ssrLoadModule(`${slash(dev)}/src/logic.test.ts`)).run(); } finally { await server.close(); }
  };
  const look = async () => {
    const server = await serve({ name: 'look' });
    await server.listen();
    try {
      const { chromium } = (await load('playwright-core')).default;
      return await (await import('./browser.mjs')).run({ url: `http://localhost:${server.httpServer.address().port}`, update, chromium });
    } finally { await server.close(); }
  };
  const all = { types, logic, look };
  const suites = update ? { look } : only ? { [only]: all[only] } : all;
  const results = await Promise.all(Object.entries(suites).map(async ([name, run]) => {
    const start = Date.now();
    let problems;
    try { problems = await run(); } catch (e) { problems = [e.stack ?? String(e)]; }
    return { name, problems, seconds: ((Date.now() - start) / 1000).toFixed(1) };
  }));
  for (const { name, problems, seconds } of results) {
    console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${name} (${seconds} s)`);
    for (const p of problems) console.log(`      ${p}`);
  }
  process.exit(results.some(r => r.problems.length) ? 1 : 0);
}

const command = process.argv[2];
if (command === 'preview') {
  const server = await serve({ name: 'preview', port: 5199 });
  await server.listen();
  server.printUrls();
  console.log('Preview: http://localhost:5199');
} else if (command === 'check' || command === 'snapshots') {
  await check(command === 'snapshots', process.argv[3]);
} else {
  console.log('Use: node run.mjs preview | check [types | logic | look] | snapshots');
  process.exit(1);
}
