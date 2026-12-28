<script lang="ts">
	// Precio, reembolsos, términos y privacidad. Se convierten a HTML al compilar (vite.config.ts), así
	// abren al instante y se leen sin JavaScript. Si cambia lo que el juego guarda o envía, cambia aquí.
	let { pagina }: { pagina: 'precio' | 'reembolsos' | 'terminos' | 'privacidad' } = $props();
	const CORREO = 'hola@ninidev20.dev';
	/** La venta está en pausa: al abrirla, `false` aquí y quitar `pronto` en el catálogo de ninidev20.dev. */
	const PRONTO: boolean = true;
	const FECHA = $derived(pagina === 'reembolsos' ? { es: '26 de diciembre de 2026', en: 'December 26, 2026' } : { es: '28 de diciembre de 2026', en: 'December 28, 2026' });
	type Texto = { titulo: string; partes: [string, string[]][] };
	const NOMBRES = { precio: 'Precio', reembolsos: 'Reembolsos', terminos: 'Términos', privacidad: 'Privacidad' };
	const NAMES = { precio: 'Pricing', reembolsos: 'Refunds', terminos: 'Terms', privacidad: 'Privacy' };
	const ES: Record<typeof pagina, Texto> = {
		precio: { titulo: 'Un pago y es tuyo', partes: [
			['Demo gratis', ['Diez olas con el Humano, a solas y sin registrarte.', 'Tu partida se guarda, y si compras sigues desde ahí.']],
			[PRONTO ? 'Juego completo: muy pronto' : 'Juego completo: 4.99 USD', [PRONTO ? 'Todavía no se puede comprar. Será un solo pago de 4.99 USD, sin suscripción. Puede sumarse el impuesto de tu país, y lo verás antes de pagar.' : 'Un solo pago. No es una suscripción. Puede sumarse el impuesto de tu país, y lo ves antes de pagar.', 'Olas sin límite, con las seis zonas, los ocho jefes y el final.', 'Las ocho razas, que se desbloquean jugando.', 'Partidas de dos con un amigo por enlace.', 'Las mejoras que reciba el juego, sin pagar otra vez.']],
			['Cómo se entrega', ['Noctara se juega en el navegador, en computadora o teléfono. La compra queda en tu cuenta NiniDev20. Se entra con Google, con GitHub o con un PIN que te llega al correo. Al volver de pagar, el juego ya está completo.', `También recibes un recibo por correo. Guárdalo: si ya no puedes entrar a tu cuenta, escribe a ${CORREO} con él y pasamos la compra a otra.`, 'Dentro del juego no se vende nada: ni monedas, ni ventajas, ni premios al azar.']],
			['Hoy', [PRONTO ? 'La venta abre muy pronto y la demo ya se juega gratis. Si ya lo compraste, tu juego sigue completo y puedes pedir tu reembolso como siempre.' : 'La venta está abierta. El juego sigue en desarrollo: lo que compras es lo que ya se puede jugar, y las mejoras que lleguen después van incluidas.']]
		] },
		reembolsos: { titulo: 'Reembolsos', partes: [
			['Tienes 14 días', ['Si Noctara no te gustó, te devolvemos todo lo que pagaste durante los 14 días siguientes a la compra. No tienes que explicar por qué.', `Escribe a ${CORREO} con el correo que usaste al pagar, o responde al recibo.`]],
			['Qué pasa después', ['El dinero vuelve al mismo medio de pago. El tiempo que tarda en verse depende de tu banco.', 'El juego completo se cierra en tu cuenta y puedes seguir con la demo.']],
			['Después de 14 días', ['Si el juego no te funciona por un fallo nuestro, escríbenos igual. Los derechos que te dé la ley de tu país se mantienen siempre.']]
		] },
		terminos: { titulo: 'Términos', partes: [
			['Quién vende', [`Noctara es un juego de Ricardo Sanjur, desarrollador individual en Panamá, publicado con el nombre NiniDev20. Contacto: ${CORREO}.`, 'El cobro lo hace una empresa de pagos que actúa como vendedor registrado: ella cobra, calcula los impuestos y emite el recibo. Su nombre aparece al pagar.']],
			['Qué compras', ['Acceso personal al juego completo, en tu cuenta y desde cualquiera de tus equipos. Una compra vive en una sola cuenta.', 'El código de Noctara es abierto, bajo la licencia AGPL-3.0-or-later. Comprar no te quita ninguno de los derechos que da esa licencia.']],
			['Edad', ['Noctara es para público general y no está dirigido a niños. Quien paga debe tener al menos 16 años. Si todavía eres menor de edad donde vives, pide que compre tu madre, tu padre o tu tutor.']],
			['Cómo jugar en paz', ['No uses el servicio para atacarlo, saturarlo o molestar a otras personas. Podemos bloquear a quien lo haga.']],
			['Lo que puede cambiar', ['El juego sigue en desarrollo: habrá ajustes, y puede fallar o estar fuera de línea algún rato.', 'Sin cuenta, tu progreso vive solo en tu navegador: si borras sus datos, se pierde y no podemos recuperarlo.', 'Si cambiamos estos términos, cambiará la fecha de arriba. Los cambios no te quitan lo que ya compraste.']],
			['Responsabilidad', ['Hasta donde la ley lo permita, nuestra responsabilidad se limita a lo que pagaste por el juego. Se aplica la ley de Panamá, sin quitarte la protección que te dé la de tu país.', 'Los reembolsos están en su propia página.']]
		] },
		privacidad: { titulo: 'Privacidad', partes: [
			['Lo corto', ['La cuenta es opcional para jugar y necesaria solo para comprar. No hay anuncios ni rastreo. No vendemos datos. Contamos totales anónimos, y puedes salirte.']],
			['Lo que contamos', ['Cuántos navegadores llegan a cada paso: abrir el juego, volver otro día, empezar, pasar ciertas olas, jugar con un amigo, tocar «Comprar» o tener el juego comprado. También en qué olas terminan las partidas, y si fue en teléfono o en computadora.', 'Son sumas por día. No guardamos tu dirección IP, tu país ni un número que te identifique, y no usamos cookies para contar. Para no contarte dos veces, tu propio navegador recuerda qué pasos ya sumó.', 'Para salirte, elige «No contarme» en Ajustes. Si tu navegador pide que no te rastreen, no te contamos.']],
			['Lo que se queda en tu equipo', ['Tu partida, tus marcas y tus ajustes se guardan en el almacenamiento de tu navegador. Se borran cuando borras los datos del sitio.']],
			['Si creas una cuenta', ['Guardamos tu correo, el apodo que pongas, los juegos que compres y el número o la clave de su pago, tus partidas y tus logros. Si entras con Google o GitHub, ellos nos dicen tu correo, tu nombre y un número que te identifica allá. No usamos contraseñas. El PIN te lo manda Resend, que recibe tu correo para eso.', 'Una cookie recuerda que entraste, hasta 180 días. Puedes borrar la cuenta tú mismo en ninidev20.dev/cuenta, y con ella se borra lo anterior.']],
			['Al abrir la página', ['Cloudflare entrega el juego y Google Fonts entrega las letras. Como cualquier servidor, ambos reciben tu dirección IP y datos básicos del navegador.']],
			['Al jugar con un amigo', ['Los dos navegadores se conectan directo entre sí, así que la dirección IP de cada uno queda visible para el otro. Invita solo a gente de confianza.', 'Nuestro servidor, en Cloudflare, los presenta y no guarda la partida.']],
			['Al comprar', ['La empresa de pagos recibe tus datos de pago y los trata según su propia política. Nosotros no vemos tu tarjeta. Sí podemos ver tu correo, tu país y la compra, para ayudarte y llevar cuentas.', 'Nuestro servidor confirma con esa empresa tu compra y si fue reembolsada.']],
			['Menores', ['Noctara no está dirigido a menores de 13 años y no les pide datos a sabiendas.']],
			['Tus derechos', [`Para ver, corregir o borrar lo que tengamos de ti, escribe a ${CORREO}. Si nos escribes, guardamos el mensaje mientras haga falta para responderte.`]]
		] }
	};
	const EN: Record<typeof pagina, Texto> = {
		precio: { titulo: 'Pay once, keep it', partes: [
			['Free demo', ['Ten waves as the Human, solo, with no sign-up.', 'Your run is saved, and if you buy you continue from there.']],
			[PRONTO ? 'Full game: coming soon' : 'Full game: 4.99 USD', [PRONTO ? 'It is not on sale yet. It will be a one-time payment of 4.99 USD, not a subscription. Your local tax may be added, and you will see it before paying.' : 'One-time payment. Not a subscription. Your local tax may be added, and you see it before paying.', 'Unlimited waves, with all six zones, eight bosses and the ending.', 'All eight races, unlocked by playing.', 'Two-player games with a friend through a link.', 'Improvements made to the game, at no extra cost.']],
			['Delivery', ['Noctara is a browser game for computers and phones. The purchase stays in your NiniDev20 account, which you enter with Google, GitHub or a PIN sent to your email. When you return from paying, the full game is ready.', `You also receive a receipt by email. Keep it: if you can no longer enter your account, write to ${CORREO} with it and we will move the purchase to another one.`, 'Nothing is sold inside the game: no currency, no advantages, no random rewards.']],
			['Today', [PRONTO ? 'Sales open soon, and the demo is already free to play. If you already bought it, your game stays complete and you can ask for a refund as usual.' : 'Sales are open. The game is still in development: you are buying what can be played now, and later improvements are included.']]
		] },
		reembolsos: { titulo: 'Refunds', partes: [
			['You have 14 days', ['If you did not enjoy Noctara, we refund everything you paid within 14 days of purchase. No reason needed.', `Write to ${CORREO} from the email you used to pay, or reply to your receipt.`]],
			['What happens next', ['The money returns to the same payment method. How long it takes to appear depends on your bank.', 'The full game is removed from your account and you can keep playing the demo.']],
			['After 14 days', ['If the game does not work because of a fault on our side, write to us anyway. Your rights under local law always apply.']]
		] },
		terminos: { titulo: 'Terms', partes: [
			['Who sells it', [`Noctara is a game by Ricardo Sanjur, an individual developer in Panama, published under the name NiniDev20. Contact: ${CORREO}.`, 'Payments are handled by a payment company acting as merchant of record: it charges you, calculates tax and issues the receipt. Its name is shown at checkout.']],
			['What you buy', ['Personal access to the full game, in your account and on any of your devices. A purchase lives in one account.', 'Noctara’s code is open source under AGPL-3.0-or-later. Buying does not remove any right that license gives you.']],
			['Age', ['Noctara is made for a general audience and is not directed at children. The person paying must be at least 16 years old. If you are still a minor where you live, have a parent or guardian buy it.']],
			['Fair play', ['Do not use the service to attack it, overload it or harass others. We may block anyone who does.']],
			['What may change', ['The game is in development: it will be adjusted, and it may fail or be offline at times.', 'Without an account, your progress lives only in your browser: if you clear its data, it is lost and we cannot recover it.', 'If these terms change, the date above will change. Changes do not take away what you already bought.']],
			['Liability', ['As far as the law allows, our liability is limited to what you paid for the game. Panamanian law applies, without removing the protection your own country gives you.', 'Refunds have their own page.']]
		] },
		privacidad: { titulo: 'Privacy', partes: [
			['In short', ['An account is optional to play and only needed to buy. No ads, no tracking. We do not sell data. We count anonymous totals, and you can opt out.']],
			['What we count', ['How many browsers reach each step: opening the game, returning another day, starting, passing certain waves, playing with a friend, pressing “Buy” or owning the game. Also the waves where runs end, and whether it was a phone or a computer.', 'These are daily sums. We do not store your IP address, your country or any number that identifies you, and we use no cookies for counting. To avoid counting you twice, your own browser remembers which steps it already added.', 'To opt out, choose “No contarme” in Ajustes (settings). If your browser asks not to be tracked, we do not count you.']],
			['What stays on your device', ['Your run, records and settings are kept in your browser’s storage. They are removed when you clear the site’s data.']],
			['If you create an account', ['We store your email, the nickname you choose, the games you buy and their payment number or key, your runs and your achievements. If you enter with Google or GitHub, they tell us your email, your name and a number that identifies you there. We use no passwords. The PIN is sent by Resend, which receives your email for that purpose.', 'A cookie remembers that you signed in, for up to 180 days. You can delete the account yourself at ninidev20.dev/cuenta, which deletes all of the above.']],
			['When you open the page', ['Cloudflare delivers the game and Google Fonts delivers the typefaces. Like any server, both receive your IP address and basic browser details.']],
			['When you play with a friend', ['Both browsers connect directly, so each player’s IP address is visible to the other. Only invite people you trust.', 'Our server, on Cloudflare, introduces them and does not store the match.']],
			['When you buy', ['The payment company receives your payment details and handles them under its own policy. We never see your card. We can see your email, country and purchase, to help you and keep accounts.', 'Our server confirms with that company your purchase and whether it was refunded.']],
			['Minors', ['Noctara is not directed at children under 13 and does not knowingly ask them for data.']],
			['Your rights', [`To see, correct or delete what we hold about you, write to ${CORREO}. If you write to us, we keep the message for as long as needed to help you.`]]
		] }
	};
	const orden = Object.keys(NOMBRES) as (typeof pagina)[];
