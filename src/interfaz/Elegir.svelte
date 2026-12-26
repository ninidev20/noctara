<script lang="ts">
	import { ARMAS, ESQUIVES, formaDe, FORMAS_RAZA, NOMBRES_PERSONAJE, PERSONAJES, type Personaje } from '../nucleo/datos';
	import Clave from './Clave.svelte';
	import { LOGROS } from '../juego/guardado';
	import { numeroDon } from '../nucleo/simulacion';
	import Figura from './Figura.svelte';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	let quien = $state<Personaje>('humano');
	const invitado = $derived(!!juego.invitacion);
	const cerrado = (p: Personaje) => !juego.disponible(p);
</script>

<div class="fondo">
	<div class="hoja">
		<h2>{invitado ? 'Te invitaron a jugar' : '¿En qué renaces esta noche?'}</h2>
		<div class="fichas" role="radiogroup" aria-label="Raza">
			{#each NOMBRES_PERSONAJE as p (p)}
				<button role="radio" aria-checked={quien === p} class={{ elegido: quien === p }} disabled={cerrado(p)} onclick={() => (quien = p)}>
					<Figura personaje={p} oculto={cerrado(p)} forma={formaDe(numeroDon(juego.guardado.marcas[p] ?? {}))} />
					<b>{PERSONAJES[p].nombre}</b>
					{#if !juego.guardado.abiertos.includes(p)}<span>{PERSONAJES[p].comoSeAbre}</span>
					{:else if cerrado(p)}<span>En el juego completo.</span>
					{:else}<span><em>{ARMAS[PERSONAJES[p].arma].nombre}.</em> {PERSONAJES[p].mana}</span>{#if juego.guardado.marcas[p]}{const don = $derived(numeroDon(juego.guardado.marcas[p]!))}{const sigue = $derived(FORMAS_RAZA[formaDe(don) + 1])}<span class="don">??? <span class="num">{don}</span>{#if formaDe(don)}<br />{FORMAS_RAZA[formaDe(don)].nombre}{/if}{#if sigue}<br />{sigue.nombre} con <span class="num">{sigue.pide}</span>{/if}</span>{/if}{/if}
				</button>
			{/each}
		</div>
		<p class="nota"><b class="chico">{PERSONAJES[quien].nombre} al esquivar.</b> {ESQUIVES[quien]}</p>
		{#if juego.guardado.ascenso && !invitado}<label class="asc"><input type="checkbox" bind:checked={juego.ascender} /> Ascender: renacer recordando lo mejor de todas tus vidas</label>{/if}
		{#if !invitado && juego.completa}
			<section class="reto" aria-labelledby="e-reto">
				<div><b id="e-reto">Reto de hoy</b><span>{PERSONAJES[juego.reto.raza].nombre} con {ARMAS[juego.reto.arma].nombre.toLowerCase()}. La misma noche para todo el mundo.{#if juego.reto.mejor} Llegaste a la ola {juego.reto.mejor}.{/if}</span></div>
				<div class="fila"><button onclick={() => juego.jugarReto()}>Jugar el reto</button>{#if juego.reto.mejor}<button class="simple" onclick={() => juego.compartirReto()}>{juego.copiado ? 'Copiado' : 'Compartir'}</button>{/if}</div>
			</section>
			<details>
				<summary>Logros <span class="num">{juego.guardado.logros.length}/{Object.keys(LOGROS).length}</span></summary>
				<ul>{#each Object.entries(LOGROS) as [k, l] (k)}<li class={{ hecho: juego.guardado.logros.includes(k) }}><b>{l.nombre}</b><span>{l.nota}</span></li>{/each}</ul>
			</details>
		{/if}
		<details>
			<summary>Controles</summary>
			<p class="solo-raton">WASD para moverte, ratón para apuntar y clic (puedes dejarlo presionado) para pegar. Clic derecho carga un golpe fuerte y sale al soltarlo. Espacio esquiva: si lo haces justo a tiempo, el siguiente golpe es un remate. Q, E, R y F lanzan hechizos. G recoge lo que tienes a los pies, Tab abre el grimorio y C tus cosas. Las teclas se cambian en Ajustes. También sirve un control de consola.</p>
			<p class="solo-tacto">Mueve con el pulgar izquierdo. Con el derecho pegas, cargas, esquivas y lanzas hechizos. El libro de arriba abre el grimorio.</p>
		</details>
		<div class="fila">
			{#if invitado}
				<button class="principal" onclick={() => juego.entrarSala(quien)}>Entrar a la partida</button>
			{:else}
				<button class="principal" onclick={() => juego.jugar(quien)}>Jugar</button>
				{#if juego.completa}<button onclick={() => juego.abrirSala(quien)}>Jugar con un amigo</button>{/if}
			{/if}
			{#if !invitado}<button onclick={() => juego.abrirAjustes()}>Ajustes</button>{/if}
			<button class="simple" onclick={() => juego.volver()}>Volver</button>
		</div>
		{#if !juego.completa && !invitado}
			<p class="nota">En la demo juegas a solas y como Humano, hasta la ola 10.</p>
			<Clave {juego} />
		{/if}
		{#if juego.guardado.mejorOla}<p class="nota">Tu mejor ola: {juego.guardado.mejorOla}</p>{/if}
	</div>
</div>

<style>
	.hoja { width: min(860px, 100%); }
	.fichas { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
	.fichas button { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 14px 10px 16px; text-align: center; }
	.fichas button:disabled { cursor: default; background: #1a3136; color: #a9bdb8; }
	.fichas .elegido { background: #3a6468; outline: 4px solid var(--oro); outline-offset: -1px; }
	b { font-size: 24px; line-height: 1; }
	span { font: 15px/1.35 Figtree, system-ui, sans-serif; }
	em { font-style: normal; font-weight: 600; color: var(--oro); }
	.chico { font-size: 17px; color: var(--oro); }
	.asc { display: flex; gap: 10px; align-items: center; min-height: 44px; color: var(--oro); } .asc input { width: 24px; height: 24px; accent-color: var(--brasa); }
	.don { color: var(--oro); }
	.reto { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 20px; padding: 12px 14px; background: #12262b; }
	.reto > div:first-child { display: grid; gap: 4px; flex: 1 1 260px; }
	ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 6px; }
	li { display: grid; gap: 2px; padding: 8px 10px; background: #12262b; color: #a9bdb8; }
	li b { font-size: 18px; } .hecho { color: var(--oro); } .hecho span { color: var(--hueso); }
	summary { cursor: pointer; min-height: 32px; }
	details p { font-size: 16px; max-width: 62ch; }
	@media (max-width: 720px) {
		.fichas { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
		.fichas button { padding: 8px 8px 10px; }
		.fichas :global(canvas) { height: 76px; width: 100px; margin-top: -8px; }
		span { font-size: 14px; }
	}
</style>
