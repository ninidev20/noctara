// Los amigos de tu cuenta NiniDev20. El código vive en la web (ninidev20.dev/amigos.js): aquí solo se le dice qué
// juego es y qué sala hay abierta. Fuera de ninidev20.dev, o sin lista de amigos, no se carga nada.
const ID = 'noctara';
const aqui = () => location.hostname === 'ninidev20.dev';
export interface MiSala { codigo: string; gente: number; caben: number }
interface Casa { jugando(id: string): void; sala(s: MiSala | null): void; abrir(): void }
let pedido: Promise<Casa> | undefined, mia: MiSala | null = null;
/** Llega con una etiqueta y no con `import()`, porque el juego viaja como un guion suelto dentro de la página. */
const casa = () => (pedido ??= new Promise((si, no) => {
	const s = Object.assign(document.createElement('script'), { type: 'module', src: '/amigos.js', onload: () => { const m = (window as unknown as { amigos: Casa }).amigos; m.jugando(ID); m.sala(mia); si(m); }, onerror: no });
	document.head.appendChild(s);
}));
const tengo = () => { try { return aqui() && localStorage.getItem('nini.amigos') === '1'; } catch { return false; } };
/** Quien ya tiene su lista de amigos los oye desde aquí. Espera a que la página cargue del todo. */
export async function oirAmigos() {
	if (!tengo()) return;
	if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true }));
	await casa().catch(() => {});
}
/** La sala abierta donde cabe un amigo; `null` si no hay. */
export function miSala(s: MiSala | null) {
	mia = s;
	if (pedido || (s && tengo())) void casa().then((m) => m.sala(mia)).catch(() => {});
}
/** Aquí se puede abrir la lista para invitar. */
export const hayAmigos = aqui;
/** Abre la lista encima del juego. Si no se pudo, hace `sino`, que es mandar el enlace como siempre. */
export const invitarAmigos = (sino: () => void) => void casa().then((m) => m.abrir(), sino);
/** La web lo abrió para invitar a alguien: hay que abrir una sala. Se dice una sola vez. */
export function conAmigos() {
	if (location.hash !== '#con-amigos') return false;
	history.replaceState(null, '', location.pathname + location.search);
	return true;
}
