<script lang="ts">
	import { ARMAS, ELEMENTOS, ENCUENTROS, EXTRAS, FORMAS, MATERIALES, PACTOS, PRENDAS, RAREZAS, SITIOS, UNICAS } from '../nucleo/datos';
	import { corto } from '../nucleo/numeros';
	import { danoDe, nombreOficio, precioDudoso, type Arma, type Prenda } from '../nucleo/simulacion';
	import Guia from './Guia.svelte';
	import Pieza from './Pieza.svelte';
	import Icono from './Icono.svelte';
	import Trofeo from './Trofeo.svelte';
	import type { Juego, Vista } from './juego.svelte';
	let { juego, v }: { juego: Juego; v: Vista } = $props();
	const TECLAS = $derived((['h0', 'h1', 'h2', 'h3'] as const).map((a) => juego.tecla(a)));
	const ritmo = (a: Arma) => danoDe(a) / ARMAS[a.tipo].cadencia;
	const mejoraDe = (c: Arma | Prenda | null) => {
		if (!c) return 0;
		return Math.round(('clase' in c ? (1 + c.poder) / (1 + (v.heroe.equipo[c.clase]?.poder ?? 0)) - 1 : ritmo(c) / ritmo(v.arma) - 1) * 100);
	};
	const mejora = $derived(mejoraDe(v.cerca));
	const cartel = $derived.by(() => {
		if (v.puerta) { const q = PACTOS[v.puerta]; return { nombre: q.nombre, nota: `Hasta el próximo jefe ${q.promete}, pero ${q.cobra}`, color: q.color, que: 'la puerta', hacer: 'cruzar' }; }
		if (v.portal) return { nombre: 'Portal al pueblo', nota: v.lugar === 'arma' ? 'Sales con el arma más fuerte. Más abajo hay más' : 'Vuelves con todo lo que juntaste', color: '#c79af0', que: 'el portal', hacer: 'cruzar' };
		if (v.sitio) return { nombre: SITIOS[v.sitio].nombre, nota: SITIOS[v.sitio].nota, color: '#ffd34d', que: SITIOS[v.sitio].nombre.toLowerCase(), hacer: v.sitio === 'salida' ? 'salir' : 'abrir' };
		if (v.encuentro) { const q = ENCUENTROS[v.encuentro]; return { ...q, que: v.encuentro === 'mercader' ? 'el mercader' : v.encuentro === 'altar' ? 'el altar' : 'el cofre', nota: v.encuentro === 'mercader' ? `${q.nota} Pide ${precioDudoso(v)} de oro.` : q.nota, color: '#ffd34d' }; }
		return null;
	});
	/** Dice qué tocar en el mapa; la tecla sigue sirviendo. */
	const como = $derived(cartel ? { que: cartel.que, hacer: cartel.hacer } : v.cerca && 'clase' in v.cerca ? { que: 'la prenda', hacer: 'ponértela' } : { que: 'el arma', hacer: 'cambiar' });
	const tomar = (e: PointerEvent) => { e.preventDefault(); juego.controles.pedirArma(); };
	const sinPiezas = $derived(v.hechizos.filter(Boolean).length < 2 && v.piezas.length > 3);
</script>

