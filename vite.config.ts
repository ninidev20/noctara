import { cloudflare } from '@cloudflare/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mkdirSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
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

// `bun run build` deja archivos sueltos con rutas relativas, para abrirlos en cualquier lado.
// `bun run build:cf` (modo cloudflare) arma lo que se despliega en ninidev20.dev/noctara.
export default defineConfig(({ mode }) => {
	const nube = mode === 'cloudflare';
	return {
		base: nube ? `/${BASE}/` : './',
		plugins: nube ? [svelte(), cloudflare(), bajoLaRuta()] : [svelte()],
		build: { target: 'es2022', modulePreload: false }
	};
});
