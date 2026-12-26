<script lang="ts">
	import { ELEMENTOS } from '../nucleo/datos';
	import { corto } from '../nucleo/numeros';
	import { ayudaDe, nombreOficio, numeroDon, OFICIOS } from '../nucleo/simulacion';
	import Bolsa from './Bolsa.svelte';
	import Pieza from './Pieza.svelte';
	import Cosa from './Cosa.svelte';
	import type { Juego, Vista } from './juego.svelte';
	let { juego, v }: { juego: Juego; v: Vista } = $props();
	const filas = $derived(OFICIOS.map((o) => ({ o, n: v.heroe.practica[o], x: ayudaDe(v.heroe.marcas, o, v.heroe.practica[o]) })).filter((f) => f.n || f.x > 1).sort((a, b) => b.n - a.n));
	const don = $derived(numeroDon(v.heroe.marcas));
</script>

<div class="fondo" role="dialog" aria-modal="true" aria-labelledby="h-titulo">
	<div class="hoja">
		<h2 id="h-titulo">Tus cosas</h2>
		<div class="equipo">
			<Cosa cosa={v.heroe.arma} />
			{#each ['armadura', 'anillo', 'collar'] as const as k (k)}<div class="prenda"><Pieza nombre={k} alto={44} /><Cosa cosa={v.heroe.equipo[k]} vacio="Sin {k}" /></div>{/each}
		</div>
		<Bolsa oro={v.heroe.oro} materiales={v.heroe.materiales} />
		<dl>
			<div><dt>Vida</dt><dd class="num">{corto(v.vidaMax)}</dd></div>
			{#each filas as f (f.o)}<div><dt style:color={f.o in ELEMENTOS ? ELEMENTOS[f.o as 'fuego'].color : null}>{nombreOficio(f.o)}</dt><dd class="num">{corto(f.n)}{#if f.x > 1}<em>×{f.x}</em>{/if}</dd></div>{/each}
			<div class="don"><dt>???</dt><dd class="num">{corto(don)}</dd></div>
		</dl>
		<p class="nota">{don ? 'Lo que ya hiciste en otras vidas vuelve más rápido: por eso el ×.' : 'Cada cosa que haces suma un punto. Nadie sabe bien para qué sirve «???».'}</p>
		<div class="fila"><button class="principal" onclick={() => juego.seguir()}>{v.lugar === 'pueblo' ? 'Volver al pueblo' : 'Volver a la pelea'}</button></div>
	</div>
</div>

<style>
	.hoja { width: min(680px, 100%); }
	.equipo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
	.equipo > :global(*) { padding: 10px 12px; background: #12262b; align-content: start; }
	.prenda { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 10px; align-items: center; justify-items: center; }
	.prenda > :global(.cosa) { justify-self: stretch; }
	dl { margin: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 28px; }
	dl div { display: flex; justify-content: space-between; border-bottom: 2px solid #12262b; }
	dt { font-family: var(--pixel); font-size: 18px; }
	dd { margin: 0; }
	em { font-style: normal; color: var(--oro); margin-left: 6px; }
	.don { color: var(--oro); }
	@media (max-width: 720px) { .equipo { grid-template-columns: minmax(0, 1fr); } dl { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; } }
</style>
