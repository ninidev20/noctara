// Noctara vive en ninidev20.dev/noctara (mismo esquema que Aevora y Myria). Un solo Worker sirve el
// juego, presenta a los amigos que juegan juntos y revisa las claves de compra.
// Workers Builds: build `bun run build:cf`, deploy `bunx cf deploy`.
import { bindings, defineConfig, exports } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'noctara',
		compatibilityDate: '2026-12-01',
		entrypoint: 'servidor/index.ts',
		triggers: [
			{ type: 'fetch', pattern: 'ninidev20.dev/noctara', zone: 'ninidev20.dev' },
			{ type: 'fetch', pattern: 'ninidev20.dev/noctara/*', zone: 'ninidev20.dev' }
		],
		env: {
			SALAS: bindings.durableObject({ worker: 'noctara', exportName: 'Sala' }),
			// Totales anónimos por día. Sin id, el primer despliegue crea la base.
			CUENTA: bindings.d1({ name: 'noctara-cuenta' }),
			// Tienda: con POLAR_ORG y POLAR_PAGO vacíos el juego va completo y gratis. Ninguno es secreto.
			POLAR_ORG: bindings.text(''),
			POLAR_PAGO: bindings.text(''),
			PRECIO: bindings.text('')
		},
		exports: {
			Sala: exports.durableObject({ storage: 'sqlite' })
		}
	}
});
