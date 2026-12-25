const SUFIJOS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

/** 950 → «950», 12345 → «12.3K», 4.2e9 → «4.20B». */
export function corto(n: number): string {
	if (n < 1000) return String(Math.round(n));
	let g = Math.floor(Math.log10(n) / 3);
	if (Math.round(n / 1000 ** g) >= 1000) g++;
	if (g >= SUFIJOS.length) return n.toExponential(1).replace('+', '');
	const v = n / 1000 ** g;
	return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFIJOS[g];
}
