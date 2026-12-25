<script lang="ts">
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	let copiado = $state('');
	async function copiar() {
		try {
			await navigator.clipboard.writeText(juego.enlace);
			copiado = 'Copiado. Mándaselo a tu amigo.';
		} catch {
			copiado = 'Mantén presionado el enlace para copiarlo.';
		}
	}
</script>

<div class="fondo">
	<div class="hoja">
		<h2>Jugar con un amigo</h2>
		{#if juego.fallaSala}
			<p role="alert">{juego.fallaSala}</p>
			<div class="fila"><button class="principal" onclick={() => juego.elegir()}>Intentar de nuevo</button><button onclick={() => juego.volver()}>Volver al inicio</button></div>
		{:else}
			{#if juego.enlace}
				<p>Manda este enlace. Tu amigo entra sin cuenta y la partida empieza sola.</p>
				<input readonly value={juego.enlace} aria-label="Enlace de la sala" onfocus={(e) => e.currentTarget.select()} />
				<div class="fila"><button class="principal" onclick={copiar}>Copiar enlace</button><button onclick={() => juego.volver()}>Cancelar</button></div>
				<p class="nota" role="status">{copiado}</p>
			{/if}
			<p class="estado" role="status">{juego.estadoSala}</p>
		{/if}
	</div>
</div>

<style>
	input { width: 100%; min-height: 48px; padding: 8px 12px; font: 16px ui-monospace, monospace; color: var(--hueso); background: var(--borde); border: 3px solid #3b6d5c; }
	.estado { font-family: var(--pixel); font-size: 20px; color: var(--oro); }
</style>
