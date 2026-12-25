import { defineConfig } from 'vite';

// Rutas relativas: la misma salida sirve en una subruta (como ninidev20.dev/noctara) o suelta.
export default defineConfig({
	base: './',
	build: { target: 'es2022', modulePreload: false }
});
