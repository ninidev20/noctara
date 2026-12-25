// Pixel art escrito como texto: cada letra es un color. El contorno oscuro se agrega solo.
import type { Especie, Personaje } from '../nucleo/datos';

const COLOR: Record<string, string> = {
	r: '#e8573a', R: '#a93535', l: '#ff8f5e', k: '#2a1a2c', e: '#fff3c4',
	c: '#3d5a80', g: '#e0b04c', b: '#6b4a3a', s: '#e9b48c',
	p: '#a65d97', P: '#7a4079', m: '#3a1838', w: '#f4efdc', y: '#d8f26b',
	t: '#6f9fb0', T: '#4b7488', n: '#8d8f6b', N: '#65694f', h: '#b7b88c', o: '#ff7a4a', O: '#b84a33',
	q: '#8a6a45', G: '#a9babd', H: '#6b7d84', v: '#5f9f63', V: '#3c7350', u: '#8068c4', U: '#54408f',
	z: '#f0e6d2', a: '#e09a45', A: '#a3692d', S: '#5d4a8c'
};
const BORDE = '#10191f';

const TORSO = [
	'......rr......', '.....rrr......', '....rrrl......', '...rrrrll.....', '..rrrrrrll....',
	'..rrrkkkkl....', '..rrkkekek....', '..Rrkkkkkk....', '..RRrrrrr.....', '.RRrrccccs....',
	'.RRrrcccccs...', '.RRrrggggg....', 'RRRrrccccc....', 'RRRr.cccc.....'
];
const PIERNAS = [
	['...cc.cc......', '...bb.bb......', '...bbbbbb.....'],
	['..cc...cc.....', '.bb.....bb....', '.bb.....bbb...'],
	['....ccc.......', '....bbb.......', '....bbbb......']
];
const OLMO = [
	'..z........z..', '..zGGGGGGGGz..', '...GGGGGGGG...', '..GGHHHHHHGG..', '..GkkkkekekG..', '..Gssssssss...', '..qzzzzzzzz...',
	'.vvzzzzzzzvv..', 'vvvvzzzzzvvvv.', 'vVvvvzzzvvvvs.', 'vVvvvvvvvvvss.', 'sVVvggggggvv..', 's.VvvvvvvvV...', '...vvvvvvv....'
];
const IRIA = [
	'.......uu.....', '......uuu.....', '.....uuuu.....', '....uuuuu.....', '...uuggguu....', '.uuuuuuuuuuu..', 'UUUUUUUUUUUUU.',
	'...zssksk.....', '...zzssss.....', '..zzuuuuu.....', '..zUuuuuuus...', '..zUuugguu....', '...Uuuuuuu....', '..UUuuuuuuu...'
];
const TIZO = [
	'...a....a.....', '...aa..aa.....', '...aaaaaaa....', '..aaaaaaaa....', '..aaakaaaka...', '..aaakaazkz...', '..Aaaazzzz....',
	'...rrrrrrr....', 'rrrrrrrrr.....', '.r.kkccccs....', 'a..kkcccccs...', 'aa.kkggggg....', 'aaakkcccc.....', '.za.kcccc.....'
];
// Cuadros del héroe: 0 quieto, 1 paso, 2 junto, 3 el otro paso, 4 ojos cerrados.
const animar = ([quieto, paso, junto]: string[][], cerrar: (f: string) => string) => [
	quieto, paso, junto,
	[...paso.slice(0, -3), '...cc..cc.....', '..bb....bb....', '..bbb...bbb...'],
	quieto.map((f, i) => (i > 3 && i < 9 ? cerrar(f) : f))
];
const vestir = (torso: string[], cerrar: (f: string) => string) => animar(PIERNAS.map((p) => [...torso, ...p]), cerrar);
const VERA = [
	[...TORSO, 'RR...cc.cc....', '.....bb.bb....', '.....bbbbbb...'],
	[...TORSO, 'RR..cc...cc...', '...bb.....bb..', '...bb.....bbb.'],
	[...TORSO, '.RR...ccc.....', '......bbb.....', '......bbbb....']
];
const MURMULLO = [
	[
		'..p......p..', '..pp....pp..', '..pppppppp..', '.ppppppppPp.', '.ppyyppyypp.', 'pppyyppyyppp',
		'pppppppppppP', 'ppPmmmmmPppP', '.pPmwmwmPpP.', '.pppppppPPP.', '..pp.pp.pp..'
	],
	[
		'............', '..p......p..', '..pppppppp..', '.ppppppppPp.', 'pppyyppyyppp', 'pppyyppyyppP',
		'pppppppppppP', 'ppPmmmmmPppP', 'ppPmwmwmPpPP', '.pppppppPPP.', '.pp..pp..pp.'
	]
];
const ZARPA = [
	[
		'............t.t.', 't..........tttt.', 'tt........ttytt.', '.tt.tttttttttttt', '..ttttttttttTww.',
		'...tttttttttT...', '...tTTttTTtt....', '...tt.t..t.tt...', '..tt..t..t..t...', '..w...w..w..w...'
	],
	[
		'............t.t.', '...........tttt.', 't.........ttytt.', 'ttt.tttttttttttt', '..ttttttttttTww.',
		'...tttttttttT...', '...tTTttTTtt....', '....tt....tt....', '.....tt..tt.....', '......w..w......'
	]
];
const MOLE_A = [
	'.......hhhh.............', '.....hhnnnnhh...........', '....hnnnnnnnnhhhh.......', '...hnnnnnnnnnnnnnh......',
	'..hnnnnnnnnnnnnnnnh.....', '..nnnnnnnnnnnnnnnnnh....', '.nnnnnnnnnnoonnnoonn....', '.nnnnnnnnnnoonnnoonnn...',
	'nnnnnnnnnnnnnnnnnnnnn...', 'nnnnNnnnnnNkkkkkkNnnnn..', 'nnnNNnnnnnNkwkkwkNnnnn..', 'nnnNNnnnnnnNNNNNNnnnnn..',
	'nnnNNnnnnnnnnnnnnnNnnnn.', 'nnnN.nnnnnnnnnnnnnNNnnn.', 'nnnN.NnnnnnnnnnnnN.Nnnn.', 'nnnn.NNnnnnnnnnnNN.nnnn.',
	'.nnn..NNNNNNNNNNN..nnn..', '......nnnnn.nnnnn.......', '......nnnn...nnnn.......', '.....NNNNN..NNNNN.......'
];
const MOLE = [MOLE_A, [...MOLE_A.slice(0, 17), '.....nnnnn...nnnnn......', '.....nnnn....nnnnn......', '....NNNNN.....NNNNN.....']];

