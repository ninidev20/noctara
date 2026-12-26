<script lang="ts">
	import { ACCIONES, type Accion } from '../juego/guardado';
	import type { Juego } from './juego.svelte';
	let { juego }: { juego: Juego } = $props();
	const a = $derived(juego.guardado.ajustes);
	let espera = $state<Accion | null>(null);
	function capturar(e: KeyboardEvent) {
		if (!espera) return;
		e.preventDefault();
		e.stopPropagation();
		// Escape y P quedan para la pausa.
		if (e.code !== 'Escape' && e.code !== 'KeyP') juego.ponerTecla(espera, e.code);
		espera = null;
	}
	const NUMEROS = ['Ocultos', 'Normales', 'Grandes'];
</script>

<svelte:window onkeydowncapture={capturar} />

<div class="fondo" role="dialog" aria-modal="true" aria-labelledby="a-titulo">
	<div class="hoja">
		<h2 id="a-titulo">Ajustes</h2>
		<div class="lista">
			<label for="a-efectos">Efectos</label>
			<input id="a-efectos" type="range" min="0" max="1" step="0.1" value={a.efectos} oninput={(e) => juego.ajustar({ efectos: +e.currentTarget.value })} />
			<label for="a-musica">Música</label>
			<input id="a-musica" type="range" min="0" max="1" step="0.1" value={a.musica} oninput={(e) => juego.ajustar({ musica: +e.currentTarget.value })} />
			<label for="a-temblor">Temblor de pantalla</label>
			<input id="a-temblor" type="range" min="0" max="1.5" step="0.25" value={a.temblor} oninput={(e) => juego.ajustar({ temblor: +e.currentTarget.value })} />
			<span id="a-num">Números de daño</span>
			<div class="opciones" role="group" aria-labelledby="a-num">
				{#each NUMEROS as n, i}<button aria-pressed={a.numeros === i} onclick={() => juego.ajustar({ numeros: i })}>{n}</button>{/each}
			</div>
			<span id="a-cuenta">Estadísticas anónimas</span>
			<div class="opciones" role="group" aria-labelledby="a-cuenta">
				<button aria-pressed={a.contar} onclick={() => juego.ajustar({ contar: true })}>Sumarme</button>
				<button aria-pressed={!a.contar} onclick={() => juego.ajustar({ contar: false })}>No contarme</button>
			</div>
		</div>
		<div class="solo-raton">
			<h3>Teclas</h3>
			<div class="teclas">
				{#each Object.entries(ACCIONES) as [k, x] (k)}
					<span>{x.nombre}</span>
					<button aria-label="Cambiar tecla de {x.nombre}" class={{ espera: espera === k }} onclick={() => (espera = k as Accion)}>{espera === k ? 'Presiona…' : juego.tecla(k as Accion)}</button>
				{/each}
			</div>
			<p class="nota">Con el ratón: clic para pegar y clic derecho para cargar.</p>
		</div>
		<div class="fila">
			<button class="principal" onclick={() => juego.cerrarAjustes()}>Listo</button>
			<button class="solo-raton" onclick={() => juego.ajustar({ teclas: {} })}>Teclas de fábrica</button>
		</div>
	</div>
</div>

<style>
	.hoja { width: min(620px, 100%); }
	.lista { display: grid; grid-template-columns: minmax(0, 11em) minmax(0, 1fr); gap: 12px 16px; align-items: center; }
	input { width: 100%; height: 32px; accent-color: var(--brasa); }
	.opciones { display: flex; flex-wrap: wrap; gap: 6px; }
	.opciones button { font-size: 16px; padding: 4px 10px; }
	[aria-pressed=true] { background: #7a4a9a; box-shadow: inset 0 -4px 0 #54306d; }
	h3 { margin: 4px 0 10px; font: 700 24px/1 var(--pixel); }
	.teclas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr) 118px); gap: 6px 12px; align-items: center; }
	.teclas button { font: 600 15px Figtree, system-ui, sans-serif; padding: 4px 8px; }
	.espera { background: #7a4a9a; }
	.nota { margin-top: 10px; }
	@media (max-width: 720px) { .lista { grid-template-columns: 1fr; gap: 6px; } .teclas { grid-template-columns: minmax(0, 1fr) 118px; } }
</style>
