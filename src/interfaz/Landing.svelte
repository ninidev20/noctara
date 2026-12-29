<script lang="ts">
	import { onMount } from 'svelte';
	import { cuantaGente } from '../juego/latido';
	import { corto } from '../nucleo/numeros';
	import { COMPRAR, DEMO, ENTRAR, LOGO, RECREO } from '../juego/tienda';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	const n = $derived(juego.landing);
	const compra = $derived(juego.completa ? null : juego.tienda);
	const sigue = $derived(juego.guardado.pendiente && (juego.completa || juego.guardado.pendiente.ola <= DEMO.ola) ? juego.guardado.pendiente.ola : 0);
	let bajo = $state(false), gente = $state('');
	onMount(async () => { gente = await cuantaGente(); });
</script>

<svelte:window onscroll={() => (bajo = scrollY > 40)} />

<main>
	<nav class="barra" aria-label="NiniDev20">
		<a class="boton" href={RECREO} aria-label="Más juegos de NiniDev20" onclick={(e) => juego.irse(e)}><img src={LOGO} width="28" height="28" alt="" decoding="async" fetchpriority="low" />Más juegos</a>
		{#if juego.cuenta}<a class="boton cuenta" href="/cuenta" aria-label="Tu cuenta: {juego.cuenta.nombre}"><span>{juego.cuenta.nombre}</span></a>
		{:else if juego.conCuentas}<a class="boton cuenta" href={ENTRAR}><span>Iniciar sesión</span></a>{/if}
	</nav>
	<dl class={{ ver: bajo }} aria-hidden="true">
		<div><dt>Horda</dt><dd>{n.horda}</dd></div>
		<div><dt>Ola</dt><dd>{n.ola}</dd></div>
		<div><dt>Mayor golpe</dt><dd>{corto(n.golpe)}</dd></div>
		<i style:transform="scaleX({n.avance})"></i>
	</dl>
	<section class="portada">
		<div>
			<h1>Noctara</h1>
			<p class="grande">Un ARPG de hordas sin fin en el mundo de Aevora.</p>
			<div class="fila">
				{#if sigue}<button class="principal gigante" onclick={() => juego.continuar()}>Seguir en la ola <span class="num">{sigue}</span></button>{/if}
				<button class={{ principal: !sigue, gigante: true }} onclick={() => juego.elegir()}>{sigue ? 'Otra vida' : compra ? 'Jugar la demo' : 'Jugar ahora'}</button>
				{#if compra?.pronto}<button class="gigante" disabled>Juego completo: muy pronto</button>
				{:else if compra}<a class="boton gigante" href={COMPRAR} onclick={() => juego.contar('compra')}>Comprar por {compra.precio}</a>{/if}
			</div>
			{#if gente}<p class="gente">{gente}</p>{/if}
			<p class="baja">Baja y mira cómo crece <span aria-hidden="true">▼</span></p>
		</div>
	</section>
	<section><div>
		<h2>Mientras más bajas, más salen</h2>
		<p>Brotan del suelo y cada uno pelea distinto: unos escupen, otros saltan, otros revientan. Veinticuatro clases de bichos, seis zonas y un jefe cada cinco olas.</p>
	</div></section>
	<section><div>
		<h2>Arma tus propios hechizos</h2>
		<p>Junta un elemento, una forma y un efecto. Fuego en lluvia que persiste, rayo que salta, hielo que empuja: más de dos mil combinaciones, y algunas reaccionan entre sí.</p>
	</div></section>
	<section><div>
		<h2>Empiezas con una espadita regalada</h2>
		<p>Los bichos sueltan varitas, guadañas, martillos, campanas y hasta puños. Cada arma cambia cómo pegas, y las raras tienen números que dan risa.</p>
	</div></section>
	<section><div>
		<h2>Te vuelves lo que practicas</h2>
		<p>Caer es renacer, y eliges en qué, entre ocho razas. Ninguna raza te encierra en una clase. Usa la varita y serás mago; esquiva y serás sombra. Lo que aprendes en una vida vuelve más rápido en la siguiente.</p>
	</div></section>
	<section><div>
		<h2>Mándale el enlace a un amigo</h2>
		<p>Entra directo a tu partida, sin cuenta ni instalar nada. Si cae, lo levantas.</p>
	</div></section>
	<section class="portada"><div>
		<h2>Ahora te toca a ti</h2>
		<p>Empiezas de cero, con tu espadita y nada más.</p>
		<div class="fila"><button class="principal gigante" onclick={() => juego.elegir()}>Tomar el control</button></div>
		<p class="nota">Código abierto (AGPL) en <a href="https://github.com/ninidev20/noctara">GitHub</a>, un juego de <a href="https://ninidev20.dev">NiniDev20</a>.</p>
		<nav class="nota" aria-label="Información">{#if juego.conCuentas}<a href="/cuenta">Tu cuenta</a>{/if}<a href="precio.html">Precio</a><a href="terminos.html">Términos</a><a href="privacidad.html">Privacidad</a></nav>
	</div></section>
</main>

<style>
	/* Velo para que el texto se lea con la horda encima. */
	main::before { content: ''; position: fixed; inset: 0; background: linear-gradient(90deg, #12262bf0, #12262bc0 32%, #12262b00 56%); pointer-events: none; }
	main { position: relative; }
	/* En las esquinas: cuando la web contesta aparece la cuenta sin mover los botones de jugar. */
	.barra { position: absolute; z-index: 1; inset: max(16px, env(safe-area-inset-top)) clamp(18px, 6vw, 96px) auto; display: flex; gap: 8px; }
	.barra a { display: flex; align-items: center; gap: 8px; min-height: 48px; font-size: 20px; white-space: nowrap; }
	/* Si no caben, se encoge el nombre de la cuenta. */
	.barra a:first-child, .barra img { flex: none; }
	.barra img { border-radius: 50%; }
	.barra .cuenta { margin-inline-start: auto; max-width: min(260px, 44vw); }
	.barra span { overflow: hidden; text-overflow: ellipsis; }
	section { min-height: 90vh; min-height: 90svh; padding: 0 clamp(18px, 6vw, 96px); display: flex; align-items: center; }
	.portada { min-height: 100vh; min-height: 100svh; }
	section > div { position: relative; max-width: 480px; display: grid; gap: 18px; text-shadow: 0 1px 0 var(--borde), 0 0 14px var(--noche); }
	.portada:first-of-type > div { max-width: 760px; }
	h1 { font-size: clamp(64px, 13vw, 168px); line-height: .85; margin: 0; text-shadow: 0 .06em 0 var(--brasa), 0 .1em 0 var(--borde); }
	h2 { font-size: clamp(32px, 5vw, 56px); }
	.grande { font-size: clamp(19px, 2.4vw, 26px); line-height: 1.35; max-width: 22em; }
	.nota { font-size: 15px; }
	nav.nota { display: flex; flex-wrap: wrap; gap: 0 20px; }
	nav.nota a { display: inline-flex; align-items: center; min-height: 44px; }
	.baja { font-family: var(--pixel); font-size: 20px; color: var(--oro); }
	.baja span { display: inline-block; margin-inline-start: 6px; animation: baja 1s steps(3) infinite alternate; }
	@keyframes baja { to { translate: 0 8px; } }
	/* Acumula durante toda la bajada: es la prueba de que el scroll está haciendo algo. */
	dl { position: fixed; z-index: 2; inset: 0 0 auto; margin: 0; padding: 10px clamp(18px, 6vw, 96px) 14px; display: flex; gap: clamp(18px, 5vw, 56px); background: #10191fe8; opacity: 0; transition: opacity .25s; pointer-events: none; }
	dl.ver { opacity: 1; }
	dt { font-size: 14px; line-height: 1.2; }
	dd { margin: 0; font-size: 28px; line-height: 1.1; font-weight: 600; color: var(--oro); font-variant-numeric: tabular-nums; }
	dl i { position: absolute; inset: auto 0 0; height: 5px; background: var(--brasa); transform-origin: 0 0; }
	@media (max-width: 420px) { .barra { inset-inline: 10px; } .barra a { padding-inline: 9px; gap: 6px; font-size: 17px; } }
	@media (max-width: 720px) {
		/* En el teléfono la pelea va arriba y el texto abajo. */
		main::before { background: linear-gradient(0deg, #12262bfa 38%, #12262b00 62%); }
		section { align-items: flex-end; padding-bottom: 7vh; }
		section > div { gap: 12px; }
		section:not(.portada) > div { margin-inline: -8px; padding: 14px 16px; background: #12262bd9; }
		dd { font-size: 23px; }
	}
	@media (prefers-reduced-motion: reduce) { dl { transition: none; } .baja span { animation: none; } }
</style>