// Los simétricos se escriben por la mitad izquierda.
const espejo = (m: string[]) => m.map((f) => f + [...f].reverse().join(''));
const agachado = (m: string[]) => [m[0].replace(/[^.]/g, '.'), ...m.slice(0, -2), m[m.length - 1]];
const doble = (m: string[]) => { const e = espejo(m); return [e, agachado(e)]; };
const ESCUPIDOR = doble(['...vvv', '..vvvv', '.vvyyv', '.vvyyv', 'vvvvvv', 'vvvvkk', 'vVvkoo', 'vVvvkk', '.VVvvv', '..VVVV', '.VV.VV']);
const SALTARIN = doble(['..t...', '..tt..', '..tttt', '.ttyyt', '.ttttt', 'tttmmm', 'tTtttt', 'T.tttt', 'TT.ttT', 'T...T.', 'TT..TT']);
const HINCHADO = doble(['.....g', '....gg', '..oooo', '.ooooo', 'ooyyoo', 'ooyyoo', 'oooooo', 'oOokkk', 'oOokwk', '.OOooo', '..OOOO', '...O..']);
const ESCUDERO = doble(['...HHH', '..HGGG', '..GGGG', '..Gkkk', '..Gkyk', '..Hkkk', '.pHHHH', '.ppppp', '.Ppppp', '..PPPP', '..kk..']);
const POLILLA = [
	espejo(['h.....', 'hhh..k', 'hhhh.k', 'hohhkk', 'hhhhzz', '.hhhzz', '..hhkk', '.hh.kk', '.h...k']),
	espejo(['......', '....hk', '...hhk', '..hhkk', '..hozz', '..hhzz', '..hhkk', '...hkk', '.....k'])
];
const LLAMADOR = doble(['.....U', '....UU', '...UUU', '..UUUU', '..Ukkk', '..Ukyk', '.UUkkk', '.UuuUU', 'UUuuuU', 'Uuuuuu', 'Uuuuuu', '.uuuuu', 'UuUuUu']);
const SOMBRA = doble(['...SSS', '..SSSS', '.SSSSS', '.SSwwS', '.SSwwS', 'SSSSSS', 'SSSSSS', 'SSSSSS', '.SSSSS', '..SS.S', '...S..']);
const REY = doble([
	'.......g.....g', '.......gg...gg', '..p....ggg.ggg', '..pp...ggggggg', '..pppp.gogggog', '..pppppppppppp', '.ppppppppppppp',
	'.ppppyyyyppppp', 'ppppyyyyyypppp', 'ppppyykkyypppp', 'ppppyykkyypppp', 'pppppyyyyppppp', 'pppppppppppppp', 'ppPppppppppppp',
	'ppPpmmmmmmmmmm', 'ppPpmwmmwmmwmm', 'ppPpmwmmwmmwmm', 'pPPppmmmmmmmmm', '.PPpppppmmmmmm', '.PPPpppppppppp', '..PPPPPppppppp',
	'..PPPPPPPPPPPP', '...PPP..PPP...'
]);
const MADRE = doble([
	'..t...........', '..tt..........', '..ttt.........', '..tttt......tt', '..tttttttttttt', '...ttttttttttt', '..tttttttttttt',
	'..ttyyyttttttt', '..tttyyytttttt', '..ttttyytttttt', '..tttttttthhhh', '.Tttttttthhhhh', '.TTttttthhhkkk', 'TTTttttthhhkkk',
	'TTTTttttwhhhhh', 'TTTTTtttwmmmmm', 'TTTTTTttwmwmmw', 'TTTTTTTttmmmmm', '.TTTTTTTtttttt', '.tttTTTTTTTTTT', '.tttt..TTTTTTT',
	'.wwww...ttt...', '........www...'
]);
const FARERO = doble([
	'..........HHHH', '.........HHHHH', '.........GGGGG', '........Gkkkkk', '........Gkkooo', '........Gkkooo', '........Gkkkkk',
	'.......GGGGGGG', '......SSSSSSSS', '....SSSSSSSSSS', '...SSSSSSSSSSS', '..SSSScSSSSSSS', '..SSScccSSSSgg', '.SSSScccSSSSgg',
	'.SSS.ccccSSSSS', '.ss..cccccSSSS', '.....cccccSSSS', '....ccccccSSSS', '....ccccccSSSS', '...cccccccSSSS', '...cc.ccc.SSS.'
]);

