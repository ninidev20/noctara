<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { miSala, oirAmigos } from '../juego/amigos';
	import Ajustes from './Ajustes.svelte';
	import Elegir from './Elegir.svelte';
	import Grimorio from './Grimorio.svelte';
	import Hoja from './Hoja.svelte';
	import Hud from './Hud.svelte';
	import { Juego } from './juego.svelte';
	import Landing from './Landing.svelte';
	import Panel from './Panel.svelte';
	import Sala from './Sala.svelte';
	import Taller from './Taller.svelte';

	const juego = new Juego();
	// Sin untrack, cualquier cambio de estado volvería a arrancar el motor.
	const lienzo = (el: HTMLCanvasElement) => untrack(() => juego.arrancar(el));
	const enPartida = $derived(!['landing', 'elegir', 'sala', 'ajustes'].includes(juego.modo));
	$effect(() => { document.body.classList.toggle('fijo', juego.modo !== 'landing'); });
	onMount(() => void oirAmigos());
	// Tu amigo de NiniDev20 puede entrar mientras la sala espera: son dos y nadie más.
	$effect(() => { const c = juego.modo === 'sala' && !juego.fallaSala ? juego.enlace.split('#sala-')[1] : ''; miSala(c ? { codigo: c, gente: 1, caben: 2 } : null); });
</script>

<canvas {@attach lienzo} aria-hidden="true"></canvas>
{#if juego.modo === 'landing'}<Landing {juego} />
{:else if juego.modo === 'elegir'}<Elegir {juego} />
{:else if juego.modo === 'sala'}<Sala {juego} />
{:else if juego.modo === 'ajustes'}<Ajustes {juego} />{/if}
{#if enPartida && juego.vista}
	<Hud {juego} v={juego.vista} />
	{#if juego.modo === 'grimorio'}<Grimorio {juego} v={juego.vista} />
	{:else if juego.modo === 'hoja'}<Hoja {juego} v={juego.vista} />
	{:else if juego.modo === 'taller' && juego.sitio}<Taller {juego} v={juego.vista} sitio={juego.sitio} />
	{:else if juego.modo !== 'jugando'}<Panel {juego} />{/if}
{/if}

<style>
	canvas { position: fixed; inset: 0 auto auto 0; image-rendering: pixelated; }
</style>
