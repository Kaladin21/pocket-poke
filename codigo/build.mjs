// Compila todo a un solo HTML: npm install && npm run build
import { build } from 'esbuild';
import fs from 'node:fs';
const r = await build({ entryPoints: ['src/ui.ts'], bundle: true, format: 'iife', target: 'es2022', charset: 'utf8', minify: true, write: false, logLevel: 'error',
  loader: { '.wasm': 'binary', '.txt': 'text' }, alias: { three: './vendor/build/three.module.js', 'three/addons': './vendor/examples/jsm' }, define: { 'import.meta.url': '"https://x.invalid/a/b/c.js"' } });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = fs.readFileSync('src/style.css', 'utf8');
fs.writeFileSync('../Pocket Poke 3D.html', `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#8d1f18"><title>Mascota de bolsillo</title><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800&family=Pixelify+Sans:wght@600&display=swap"><style>${css}</style></head><body><main id="ds"><section id="top" aria-label="Pantalla superior"></section><div class="hinge" aria-hidden="true"><i></i><b></b><i></i></div><section id="bot" aria-label="Pantalla de controles"></section></main><div id="toast" role="status"></div><script>${js}</script></body></html>`);
console.log('Listo: Pocket Poke 3D.html');
