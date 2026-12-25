// Pixel art escrito como texto: cada letra es un color. El contorno oscuro se agrega solo.
import type { Especie } from '../nucleo/simulacion';

const COLOR: Record<string, string> = {
	r: '#e8573a', R: '#a93535', l: '#ff8f5e', k: '#2a1a2c', e: '#fff3c4',
	c: '#3d5a80', g: '#e0b04c', b: '#6b4a3a', s: '#e9b48c',
	p: '#a65d97', P: '#7a4079', m: '#3a1838', w: '#f4efdc', y: '#d8f26b',
	t: '#6f9fb0', T: '#4b7488', n: '#8d8f6b', N: '#65694f', h: '#b7b88c', o: '#ff7a4a'
};
const BORDE = '#10191f';

const TORSO = [
	'......rr......', '.....rrr......', '....rrrl......', '...rrrrll.....', '..rrrrrrll....',
	'..rrrkkkkl....', '..rrkkekek....', '..Rrkkkkkk....', '..RRrrrrr.....', '.RRrrccccs....',
	'.RRrrcccccs...', '.RRrrggggg....', 'RRRrrccccc....', 'RRRr.cccc.....'
];
const HEROE = [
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

export const crearFiguras = (): Record<Especie | 'heroe', Figura> => ({
	heroe: figura(HEROE),
	murmullo: figura(MURMULLO),
	zarpa: figura(ZARPA),
	mole: figura(MOLE)
});

// Letras de 3 × 5 para los números de daño.
const GLIFOS: Record<string, string[]> = Object.fromEntries(
	Object.entries({
		0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###', 2: '###|..#|###|#..|###', 3: '###|..#|.##|..#|###',
		4: '#.#|#.#|###|..#|..#', 5: '###|#..|###|..#|###', 6: '###|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.',
		8: '###|#.#|###|#.#|###', 9: '###|#.#|###|..#|###', '.': '...|...|...|...|.#.', '-': '...|...|###|...|...',
		K: '#.#|#.#|##.|#.#|#.#', M: '#.#|###|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', T: '###|.#.|.#.|.#.|.#.',
		Q: '###|#.#|#.#|###|..#', A: '.#.|#.#|###|#.#|#.#', I: '###|.#.|.#.|.#.|###', S: '###|#..|###|..#|###',
		X: '#.#|#.#|.#.|#.#|#.#', P: '###|#.#|###|#..|#..', O: '###|#.#|#.#|#.#|###', C: '###|#..|#..|#..|###',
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
