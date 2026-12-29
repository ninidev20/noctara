import { APARATOS, type CAIDAS, type Paso } from '../nucleo/pasos';

/** Solo la versión publicada tiene quien cuente; los archivos sueltos no avisan nada. */
const hay = import.meta.env.BASE_URL.startsWith('/noctara');
/** Quien escogió «No contarme» en ninidev20.dev/privacidad se sale de todos los juegos, este también. */
function salio() {
	try { return !!localStorage.getItem('nini.no-contar'); } catch { return false; }
}
/** Quien pide en su navegador que no lo sigan no entra en las cuentas. */
export const pideNoSeguir = () => (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true || navigator.doNotTrack === '1' || salio();

export function avisar(paso: Paso | (typeof CAIDAS)[number]) {
	if (!hay || pideNoSeguir()) return;
	// sendBeacon llega aunque la página se esté cerrando, y no estorba al juego.
	try { navigator.sendBeacon(`${import.meta.env.BASE_URL}cuenta`, `${paso} ${APARATOS[matchMedia('(pointer: coarse)').matches ? 0 : 1]}`); } catch { /* Contar nunca es más importante que jugar. */ }
}
