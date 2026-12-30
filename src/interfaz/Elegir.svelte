<script lang="ts">
	import { ARMAS, ESQUIVES, formaDe, FORMAS_RAZA, NOMBRES_PERSONAJE, PERSONAJES, type Personaje } from '../nucleo/datos';
	import { ENTRAR } from '../juego/tienda';
	import { LOGROS } from '../juego/guardado';
	import { numeroDon } from '../nucleo/simulacion';
	import Figura from './Figura.svelte';
	import Trofeo from './Trofeo.svelte';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	let quien = $state<Personaje>('humano');
	const invitado = $derived(!!juego.invitacion);
	/** Primero los ganados. */
	const logros = $derived(Object.entries(LOGROS).map(([k, l]) => ({ k, l, hecho: juego.guardado.logros.includes(k) })).sort((a, b) => +b.hecho - +a.hecho));
	const cerrado = (p: Personaje) => !juego.disponible(p);
	let entrada = $state('');
	const codigo = $derived(entrada.trim().toLowerCase());
	const valido = $derived(/^[a-z0-9]{8}$/.test(codigo));
	function entrar(e: SubmitEvent) {
		e.preventDefault();
		if (!valido || invitado) return;
		juego.invitacion = codigo;
		void juego.entrarSala(quien);
	}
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
				<ul>{#each logros as { k, l, hecho } (k)}<li class={{ hecho }}><Trofeo {hecho} /><div><b>{l.nombre}</b><span>{l.nota}</span></div><em>{hecho ? 'Logrado' : 'Falta'}</em></li>{/each}</ul>
			</details>
		{/if}
		<details>
			<summary>Controles</summary>
			<p class="solo-raton">WASD para moverte, ratón para apuntar y clic (puedes dejarlo presionado) para pegar. Clic derecho carga un golpe fuerte y sale al soltarlo. Espacio esquiva: si lo haces justo a tiempo, el siguiente golpe es un remate. Q, E, R y F lanzan hechizos. Para usar un portal, un arma del suelo, un cofre o un puesto, haz clic encima: si está lejos, caminas hasta ahí. G hace lo mismo con lo que tengas cerca. Tab abre el grimorio y C tus cosas. Las teclas se cambian en Ajustes. También sirve un control de consola.</p>
			<p class="solo-tacto">Mueve con el pulgar izquierdo. Con el derecho pegas, cargas, esquivas y lanzas hechizos. Para usar un portal, un arma del suelo, un cofre o un puesto, tócalo: si está lejos, caminas hasta ahí. El libro de arriba abre el grimorio.</p>
		</details>
		<div class="fila">
			{#if invitado}
				<button class="principal" onclick={() => juego.entrarSala(quien)}>Entrar a la partida</button>
			{:else if juego.paraAmigos && juego.completa}
				<button class="principal" onclick={() => juego.abrirSala(quien)}>Abrir sala para tu amigo</button>
			{:else}
				<button class="principal" onclick={() => juego.jugar(quien)}>Jugar</button>
				{#if juego.completa}<button onclick={() => juego.abrirSala(quien)}>Crear sala</button>{/if}
			{/if}
			{#if !invitado}<button onclick={() => juego.abrirAjustes()}>Ajustes</button>{/if}
			<button class="simple" onclick={() => juego.volver()}>Volver</button>
		</div>
		{#if !invitado}
			<form class="fila" onsubmit={entrar}>
				<input aria-label="Código de sala de 8 letras o números" placeholder="Código de sala" autocomplete="off" spellcheck="false" autocapitalize="characters" bind:value={entrada} />
				<button disabled={!valido}>Entrar con código</button>
			</form>
			{#if entrada && !valido}<p class="nota" role="status">Escribe los 8 caracteres del código, solo letras y números.</p>{/if}
		{/if}
		{#if !juego.completa && !invitado}
			<p class="nota">En solitario, la demo llega hasta la ola 10 con el Humano. También puedes entrar con una invitación. <a href="/cuenta">Ya lo compré</a></p>
		{/if}
		{#if juego.cuenta && !invitado}<p class="nota">Se guarda en la cuenta de {juego.cuenta.nombre}. <a href="/cuenta">Ver tu biblioteca</a></p>
		{:else if juego.conCuentas && !invitado}<div class="fila"><a class="boton" href={ENTRAR}>Iniciar sesión</a><p class="nota">Guarda tu partida y tus logros en una cuenta.</p></div>{/if}
		{#if juego.guardado.mejorOla}<p class="nota">Tu mejor ola: {juego.guardado.mejorOla}</p>{/if}
	</div>
</div>

<style>
	form input { width: 14ch; padding: 10px; font: 16px monospace; color: var(--hueso); background: var(--borde); border: 2px solid #3b6d5c; border-radius: 6px; }
	form button:disabled { opacity: .55; }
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
	ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 6px; }
	li { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; gap: 4px 12px; align-items: center; padding: 10px 12px; background: #16282d; color: #9db1ac; border: 2px dashed #35525a; }
	li div { display: grid; gap: 2px; }
	li b { font-size: 18px; }
	li :global(svg) { width: 30px; height: 30px; color: #5d7a80; }
	li em { font: 600 14px/1 Figtree, system-ui, sans-serif; color: #9db1ac; }
	.hecho { background: #4a3a1c; border: 2px solid var(--oro); color: var(--hueso); }
	.hecho b, .hecho em { color: var(--oro); }
	.hecho :global(svg) { color: var(--oro); }
	summary { cursor: pointer; min-height: 32px; }
	details p { font-size: 16px; max-width: 62ch; }
	@media (max-width: 720px) {
		.fichas { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
		.fichas button { padding: 8px 8px 10px; }
		.fichas :global(canvas) { height: 76px; width: 100px; margin-top: -8px; }
		span { font-size: 14px; }
	}
</style>
