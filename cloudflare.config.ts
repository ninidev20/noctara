// Noctara vive en ninidev20.dev/noctara (mismo esquema que Aevora y Myria). Un solo Worker sirve el
// juego y presenta a los amigos que juegan juntos. La compra y la cuenta están en ninidev20.dev/cuenta.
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
			CUENTA: bindings.d1({ name: 'noctara-cuenta' })
		},
		exports: {
			Sala: exports.durableObject({ storage: 'sqlite' })
		}
	}
});