export interface Figura {
	ancho: number;
	alto: number;
	/** Por cuadro: mirando a la derecha y a la izquierda, normal y en blanco (al recibir un golpe). */
	cuadros: { normal: [HTMLCanvasElement, HTMLCanvasElement]; blanco: [HTMLCanvasElement, HTMLCanvasElement] }[];
}

export function lienzo(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
	const c = document.createElement('canvas');
	c.width = ancho;
	c.height = alto;
	return [c, c.getContext('2d')!];
}

function pintar(filas: string[], blanco: boolean, alReves: boolean): HTMLCanvasElement {
	const an = filas[0].length, al = filas.length;
	const [c, x] = lienzo(an + 2, al + 2);
	const lleno = (i: number, j: number) => (filas[j]?.[i] ?? '.') !== '.';
	for (let j = -1; j <= al; j++) {
		for (let i = -1; i <= an; i++) {
			if (lleno(i, j)) x.fillStyle = blanco ? '#fffbe8' : COLOR[filas[j][i]];
			else if (lleno(i - 1, j) || lleno(i + 1, j) || lleno(i, j - 1) || lleno(i, j + 1)) x.fillStyle = BORDE;
			else continue;
			x.fillRect((alReves ? an - 1 - i : i) + 1, j + 1, 1, 1);
		}
	}
	return c;
}

