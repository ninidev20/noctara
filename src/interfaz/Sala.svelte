<script lang="ts">
	import { hayAmigos, invitarAmigos } from '../juego/amigos';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	let copiado = $state('');
	const codigo = $derived(juego.enlace.slice(-8).toUpperCase());
	const comparte = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
	async function compartir() {
		try {
			await navigator.share({ title: 'Noctara', text: 'Entra a mi partida de Noctara', url: juego.enlace });
		} catch (e) {
			if ((e as Error).name !== 'AbortError') await copiar(juego.enlace);
		}
	}
	async function copiar(valor = codigo) {
		try {
			await navigator.clipboard.writeText(valor);
			copiado = 'Copiado. Mándaselo a tu amigo.';
		} catch {
			copiado = 'Mantén presionado el texto para copiarlo.';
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
				<p>Dile a tu amigo que elija su personaje y pulse «Entrar con código». La partida empieza al conectarse.</p>
				<input class="codigo" readonly value={codigo} aria-label="Código de sala" onfocus={(e) => e.currentTarget.select()} />
				<div class="fila"><button class="principal" onclick={() => copiar()}>Copiar código</button>{#if hayAmigos()}<button onclick={() => invitarAmigos(() => copiar())}>Invitar amigos</button>{/if}<button onclick={() => juego.volver()}>Cancelar</button></div>
				<details><summary>Compartir por enlace</summary>
				<input readonly value={juego.enlace} aria-label="Enlace de la sala" onfocus={(e) => e.currentTarget.select()} />
				<div class="fila">{#if comparte}<button class="principal" onclick={compartir}>Mandar enlace</button>{/if}<button class={{ principal: !comparte }} onclick={() => copiar(juego.enlace)}>Copiar enlace</button></div></details>
				<p class="nota" role="status">{copiado}</p>
			{/if}
			<p class="estado" role="status">{juego.estadoSala}</p>
		{/if}
	</div>
</div>

<style>
	.codigo { text-align: center; font-size: 24px; letter-spacing: .15em; color: var(--oro); }
	summary { cursor: pointer; padding: 12px; }
	input { width: 100%; min-height: 48px; padding: 8px 12px; font: 16px ui-monospace, monospace; color: var(--hueso); background: var(--borde); border: 3px solid #3b6d5c; }
	.estado { font-family: var(--pixel); font-size: 20px; color: var(--oro); }
</style>
