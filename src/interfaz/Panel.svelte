<script lang="ts">
	import { COMPRAR, DEMO, RECREO } from '../juego/tienda';
	import { PERSONAJES } from '../nucleo/datos';
	import { LOGROS } from '../juego/guardado';
	import Figura from './Figura.svelte';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	const r = $derived(juego.resumen);
	/** Lo que se pierde si se va ahora, mientras decide. */
	let ojo = $state('');
	function salir(e: MouseEvent) {
		if (juego.otraPestana(e)) return;
		ojo = juego.alSalir();
		if (ojo) e.preventDefault();
		else void juego.irse(e);
	}
	const enfocar = (el: HTMLElement) => el.focus();
</script>

{#snippet mas()}<a class="boton simple" href={RECREO} onclick={salir}>Más juegos</a>{/snippet}

<div class="fondo" role="dialog" aria-modal="true" aria-labelledby="p-titulo">
	<div class="hoja">
		{#if ojo}
			<h2 id="p-titulo">¿Salir a NiniDev<span class="num">20</span>?</h2>
			<p>{ojo}</p>
			<div class="fila">
				<button class="principal" {@attach enfocar} onclick={() => (ojo = '')}>Quedarme</button>
				<a class="boton" href={RECREO} onclick={(e) => juego.irse(e)}>Salir</a>
			</div>
		{:else if juego.modo === 'pausa'}
			<h2 id="p-titulo">{juego.enLinea ? 'Menú' : 'En pausa'}</h2>
			<p>{juego.enLinea ? 'Ojo: con un amigo conectado la pelea no se detiene.' : 'La horda te espera sin quejarse.'}</p>
			<div class="fila">
				<button class="principal" onclick={() => juego.seguir()}>Seguir</button>
				<button onclick={() => juego.abrirGrimorio()}>Grimorio</button>
				<button onclick={() => juego.abrirHoja()}>Tus cosas</button>
				<button onclick={() => juego.abrirAjustes()}>Ajustes</button>
				<button onclick={() => { juego.guardarYa(); juego.volver(); }}>Volver al inicio</button>
				<a class="boton" href={RECREO} onclick={salir}>Salir a NiniDev<span class="num">20</span></a>
			</div>
		{:else if juego.modo === 'amanece'}
			<h2 id="p-titulo">Amanece</h2>
			<p>La Noche se deshace en hilos: una corona, un reloj, una melena, un farol. Todo lo que se había llevado vuelve a ser de alguien.</p>
			<p>Por primera vez en mucho tiempo se ve el camino al pueblo. Alguien dejó pan en la puerta.</p>
			<p class="oro">Mañana habrá otra noche. Pero ya sabe quién eres.</p>
			<div class="fila"><button class="principal" onclick={() => juego.seguir()}>Seguir en la noche</button></div>
		{:else if r}
			<h2 id="p-titulo">{juego.modo === 'demo' ? 'Venciste la demo' : r.titulo}</h2>
			{#if juego.modo === 'demo' && juego.vista}
				<div class="abre"><Figura personaje={juego.vista.heroe.personaje} /><p><b>Tu partida te espera en la ola {DEMO.ola + 1}.</b> Quedó guardada con tu {juego.vista.arma.nombre} y todo lo que practicaste.</p></div>
				<p>En el juego completo sigues desde ahí: ocho razas, seis zonas y un amanecer al que casi nadie llega.{#if juego.tienda?.pronto} Sale a la venta muy pronto.{/if}</p>
			{:else}<p>{r.texto}</p>{/if}
			{#if r.reto}<p>Fue el reto de hoy: no gasta ni alimenta tu «???». <button class="simple" onclick={() => juego.compartirReto()}>{juego.copiado ? 'Copiado' : 'Compartir'}</button></p>
			{:else if r.guarda.length && juego.modo === 'fin'}<p>Lo pierdes todo menos la <b>«???»</b>, que se acuerda: {r.guarda.join(', ')}. Si renaces en la misma raza, eso vuelve más rápido.</p>{/if}
			{#if r.record && juego.modo === 'fin'}<p class="oro">Es tu mejor ola.</p>{/if}
			{#if r.ascendio}<p class="oro">Ascendiste. Al renacer puedes recordarlo todo.</p>{/if}
			{#each r.logros as k (k)}<p class="oro">Logro: {LOGROS[k].nombre}. <span class="nota">{LOGROS[k].nota}</span></p>{/each}
			{#each r.abiertos as p (p)}
				<div class="abre"><Figura personaje={p} /><p><b>{PERSONAJES[p].nombre} ya es una vida posible.</b> {PERSONAJES[p].mana}</p></div>
			{/each}
			{#if juego.modo === 'demo' && juego.tienda}
				<div class="fila">{#if juego.tienda.pronto}<button disabled>Juego completo: muy pronto</button>{:else}<a class="boton principal" href={COMPRAR} onclick={() => juego.contar('compra')}>Comprar por {juego.tienda.precio}</a>{/if}{#if !juego.cuenta}<a class="boton" href="/cuenta">Ya lo compré</a>{/if}<button onclick={() => juego.volver()}>Volver al inicio</button>{@render mas()}</div>
			{:else}
				<div class="fila">
					{#if juego.esperaAnfitrion}<p class="oro" role="status">Tu amigo decide si van otra vez.</p>
					{:else}<button class="principal" onclick={() => juego.otraVez()}>Otra vez</button>{/if}
					{#if !juego.enLinea}<button onclick={() => juego.elegir()}>Cambiar de raza</button>{/if}
					<button onclick={() => juego.volver()}>Volver al inicio</button>
					{@render mas()}
				</div>
			{/if}
		{/if}
	</div>
</div>

<style>
	.oro { font-family: var(--pixel); font-size: 20px; color: var(--oro); }
	.abre { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-items: center; padding: 10px; background: #12262b; }
</style>
