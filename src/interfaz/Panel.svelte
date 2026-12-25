<script lang="ts">
	import { PERSONAJES } from '../nucleo/datos';
	import Clave from './Clave.svelte';
	import Figura from './Figura.svelte';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	const r = $derived(juego.resumen);
</script>

<div class="fondo" role="dialog" aria-modal="true" aria-labelledby="p-titulo">
	<div class="hoja">
		{#if juego.modo === 'pausa'}
			<h2 id="p-titulo">{juego.enLinea ? 'Menú' : 'En pausa'}</h2>
			<p>{juego.enLinea ? 'Ojo: con un amigo conectado la pelea no se detiene.' : 'La horda te espera sin quejarse.'}</p>
			<div class="fila">
				<button class="principal" onclick={() => juego.seguir()}>Seguir</button>
				<button onclick={() => juego.abrirGrimorio()}>Grimorio</button>
				<button aria-pressed={juego.guardado.sonido} onclick={() => juego.alternarSonido()}>Sonido: {juego.guardado.sonido ? 'sí' : 'no'}</button>
				<button onclick={() => juego.volver()}>Salir</button>
			</div>
		{:else if r}
			<h2 id="p-titulo">{juego.modo === 'demo' ? 'Hasta aquí llega la demo' : r.titulo}</h2>
			<p>{juego.modo === 'demo' ? 'Pasaste diez olas. La noche sigue en el juego completo, con todos los personajes y sin final.' : r.texto}</p>
			{#if r.record && juego.modo === 'fin'}<p class="oro">Es tu mejor ola.</p>{/if}
			{#each r.abiertos as p (p)}
				<div class="abre"><Figura personaje={p} /><p><b>{PERSONAJES[p].nombre} se une.</b> {PERSONAJES[p].mana}</p></div>
			{/each}
			{#if juego.modo === 'demo' && juego.tienda}
				<div class="fila"><a class="boton principal" href={juego.tienda.pago}>Comprar {juego.tienda.precio}</a><button onclick={() => juego.volver()}>Volver al inicio</button></div>
				<Clave {juego} />
			{:else}
				<div class="fila">
					{#if juego.esperaAnfitrion}<p class="oro" role="status">Tu amigo decide si van otra vez.</p>
					{:else}<button class="principal" onclick={() => juego.otraVez()}>Otra vez</button>{/if}
					{#if !juego.enLinea}<button onclick={() => juego.elegir()}>Cambiar personaje</button>{/if}
					<button onclick={() => juego.volver()}>Volver al inicio</button>
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.oro { font-family: var(--pixel); font-size: 20px; color: var(--oro); }
	.abre { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-items: center; padding: 10px; background: #12262b; }
</style>
