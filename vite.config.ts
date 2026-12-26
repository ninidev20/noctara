import { cloudflare } from '@cloudflare/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile } from 'svelte/compiler';
import { defineConfig, type Plugin } from 'vite';

const BASE = 'noctara';

/** El Worker recibe /noctara/... y busca el archivo en esa misma ruta: se mueven a su subcarpeta. */
function bajoLaRuta(): Plugin {
	let salida = '';
	return {
		name: 'noctara:bajo-la-ruta',
		apply: 'build',
		applyToEnvironment: (e) => e.name === 'client',
		configResolved(c) { salida = c.environments.client?.build.outDir ?? c.build.outDir; },
		closeBundle: {
			order: 'post',
			handler() {
				const destino = join(salida, BASE);
				const piezas = readdirSync(salida).filter((f) => f !== BASE && !f.startsWith('.') && !f.startsWith('wrangler'));
				mkdirSync(destino, { recursive: true });
				for (const f of piezas) renameSync(join(salida, f), join(destino, f));
			}
		}
	};
}

const PAGINAS = ['precio', 'reembolsos', 'terminos', 'privacidad'];

/** Las páginas de venta y legales salen como HTML ya escrito, desde un componente de Svelte. */
function paginas(): Plugin {
	const armar = async () => {
		const { js } = compile(readFileSync('src/interfaz/Pagina.svelte', 'utf8'), { generate: 'server', css: 'injected', filename: 'Pagina.svelte' });
		mkdirSync('node_modules/.noctara', { recursive: true });
		const archivo = join(process.cwd(), 'node_modules/.noctara/pagina.mjs');
		writeFileSync(archivo, js.code);
		const { default: Pagina } = await import(`${pathToFileURL(archivo).href}?${Date.now()}`);
		const { render } = await import('svelte/server');
		const estilo = readFileSync('src/estilo.css', 'utf8');
		const cabeza = readFileSync('index.html', 'utf8').match(/<link rel=[^\n]+/g)!.join('\n');
		return Object.fromEntries(PAGINAS.map((pagina) => {
			const { head, body } = render(Pagina, { props: { pagina } });
			return [`${pagina}.html`, `<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="theme-color" content="#12262b">\n${cabeza}\n<style>${estilo}</style>\n${head}\n</head>\n<body>${body}</body>\n</html>\n`];
		}));
	};
	return {
		name: 'noctara:paginas',
		applyToEnvironment: (e) => e.name === 'client',
		async generateBundle() {
			for (const [fileName, source] of Object.entries(await armar())) this.emitFile({ type: 'asset', fileName, source });
		},
		configureServer(s) {
			s.middlewares.use(async (q, r, sigue) => {
				const cual = q.url?.split('?')[0].split('/').pop() ?? '';
				if (!PAGINAS.includes(cual.replace('.html', ''))) return sigue();
				r.setHeader('content-type', 'text/html; charset=utf-8');
				r.end((await armar())[`${cual.replace('.html', '')}.html`]);
			});
		}
	};
}

// `bun run build` deja archivos sueltos con rutas relativas, para abrirlos en cualquier lado.
// `bun run build:cf` (modo cloudflare) arma lo que se despliega en ninidev20.dev/noctara.
export default defineConfig(({ mode }) => {
	const nube = mode === 'cloudflare';
	return {
		base: nube ? `/${BASE}/` : './',
		plugins: nube ? [svelte(), paginas(), cloudflare(), bajoLaRuta()] : [svelte(), paginas()],
		build: { target: 'es2022', modulePreload: false }
	};
});
