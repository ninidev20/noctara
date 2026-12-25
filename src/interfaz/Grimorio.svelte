<script lang="ts">
	import { EFECTOS, ELEMENTOS, FORMAS, nombreArcano, type Efecto, type Elemento, type Forma, type Hechizo, type Pieza } from '../nucleo/datos';
	import { untrack } from 'svelte';
	import Icono from './Icono.svelte';
	import type { Juego, Vista } from './juego.svelte';
	let { juego, v }: { juego: Juego; v: Vista } = $props();
	const TECLAS = $derived((['h0', 'h1', 'h2', 'h3'] as const).map((a) => juego.tecla(a)));
	// Solo importa cómo estaba al abrir.
	const alAbrir = untrack(() => v);
	const libre = alAbrir.hechizos.indexOf(null);
	let hueco = $state(libre > 0 && alAbrir.piezas.length > 3 ? libre : 0);
	const primera = <T extends string>(o: Record<T, unknown>) => (Object.keys(o) as T[]).find((k) => alAbrir.piezas.includes(k as unknown as Pieza))!;
	const base: Hechizo = { e: primera(ELEMENTOS), f: primera(FORMAS), x: primera(EFECTOS) };
	// Un hueco vacío muestra un borrador; nada cambia hasta tocar una pieza.
	const h = $derived(v.hechizos[hueco] ?? base);
	const tengo = (k: string) => v.piezas.includes(k as Pieza);
	const filas = $derived([
		{ titulo: 'Elemento', piezas: Object.entries(ELEMENTOS), activa: h.e as string, pon: (k: string) => ({ ...h, e: k as Elemento }) },
		{ titulo: 'Forma', piezas: Object.entries(FORMAS), activa: h.f as string, pon: (k: string) => ({ ...h, f: k as Forma }) },
		{ titulo: 'Efecto', piezas: Object.entries(EFECTOS), activa: h.x as string, pon: (k: string) => ({ ...h, x: k as Efecto }) }
	]);
</script>

<div class="fondo" role="dialog" aria-modal="true" aria-labelledby="g-titulo">
	<div class="hoja">
		<h2 id="g-titulo">Grimorio</h2>
		<div class="huecos" role="tablist" aria-label="Hueco">
			{#each v.hechizos as s, i}
				<button role="tab" aria-selected={hueco === i} class={{ elegido: hueco === i }} onclick={() => (hueco = i)} aria-label="Hueco {TECLAS[i]}">{#if s}<Icono h={s} />{:else}+{/if}</button>
			{/each}
			<div class="nombre">
				<b style:color={ELEMENTOS[h.e].color}>{v.hechizos[hueco] ? nombreArcano(h) : 'Hueco vacío'}</b>
				<span>{v.hechizos[hueco] ? `${ELEMENTOS[h.e].nota} ${FORMAS[h.f].nota} ${EFECTOS[h.x].nota}` : 'Toca una pieza para armar un hechizo aquí.'}</span>
			</div>
		</div>
		{#each filas as f (f.titulo)}
			<fieldset>
				<legend>{f.titulo}</legend>
				{#each f.piezas as [k, p] (k)}
					<button aria-pressed={!!v.hechizos[hueco] && f.activa === k} disabled={!tengo(k)} onclick={() => juego.armar(hueco, f.pon(k))}>
						{#if tengo(k)}{p.nombre}<small>{p.raiz}</small>{:else}<span aria-label="Pieza sin descubrir">?</span>{/if}
					</button>
				{/each}
			</fieldset>
		{/each}
		<p class="nota">Las piezas que faltan las sueltan los bichos y los jefes.</p>
		<div class="fila"><button class="principal" onclick={() => juego.seguir()}>Volver a la pelea</button></div>
	</div>
</div>

<style>
	.hoja { width: min(680px, 100%); gap: 14px; }
	.huecos { display: grid; grid-template-columns: repeat(4, 60px) minmax(0, 1fr); gap: 8px; align-items: center; }
	.huecos button { width: 60px; height: 60px; padding: 9px; font-size: 24px; background: #12262b; box-shadow: none; }
	.huecos .elegido { outline: 4px solid var(--oro); outline-offset: -1px; }
	.nombre { padding-inline-start: 8px; min-height: 92px; align-content: center; }
	.nombre b { display: block; font: 600 22px/1.1 var(--pixel); }
	.nombre span { font-size: 15px; line-height: 1.35; display: block; margin-top: 4px; }
	fieldset { margin: 0; padding: 0; border: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
	legend { padding: 0 0 4px; font-family: var(--pixel); font-size: 18px; }
	fieldset button { padding: 6px 4px; line-height: 1.1; }
	fieldset small { display: block; font: 14px Figtree, system-ui, sans-serif; color: #c3d5ce; }
	fieldset button[aria-pressed=true] { background: #7a4a9a; box-shadow: inset 0 -4px 0 #54306d; }
	fieldset button[aria-pressed=true] small { color: #f0e2fa; }
	fieldset button:disabled { background: #162b30; color: #8fa6a0; box-shadow: none; cursor: default; }
	@media (max-width: 720px) {
		.huecos { grid-template-columns: repeat(4, 54px); }
		.huecos button { width: 54px; height: 54px; }
		.nombre { grid-column: 1 / -1; padding: 0; min-height: 88px; }
		.nota { display: none; }
		fieldset { grid-template-columns: repeat(3, minmax(0, 1fr)); }
		fieldset button { font-size: 16px; }
	}
</style>
