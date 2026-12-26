<script lang="ts">
	import { ARMAS, EXTRAS, MATERIALES, OLAS_POR_ZONA, PRENDAS, RAREZAS, RECETAS, SITIOS, TIPOS_ARMA, TROFEOS, ZONAS, zonaDe, type ClasePrenda, type Material, type Sitio, type TipoArma } from '../nucleo/datos';
	import { alcanza, costoHacer, costoMejorar, nombreOficio, precioEntrar, oficioDe, rarezaSegura, salidas } from '../nucleo/simulacion';
	import Bolsa from './Bolsa.svelte';
	import Cosa from './Cosa.svelte';
	import Pieza from './Pieza.svelte';
	import Costo from './Costo.svelte';
	import type { Juego, Vista } from './juego.svelte';
	let { juego, v, sitio }: { juego: Juego; v: Vista; sitio: Sitio } = $props();
	const HACE: Record<string, (TipoArma | ClasePrenda)[]> = { forja: TIPOS_ARMA, telar: ['armadura'], joyas: ['anillo', 'collar'] };
	const lista = $derived(HACE[sitio] ?? []);
	const mejorables = $derived<('arma' | ClasePrenda)[]>(sitio === 'forja' ? ['arma'] : (lista as ClasePrenda[]));
	let elegido = $state<Material | null>(null);
	const trofeo = $derived(elegido && v.heroe.materiales[elegido] > 0 ? elegido : null);
	const tengo = $derived(TROFEOS.filter((t) => v.heroe.materiales[t] > 0));
	const nombre = (q: string) => (q === 'arma' ? 'Arma' : q in ARMAS ? ARMAS[q as TipoArma].nombre : PRENDAS[q as ClasePrenda].nombre);
	const nota = (q: string) => (q in ARMAS ? ARMAS[q as TipoArma].nota : `Suma más ${PRENDAS[q as ClasePrenda].hace.replace('de ', '')}.`);
	const vendibles = $derived((Object.keys(MATERIALES) as Material[]).filter((m) => v.heroe.materiales[m] > 0));
</script>