{#snippet ayuda()}<em><span class="solo-raton">Clic en {como.que} o {juego.tecla('tomar')} para {como.hacer}</span><span class="solo-tacto">Toca {como.que} para {como.hacer}</span></em>{/snippet}

<div class="hud">
	<div class="zona" {@attach juego.controles.zona}></div>
	<header>
		<div class="izq">
			<div class="barra vida" role="img" aria-label="Vida"><i style:transform="scaleX({v.vida / v.vidaMax})"></i><span>{corto(v.vida)} / {corto(v.vidaMax)}</span></div>
<p class="cuenta"><span class="oro">Oro {#key v.oro}<b class="num">{v.oro}</b>{/key}</span>{#if v.don}<span>??? <b class="num">{corto(v.don)}</b></span>{/if}</p>
			{#if v.pacto}<p class="pacto" style:color={PACTOS[v.pacto].color}>{PACTOS[v.pacto].nombre}</p>{/if}
			{#if v.amigo}<div class="barra amigo" role="img" aria-label="Vida de {v.amigo.nombre}"><i style:transform="scaleX({v.amigo.vida})"></i><span>{v.amigo.caido ? `${v.amigo.nombre} cayó` : v.amigo.nombre}</span></div>{/if}
		</div>
		<p class="ola">{#if v.lugar === 'pueblo'}Pueblo{:else if v.lugar === 'arma'}Piso <span class="num">{Math.max(1, v.piso)}</span>{:else}Ola <span class="num">{v.ola}</span>{/if}</p>
		<div class="fila menu">
			<button class={['libro', { nuevo: sinPiezas }]} aria-label="Grimorio" onclick={() => juego.abrirGrimorio()}><svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 2h4v1h2V2h4v8H7v1H5v-1H1zM2 3v6h3V4H4V3zM7 4v5h3V3H8v1z" /></svg></button>
			<button class="libro" aria-label="Tus cosas" onclick={() => juego.abrirHoja()}><svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 1h4v2h2v1h1v7H1V4h1V3h2zM5 2v1h2V2zM2 5v5h8V5H8v2H4V5z" /></svg></button>
			<button class="libro" aria-label="Pausa" onclick={() => juego.pausar()}><svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 2h3v8H2zM7 2h3v8H7z" /></svg></button>
		</div>
	</header>
	<ul class="oficios">
		{#each v.oficios as o (o.oficio)}
			<li class={{ magia: o.oficio in ELEMENTOS }}><span>{nombreOficio(o.oficio)}</span><span>{#if o.ayuda > 1}<em class="num">×{o.ayuda}</em>{/if}{#key o.puntos}<b class="num">{corto(o.puntos)}</b>{/key}</span></li>
		{/each}
	</ul>
	{#if v.jefe}<div class="jefe"><p>{v.jefe.nombre}</p><div class="barra"><i style:transform="scaleX({Math.max(0, v.jefe.vida)})"></i></div></div>{/if}

	{#if juego.anuncio}{#key juego.anuncio.n}<p class="anuncio" aria-live="polite">{#each juego.anuncio.texto.split(/(\d+)/) as t}{#if /\d/.test(t)}<span class="num">{t}</span>{:else}{t}{/if}{/each}{#if juego.anuncio.sub}<small>{juego.anuncio.sub}</small>{/if}</p>{/key}{/if}
	<div class="avisos" aria-live="polite">{#each juego.avisos as a (a.id)}<p style:color={a.color}>{a.texto}</p>{/each}</div>

	<div class="logro" role="status">{#if juego.logro}{#key juego.logro.id}<div class={{ platino: juego.logro.id === 'platino' }}><Trofeo /><p><small>{juego.logro.id === 'platino' ? 'Todos los logros' : 'Logro'}</small><b>{juego.logro.nombre}</b><span>{juego.logro.nota}</span></p></div>{/key}{/if}</div>

	<ul class="ganado" aria-hidden="true">{#each juego.ganado as g (g.material)}<li style:color={MATERIALES[g.material].color}>+{g.n} {MATERIALES[g.material].nombre} <Pieza nombre={g.material} alto={22} /></li>{/each}</ul>
	{#if v.caido}{:else if v.cerca}
		<button class="cerca" style:--r={RAREZAS[v.cerca.rareza].color} onpointerdown={tomar} onclick={(e) => e.detail || juego.controles.pedirArma()}>
			<b>{v.cerca.nombre}{v.cerca.mejoras ? ` +${v.cerca.mejoras}` : ''}</b>
			<span>{RAREZAS[v.cerca.rareza].nombre} · {'clase' in v.cerca ? `+${Math.round(v.cerca.poder * 100)} % ${PRENDAS[v.cerca.clase].hace}` : `${corto(danoDe(v.cerca))} por golpe`} <strong class={{ peor: mejora < 0 }}>{mejora >= 0 ? '+' : ''}{mejora > 999 ? '999' : mejora} %</strong></span>
			{#if v.cerca.extras.length && mejora > -25}<span>{v.cerca.extras.map((e) => `+${e.valor}${EXTRAS[e.clase].texto}`).join(', ')}</span>{/if}
			{#if 'unica' in v.cerca && v.cerca.unica}<span class="alma">{UNICAS[v.cerca.unica].nota}</span>{/if}
			{@render ayuda()}
		</button>
	{:else if cartel}
		<button class="cerca" style:--r={cartel.color} onpointerdown={tomar} onclick={(e) => e.detail || juego.controles.pedirArma()}>
			<b>{cartel.nombre}</b>
			<span>{cartel.nota}</span>
			{@render ayuda()}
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
	.cuenta { display: flex; gap: 12px; white-space: nowrap; font: 500 17px/1.2 var(--pixel); text-shadow: 0 1px 0 var(--borde), 0 0 4px var(--borde); }
	.pacto { font: 500 15px/1.2 var(--pixel); text-shadow: 0 1px 0 var(--borde), 0 0 4px var(--borde); }
	.oro { color: var(--oro); }
	.cuenta b, .oficios b { display: inline-block; animation: sube .35s; }
	@keyframes sube { 0% { scale: 1.45; color: var(--oro); } }
	.oficios b { transform-origin: 100% 50%; min-width: 22px; text-align: right; }
	.oficios em { font-style: normal; color: var(--oro); margin-right: 5px; }
	.ganado { position: absolute; right: 14px; top: 74px; margin: 0; padding: 0; list-style: none; text-align: right; font-size: 17px; line-height: 1.3; pointer-events: none; text-shadow: 0 1px 0 var(--borde), 0 0 4px var(--borde); }
	.amigo { height: 22px; }
	.amigo i { background: #4f9a62; box-shadow: inset 0 -5px 0 #35704a; }
	.amigo span { font-size: 13px; line-height: 16px; }
	.ola { font-size: 26px; font-weight: 700; line-height: 1.2; text-shadow: 0 2px 0 var(--borde); white-space: nowrap; }
	.oficios { position: absolute; left: 12px; top: 112px; margin: 0; padding: 5px 8px; background: #10191f59; list-style: none; display: grid; gap: 5px; width: 146px; pointer-events: none; font-size: 15px; line-height: 1.15; text-shadow: 0 1px 0 var(--borde), 0 0 4px var(--borde); }
	.oficios li { display: flex; justify-content: space-between; }
	.jefe { position: absolute; inset: 54px 0 auto; margin-inline: auto; width: min(440px, 52vw); text-align: center; pointer-events: none; }
	.jefe p { font-size: 20px; text-shadow: 0 2px 0 var(--borde); }
	.jefe .barra { height: 18px; }
	.jefe i { background: #b07be0; box-shadow: inset 0 -4px 0 #7a4a9a; }
	.anuncio { position: absolute; inset: 19% 16px auto; text-align: center; font-size: clamp(34px, 7vw, 64px); font-weight: 700; line-height: 1; pointer-events: none; text-shadow: 0 4px 0 var(--borde); animation: asoma 2s both; }
	.anuncio small { display: block; margin-top: 10px; font-size: clamp(18px, 3vw, 24px); font-weight: 500; color: var(--oro); text-shadow: 0 2px 0 var(--borde); }
	@keyframes asoma { 0%, 100% { opacity: 0; } 12%, 75% { opacity: 1; } }
	.logro { position: absolute; top: 84px; right: 16px; pointer-events: none; }
	.logro > div { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 14px; align-items: center; width: min(340px, calc(100vw - 32px)); padding: 10px 14px; background: #4a3a1c; border: 3px solid var(--oro); color: var(--oro); animation: llega 4.2s both; }
	.logro :global(svg) { width: 40px; height: 40px; }
	.logro p { display: grid; gap: 1px; } .logro b { font-size: 21px; line-height: 1.05; } .logro small, .logro span { font: 15px/1.3 Figtree, system-ui, sans-serif; color: var(--hueso); }
	.logro .platino { background: #3b465e; border-color: #dbe7ff; color: #dbe7ff; }
	@keyframes llega { 0% { translate: 24px 0; opacity: 0; } 6%, 92% { translate: 0 0; opacity: 1; } 100% { opacity: 0; } }
	.avisos { position: absolute; inset: 34% 16px auto; display: grid; justify-items: center; gap: 6px; pointer-events: none; }
	.avisos p { padding: 4px 12px; font-size: 18px; text-align: center; background: #10191fd9; }
	.cerca { touch-action: none; position: absolute; left: 50%; bottom: 128px; translate: -50% 0; display: grid; gap: 2px; width: max-content; max-width: min(340px, 92vw); padding: 8px 14px 10px; background: #10191ff2; border-color: var(--r); box-shadow: none; text-align: center; }
	.cerca b { font-size: 20px; line-height: 1.1; color: var(--r); }
	.cerca span { font: 15px/1.35 Figtree, system-ui, sans-serif; }
	.cerca .alma { color: var(--oro); }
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
	/* Con ratón el letrero solo informa: el clic pasa de largo y pega, o toca lo que esté debajo. */
	@media (hover: hover) and (pointer: fine) { .tactil { display: none; } .cerca { pointer-events: none; } }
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
		.ganado { top: 150px; }
		.menu { gap: 4px; }
		.menu .libro { width: 44px; padding: 4px 7px; }
		.avisos p { font-size: 16px; }
		.logro { top: 150px; right: 12px; }
	}
	/* En teléfono va sin la nota y en un hueco libre: a la derecha de los oficios, o abajo si está acostado. */
	@media (max-width: 720px), (max-height: 480px) {
		.logro > div { grid-template-columns: 28px minmax(0, 1fr); gap: 8px; width: min(212px, calc(100vw - 182px)); padding: 7px 8px; }
		.logro :global(svg) { width: 28px; height: 28px; }
		.logro b { font-size: 17px; }
		.logro span { display: none; }
	}
	@media (max-height: 480px) { .logro { top: auto; right: auto; left: 200px; bottom: 14px; } }
	@media (prefers-reduced-motion: reduce) { .anuncio, .oficios b, .cuenta b, .logro > div { animation: none; } }
</style>
