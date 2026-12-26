<script lang="ts">
	import { ARMAS, ELEMENTOS, EXTRAS, FORMAS, RAREZAS } from '../nucleo/datos';
	import { corto } from '../nucleo/numeros';
	import { danoDe, nombreOficio, type Arma } from '../nucleo/simulacion';
	import Guia from './Guia.svelte';
	import Icono from './Icono.svelte';
	import type { Juego, Vista } from './juego.svelte';
	let { juego, v }: { juego: Juego; v: Vista } = $props();
	const TECLAS = $derived((['h0', 'h1', 'h2', 'h3'] as const).map((a) => juego.tecla(a)));
	const ritmo = (a: Arma) => danoDe(a) / ARMAS[a.tipo].cadencia;
	const mejora = $derived(v.cerca ? Math.round((ritmo(v.cerca) / ritmo(v.arma) - 1) * 100) : 0);
	const sinPiezas = $derived(v.hechizos.filter(Boolean).length < 2 && v.piezas.length > 3);
</script>

<div class="hud">
	<div class="zona" {@attach juego.controles.zona}></div>
	<header>
		<div class="izq">
			<div class="barra vida" role="img" aria-label="Vida"><i style:transform="scaleX({v.vida / v.vidaMax})"></i><span>{corto(v.vida)} / {corto(v.vidaMax)}</span></div>
			<div class="barra xp" role="img" aria-label="Nivel {v.nivel}, {Math.floor(v.xp * 100)} % para el siguiente"><i style:transform="scaleX({v.xp})"></i>{#key v.nivel}<span>Nivel {v.nivel}</span>{/key}</div>
			{#if v.amigo}<div class="barra amigo" role="img" aria-label="Vida de {v.amigo.nombre}"><i style:transform="scaleX({v.amigo.vida})"></i><span>{v.amigo.caido ? `${v.amigo.nombre} cayó` : v.amigo.nombre}</span></div>{/if}
		</div>
		<p class="ola">Ola <span class="num">{v.ola}</span></p>
		<div class="fila menu">
			<button class={['libro', { nuevo: sinPiezas }]} aria-label="Grimorio" onclick={() => juego.abrirGrimorio()}><svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 2h4v1h2V2h4v8H7v1H5v-1H1zM2 3v6h3V4H4V3zM7 4v5h3V3H8v1z" /></svg></button>
			<button onclick={() => juego.pausar()}>Pausa</button>
		</div>
	</header>
	<ul class="oficios">
		{#each v.oficios as o (o.oficio)}
			<li class={{ magia: o.oficio in ELEMENTOS }}><span>{nombreOficio(o.oficio)}</span>{#key o.nivel}<b class="num">{o.nivel}</b>{/key}<i style:--x={o.avance.toFixed(2)}></i></li>
		{/each}
	</ul>
	{#if v.jefe}<div class="jefe"><p>{v.jefe.nombre}</p><div class="barra"><i style:transform="scaleX({Math.max(0, v.jefe.vida)})"></i></div></div>{/if}

	{#if juego.anuncio}{#key juego.anuncio.n}<p class="anuncio" aria-live="polite">{#each juego.anuncio.texto.split(/(\d+)/) as t}{#if /\d/.test(t)}<span class="num">{t}</span>{:else}{t}{/if}{/each}{#if juego.anuncio.sub}<small>{juego.anuncio.sub}</small>{/if}</p>{/key}{/if}
	<div class="avisos" aria-live="polite">{#each juego.avisos as a (a.id)}<p style:color={a.color}>{a.texto}</p>{/each}</div>

	{#if v.cerca && !v.caido}
		<button class="cerca" style:--r={RAREZAS[v.cerca.rareza].color} onpointerdown={(e) => { e.preventDefault(); juego.controles.pedirArma(); }} onclick={(e) => e.detail || juego.controles.pedirArma()}>
			<b>{v.cerca.nombre}</b>
			<span>{RAREZAS[v.cerca.rareza].nombre} · {corto(danoDe(v.cerca))} por golpe <strong class={{ peor: mejora < 0 }}>{mejora >= 0 ? '+' : ''}{mejora > 999 ? '999' : mejora} %</strong></span>
			{#if v.cerca.extras.length && mejora > -25}<span>{v.cerca.extras.map((e) => `+${e.valor}${EXTRAS[e.clase].texto}`).join(', ')}</span>{/if}
			<em><span class="solo-raton">{juego.tecla('tomar')} o clic aquí para cambiar</span><span class="solo-tacto">Toca el cuadro para cambiar</span></em>
		</button>
	{/if}

	{#if juego.guia && juego.modo === 'jugando'}<Guia {juego} {v} paso={juego.guia} />{/if}
	<footer>
		<p class="arma" style:color={RAREZAS[v.arma.rareza].color}>{v.arma.nombre}</p>
		<div class="hechizos">
			{#each v.hechizos as h, i}
				<button class={['hueco', { vacio: !h }]} aria-label={h ? `${ELEMENTOS[h.e].nombre} en ${FORMAS[h.f].nombre.toLowerCase()}` : 'Hueco vacío: abrir grimorio'}
					onpointerdown={(e) => { e.preventDefault(); if (h) juego.controles.pedirHechizo(i); else juego.abrirGrimorio(); }}>
					{#if h}<Icono {h} /><i style:height="{v.recargas[i] * 100}%"></i>{:else}+{/if}
					<kbd>{TECLAS[i]}</kbd>
				</button>
			{/each}
		</div>
	</footer>
	<div class={['base', { viva: juego.palanca.viva }]} style:translate="{juego.palanca.x}px {juego.palanca.y}px"><i style:translate="{juego.palanca.mx * 44}px {juego.palanca.my * 44}px"></i></div>
	<button class="tactil esquivar" style:--g="{(1 - v.esquive) * 100}%" onpointerdown={(e) => { e.preventDefault(); juego.controles.pedirEsquive(); }}>Esquivar</button>
	<button class="tactil atacar" {@attach juego.controles.botonPegar}>Pegar</button>
	<button class="tactil cargar" style:--g="{v.carga * 100}%" {@attach juego.controles.botonCargar}>Cargar</button>
</div>

<style>
	.hud { position: fixed; inset: 0; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; font-family: var(--pixel); }
	.zona { position: absolute; inset: 0; touch-action: none; cursor: crosshair; }
	header { position: absolute; inset: 0 0 auto; padding: 12px; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 12px; align-items: start; pointer-events: none; }
	.izq { display: grid; gap: 5px; max-width: 320px; }
	.menu { justify-content: flex-end; gap: 8px; flex-wrap: nowrap; }
	.menu button { pointer-events: auto; font-size: 16px; padding: 4px 10px; }
	.libro { width: 48px; }
	.libro svg { width: 24px; display: block; }
	.libro.nuevo { background: #7a4a9a; box-shadow: inset 0 -4px 0 #54306d; }
	.barra { position: relative; height: 28px; background: #2a1a2c; border: 3px solid var(--borde); overflow: hidden; }
	.barra i { position: absolute; inset: 0; background: var(--brasa); box-shadow: inset 0 -6px 0 #a93535; transform-origin: 0 0; }
	.barra span { position: absolute; inset: 0; text-align: center; font: 600 15px/21px Figtree, system-ui, sans-serif; text-shadow: 0 1px 0 var(--borde), 0 0 3px var(--borde); }
	.xp { height: 21px; }
	.xp i { background: #c98a1f; box-shadow: inset 0 -4px 0 #96631a; }
	.xp span { font-size: 13px; line-height: 15px; }
	.xp span, .oficios b { animation: sube .5s; }
	@keyframes sube { 0% { scale: 1.7; color: var(--oro); } }
	.oficios b { transform-origin: 100% 50%; }
	.amigo { height: 22px; }
	.amigo i { background: #4f9a62; box-shadow: inset 0 -5px 0 #35704a; }
	.amigo span { font-size: 13px; line-height: 16px; }
	.ola { font-size: 26px; font-weight: 700; line-height: 1.2; text-shadow: 0 2px 0 var(--borde); white-space: nowrap; }
	.oficios { position: absolute; left: 12px; top: 98px; margin: 0; padding: 0; list-style: none; display: grid; gap: 5px; width: 122px; pointer-events: none; font-size: 15px; line-height: 1.15; text-shadow: 0 1px 0 var(--borde), 0 0 4px var(--borde); }
	.oficios li { display: flex; flex-wrap: wrap; justify-content: space-between; }
	.oficios i { flex: 0 0 100%; height: 4px; background: linear-gradient(var(--oro) 0 0) 0 / calc(var(--x) * 100%) no-repeat var(--borde); }
	.jefe { position: absolute; inset: 54px 0 auto; margin-inline: auto; width: min(440px, 52vw); text-align: center; pointer-events: none; }
	.jefe p { font-size: 20px; text-shadow: 0 2px 0 var(--borde); }
	.jefe .barra { height: 18px; }
	.jefe i { background: #b07be0; box-shadow: inset 0 -4px 0 #7a4a9a; }
	.anuncio { position: absolute; inset: 19% 16px auto; text-align: center; font-size: clamp(34px, 7vw, 64px); font-weight: 700; line-height: 1; pointer-events: none; text-shadow: 0 4px 0 var(--borde); animation: asoma 2s both; }
	.anuncio small { display: block; margin-top: 10px; font-size: clamp(18px, 3vw, 24px); font-weight: 500; color: var(--oro); text-shadow: 0 2px 0 var(--borde); }
	@keyframes asoma { 0%, 100% { opacity: 0; } 12%, 75% { opacity: 1; } }
	.avisos { position: absolute; inset: 34% 16px auto; display: grid; justify-items: center; gap: 6px; pointer-events: none; }
	.avisos p { padding: 4px 12px; font-size: 18px; text-align: center; background: #10191fd9; }
	.cerca { touch-action: none; position: absolute; left: 50%; bottom: 128px; translate: -50% 0; display: grid; gap: 2px; width: max-content; max-width: min(340px, 92vw); padding: 8px 14px 10px; background: #10191ff2; border-color: var(--r); box-shadow: none; text-align: center; }
	.cerca b { font-size: 20px; line-height: 1.1; color: var(--r); }
	.cerca span { font: 15px/1.35 Figtree, system-ui, sans-serif; }
	.cerca strong { color: #8fd68a; } .cerca .peor { color: #ff8a78; }
	.cerca em, .cerca em span { font: 500 16px var(--pixel); color: var(--oro); }
	footer { position: absolute; left: 50%; bottom: 16px; translate: -50% 0; display: grid; justify-items: center; gap: 6px; pointer-events: none; }
	.arma { font-size: 17px; text-shadow: 0 1px 0 var(--borde), 0 0 4px var(--borde); white-space: nowrap; }
	.hechizos { display: flex; gap: 8px; }
	.hueco { pointer-events: auto; position: relative; width: 60px; height: 60px; padding: 9px; font-size: 24px; background: #1b2f35; box-shadow: none; touch-action: none; }
	.hueco i { position: absolute; inset: auto 0 0; background: #0c1418c9; }
	.hueco.vacio { background: #1b2f3599; color: #b9ccc6; }
	kbd { position: absolute; right: 2px; bottom: 0; font: 600 14px Figtree, system-ui, sans-serif; color: var(--hueso); text-shadow: 0 0 3px #000, 0 1px 0 #000; }
	.base { position: absolute; left: -52px; top: -52px; width: 104px; height: 104px; border: 4px solid #f4efdc88; border-radius: 50%; opacity: 0; pointer-events: none; }
	.base.viva { opacity: 1; }
	.base i { position: absolute; inset: 26px; border-radius: 50%; background: #f4efdccc; }
	.tactil { position: absolute; border-radius: 50%; padding: 0; touch-action: none; box-shadow: none; }
	.atacar { right: 16px; bottom: 26px; width: 104px; height: 104px; font-size: 22px; background: #c43f27dd; }
	.esquivar { right: 30px; bottom: 140px; width: 76px; height: 76px; font-size: 14px; background: linear-gradient(0deg, #3a6a6fdd var(--g), #1b2f35dd var(--g)); }
	.cargar { right: 122px; bottom: 156px; width: 72px; height: 72px; font-size: 14px; background: linear-gradient(0deg, #c08a1edd var(--g), #1b2f35dd var(--g)); }
	@media (hover: hover) and (pointer: fine) { .tactil { display: none; } }
	@media (hover: none) and (pointer: coarse) {
		kbd { display: none; }
		footer { left: auto; right: 130px; bottom: 26px; translate: none; justify-items: end; }
		.hechizos { display: grid; grid-template-columns: 56px 56px; gap: 6px; }
		.hueco { width: 56px; height: 56px; }
		.arma { position: fixed; left: 12px; bottom: 6px; font-size: 14px; opacity: .85; }
		.cerca { bottom: 240px; }
	}
	@media (max-width: 720px) {
		header { grid-template-columns: minmax(0, 1fr) auto; }
		.menu { grid-column: 2; grid-row: 1; }
		.oficios .magia { display: none; }
		.anuncio { top: 34%; }
		.ola { position: absolute; right: 12px; top: 66px; font-size: 22px; }
		.jefe { inset: 100px 12px auto auto; margin: 0; width: 190px; }
		.jefe p { font-size: 16px; }
		.avisos p { font-size: 16px; }
	}
	@media (prefers-reduced-motion: reduce) { .anuncio, .xp span, .oficios b { animation: none; } }
</style>