<div class="fondo" role="dialog" aria-modal="true" aria-labelledby="t-titulo">
	<div class="hoja">
		<h2 id="t-titulo">{SITIOS[sitio].nombre}</h2>
		{#if sitio !== 'salida'}<Bolsa oro={v.heroe.oro} materiales={v.heroe.materiales} />{/if}

		{#if lista.length}
			{const o = $derived(oficioDe(lista[0]))}
			<p class="nota">{nombreOficio(o)} <b class="num">{v.heroe.practica[o]}</b>. Mientras más fabricas, mejor te salen: hoy, como mínimo, {RAREZAS[rarezaSegura(v.heroe, lista[0], trofeo)].nombre.toLowerCase()}.</p>
			<section aria-label="Lo que llevas">
				{#each mejorables as q (q)}
					{const c = $derived(costoMejorar(v.heroe, q))}
					<div class="puesto">
						<Cosa cosa={q === 'arma' ? v.heroe.arma : v.heroe.equipo[q]} vacio="No llevas {nombre(q).toLowerCase()}." />
						{#if c}<button disabled={!alcanza(v.heroe, c)} onclick={() => juego.pedir({ mejorar: q })}>Mejorar<Costo {c} h={v.heroe} /></button>{/if}
					</div>
				{/each}
			</section>
			{#if sitio === 'forja'}
				<section aria-label="Más cosas para tu arma">
					{#if !juego.enLinea}<button disabled={v.heroe.oro < precioEntrar(v.heroe)} onclick={() => { juego.pedir({ entrar: true }); juego.seguir(); }}><b>Entrar a tu arma</b><small>Adentro hay un mundo. Cada piso la hace 16 % más fuerte; si caes, la pierdes.</small><small class="precio">Oro {precioEntrar(v.heroe)}</small></button>{/if}
				</section>
				{#if v.sueltas.length}
					<fieldset>
						<legend>Fundir lo que dejaste en el suelo: su mejor virtud pasa a tu arma</legend>
						{#each v.sueltas as x (x.id)}{const cosa = $derived(x.arma ?? x.prenda!)}<button onclick={() => juego.pedir({ fundir: x.id })}>{cosa.nombre}<small>{cosa.extras.length ? cosa.extras.map((e) => `+${e.valor}${EXTRAS[e.clase].texto}`).join(', ') : 'Sin virtudes: solo da oro'}</small></button>{/each}
					</fieldset>
				{/if}
			{/if}
			{#if tengo.length}
				<fieldset>
					<legend>Usar un trofeo: sale Épica o Absurda</legend>
					{#each tengo as t (t)}<button aria-pressed={trofeo === t} onclick={() => (elegido = trofeo === t ? null : t)}><Pieza nombre={t} alto={24} /> {MATERIALES[t].nombre}</button>{/each}
				</fieldset>
			{/if}
			<ul>
				{#each lista as q (q)}
					{const c = $derived(costoHacer(v, q, trofeo))}
					<li><button disabled={!alcanza(v.heroe, c)} onclick={() => juego.pedir({ hacer: q, trofeo })}><b>{nombre(q)}</b><small>{nota(q)}</small><Costo {c} h={v.heroe} /></button></li>
				{/each}
			</ul>
		{:else if sitio === 'mercado'}
			<ul>
				{#each v.tienda as x, i (x)}
					<li><button disabled={v.heroe.oro < x.precio} onclick={() => juego.pedir({ comprar: i })}><Cosa cosa={x.arma ?? x.prenda} /><span class={['precio', { falta: v.heroe.oro < x.precio }]}>Oro <span class="num">{x.precio}</span></span></button></li>
				{:else}<li class="nota">Se acabó por hoy. Cuando vuelvas de la noche habrá más.</li>{/each}
			</ul>
			{#if vendibles.length}
				<fieldset>
					<legend>Vender</legend>
					{#each vendibles as m (m)}
						{const n = $derived(TROFEOS.includes(m) ? 1 : Math.min(5, v.heroe.materiales[m]))}
						<button onclick={() => juego.pedir({ vender: m })}><Pieza nombre={m} alto={22} /> {n} {MATERIALES[m].nombre}<small>+{n * MATERIALES[m].valor} de oro</small></button>
					{/each}
				</fieldset>
			{/if}
		{:else}
			<p>¿Hasta dónde sales esta noche? Los sitios de antes son más fáciles y sirven para juntar materiales.</p>
			<ul>
				{#each salidas(v) as ola, i (ola)}
					{const z = $derived(ZONAS[zonaDe(ola, v.ruta)])}
					<li><button class={{ principal: !i }} onclick={() => { juego.pedir({ salir: ola }); juego.seguir(); }}><b>{i ? z.nombre : 'Seguir donde ibas'}</b><small>{i ? '' : `${z.nombre} · `}Ola <span class="num">{ola}</span>{i ? ` a la ${ola + OLAS_POR_ZONA - 1}` : ''}</small></button></li>
				{/each}
			</ul>
		{/if}
		<div class="fila"><button onclick={() => juego.seguir()}>Cerrar</button></div>
	</div>
</div>

<style>
	.hoja { width: min(720px, 100%); }
	section, ul { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); }
	.puesto { display: grid; gap: 8px; align-content: space-between; padding: 10px 12px 12px; background: #12262b; }
	li button { width: 100%; height: 100%; display: grid; gap: 3px; justify-items: center; align-content: start; text-align: center; padding: 10px 10px 13px; }
	li b { font-size: 21px; line-height: 1.1; }
	button :global(.costo) { margin-top: 2px; }
	small { display: block; font: 14px/1.35 Figtree, system-ui, sans-serif; }
	button:disabled { background: #1a3136; color: #b4c7c1; cursor: default; box-shadow: none; }
	fieldset { margin: 0; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 8px; }
	legend { padding: 0 0 4px; font: 500 18px var(--pixel); }
	fieldset button { font-size: 16px; line-height: 1.2; }
	fieldset button[aria-pressed=true] { background: #8a5a17; box-shadow: inset 0 -4px 0 #61400f; }
	.precio { font: 600 16px Figtree, system-ui, sans-serif; color: var(--oro); }
	.precio.falta { color: #ffab9c; }
</style>
