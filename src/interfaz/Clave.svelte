<script lang="ts">
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	let clave = $state('');
	let estado = $state('');
	async function validar(e: SubmitEvent) {
		e.preventDefault();
		estado = 'Revisando…';
		const r = await juego.usarClave(clave);
		if (r === 'si') juego.elegir();
		estado = r === 'si' ? '' : r === 'no' ? 'Esa clave no es válida. Cópiala tal como llegó en tu correo.' : 'No se pudo revisar la clave. Intenta en un momento.';
	}
</script>

<form onsubmit={validar}>
	<label for="clave">¿Ya lo compraste? Pega tu clave</label>
	<input id="clave" bind:value={clave} autocomplete="off" required />
	<button>Desbloquear</button>
	<p role="status">{estado}</p>
</form>

<style>
	form { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
	label, p { grid-column: 1 / -1; }
	p:empty { display: none; }
	input { min-height: 44px; padding: 8px 12px; font: 16px ui-monospace, monospace; color: var(--hueso); background: var(--borde); border: 3px solid #3b6d5c; }
</style>