</script>

<svelte:head>
	<title>{NOMBRES[pagina]} · Noctara</title>
</svelte:head>

{#snippet texto(t: Texto, idioma: 'es' | 'en')}
	<article lang={idioma} id={idioma}>
		<h1>{t.titulo}</h1>
		<p class="fecha">{idioma === 'es' ? 'Vigente desde el' : 'In effect since'} {FECHA[idioma]}. <a href="#{idioma === 'es' ? 'en' : 'es'}">{idioma === 'es' ? 'Read in English' : 'Leer en español'}</a></p>
		{#each t.partes as [titulo, parrafos] (titulo)}
			<h2>{titulo}</h2>
			{#each parrafos as p (p)}<p>{p}</p>{/each}
		{/each}
	</article>
{/snippet}

<div class="pagina">
	<nav aria-label="Páginas">
		<a class="marca" href="./">Noctara</a>
		{#each orden as o (o)}<a href="{o}.html" aria-current={o === pagina ? 'page' : undefined}>{NOMBRES[o]}<small lang="en">{NAMES[o]}</small></a>{/each}
	</nav>
	{@render texto(ES[pagina], 'es')}
	{@render texto(EN[pagina], 'en')}
</div>

<style>
	.pagina { max-width: 720px; margin: 0 auto; padding: 20px 18px 72px; }
	nav { display: flex; flex-wrap: wrap; gap: 4px 20px; align-items: center; }
	nav a { display: inline-grid; align-content: center; min-height: 44px; line-height: 1.25; color: var(--hueso); }
	nav a[aria-current] { color: var(--oro); }
	nav small { font-size: 14px; color: #b9cbc4; }
	nav .marca { font: 700 28px var(--pixel); text-decoration: none; margin-inline-end: auto; }
	article { padding-top: 44px; }
	article + article { margin-top: 56px; border-top: 3px solid #29494d; }
	h1 { font-size: clamp(38px, 9vw, 56px); line-height: 1; margin: 0 0 12px; text-wrap: balance; }
	h2 { font-size: 26px; margin: 32px 0 8px; }
	p + p { margin-top: 10px; }
	p { overflow-wrap: anywhere; }
	.fecha { color: #b9cbc4; }
	@media (max-width: 480px) { nav .marca { flex-basis: 100%; } }
</style>