function figura(cuadros: string[][]): Figura {
	return {
		ancho: cuadros[0][0].length + 2,
		alto: cuadros[0].length + 2,
		cuadros: cuadros.map((f) => ({
			normal: [pintar(f, false, false), pintar(f, false, true)],
			blanco: [pintar(f, true, false), pintar(f, true, true)]
		}))
	};
}

const PLANOS: Record<Especie | `h-${Personaje}`, string[][]> = {
	'h-brasa': animar(VERA, (f) => f.replaceAll('e', 'k')), 'h-mole': vestir(OLMO, (f) => f.replaceAll('e', 'k')),
	'h-bruja': vestir(IRIA, (f) => f.replaceAll('k', 's')), 'h-zorro': vestir(TIZO, (f) => f.replace(/k(?=a)|k$/g, 'a')),
	murmullo: MURMULLO, zarpa: ZARPA, mole: MOLE, escupidor: ESCUPIDOR, saltarin: SALTARIN, hinchado: HINCHADO, escudero: ESCUDERO,
	polilla: POLILLA, llamador: LLAMADOR, sombra: SOMBRA, rey: REY, madre: MADRE, farero: FARERO
};
const listas = new Map<string, Figura>();
/** Cada figura se pinta la primera vez que hace falta. */
export function figuraDe(k: keyof typeof PLANOS): Figura {
	let f = listas.get(k);
	if (!f) listas.set(k, (f = figura(PLANOS[k])));
	return f;
}

// Letras de 3 × 5 para los números de daño.
const GLIFOS: Record<string, string[]> = Object.fromEntries(
	Object.entries({
		0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###', 2: '###|..#|###|#..|###', 3: '###|..#|.##|..#|###',
		4: '#.#|#.#|###|..#|..#', 5: '###|#..|###|..#|###', 6: '###|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.',
		8: '###|#.#|###|#.#|###', 9: '###|#.#|###|..#|###', '.': '...|...|...|...|.#.', '-': '...|...|###|...|...',
		K: '#.#|#.#|##.|#.#|#.#', M: '#.#|###|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', T: '###|.#.|.#.|.#.|.#.',
		Q: '###|#.#|#.#|###|..#', A: '.#.|#.#|###|#.#|#.#', I: '###|.#.|.#.|.#.|###', S: '###|#..|###|..#|###',
		R: '##.|#.#|##.|#.#|#.#', X: '#.#|#.#|.#.|#.#|#.#', P: '###|#.#|###|#..|#..', O: '###|#.#|#.#|#.#|###', C: '###|#..|#..|#..|###',
		N: '##.|#.#|#.#|#.#|#.#', D: '##.|#.#|#.#|#.#|##.', E: '###|#..|##.|#..|###'
	}).map(([k, v]) => [k, v.split('|')])
);

/** Texto diminuto con borde, centrado en (x, y). */
export function numero(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, color: string, tam = 1) {
	const t = texto.toUpperCase();
	const x0 = Math.round(x - (t.length * 4 * tam) / 2);
	const y0 = Math.round(y);
	for (const [tinta, orla] of [[BORDE, 1], [color, 0]] as const) {
		ctx.fillStyle = tinta;
		for (let n = 0; n < t.length; n++) {
			const g = GLIFOS[t[n]];
			if (!g) continue;
			for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
				if (g[j][i] === '#') ctx.fillRect(x0 + (n * 4 + i) * tam - orla, y0 + j * tam - orla, tam + orla * 2, tam + orla * 2);
			}
		}
	}
}
