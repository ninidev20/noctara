<script lang="ts">
	import { NOTA_CARGA } from '../nucleo/datos';
	import type { Juego, PasoGuia, Vista } from './juego.svelte';
	let { juego, v, paso }: { juego: Juego; v: Vista; paso: PasoGuia } = $props();
	const t = (a: Parameters<Juego['tecla']>[0]) => juego.tecla(a);
	const pasos = $derived<Record<PasoGuia, { que: string; raton: string; tacto: string }>>({
		mover: { que: 'Muévete', raton: `${t('arriba')} ${t('izquierda')} ${t('abajo')} ${t('derecha')}`, tacto: 'Arrastra el pulgar izquierdo' },
		pegar: { que: 'Pégale a uno', raton: 'Clic, apuntando con el ratón', tacto: 'Botón Pegar' },
		tres: { que: 'Déjalo presionado: el tercer golpe tumba', raton: 'Mantén el clic', tacto: 'Mantén Pegar' },
		esquivar: { que: 'Esquiva', raton: t('esquivar'), tacto: 'Botón Esquivar' },
		hechizo: { que: 'Lanza tu hechizo', raton: t('h0'), tacto: 'El primer cuadro' },
		cargar: { que: `Carga y suelta: ${NOTA_CARGA[v.arma.tipo].toLowerCase()}`, raton: `Mantén clic derecho o ${t('cargar')}`, tacto: 'Mantén Cargar' },
		remate: { que: 'Esquiva justo cuando te embistan y pega: sale un remate', raton: `${t('esquivar')} y luego clic`, tacto: 'Esquivar y luego Pegar' }
	});
</script>

{#key paso}
	<div class="guia" role="status">
		<p><b>{pasos[paso].que}</b><span class="solo-raton">{pasos[paso].raton}</span><span class="solo-tacto">{pasos[paso].tacto}</span></p>
		<button onclick={() => juego.saltarGuia()}>Saltar guía</button>
	</div>
{/key}

<style>
	.guia { position: absolute; left: 50%; top: 104px; translate: -50% 0; width: max-content; max-width: min(460px, 94vw); padding: 10px 14px; display: flex; gap: 14px; align-items: center; background: #10191ff2; border: 3px solid var(--oro); pointer-events: none; animation: entra .25s; }
	@keyframes entra { from { opacity: 0; translate: -50% -10px; } }
	p { line-height: 1.25; }
	b { display: block; font-size: 20px; }
	span { font: 16px/1.3 Figtree, system-ui, sans-serif; color: var(--oro); }
	button { pointer-events: auto; flex: none; font-size: 15px; padding: 4px 8px; }
	@media (max-width: 720px) { .guia { top: 168px; } b { font-size: 18px; } }
	@media (prefers-reduced-motion: reduce) { .guia { animation: none; } }
</style>
