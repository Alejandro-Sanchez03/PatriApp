/* Animaciones, ilustraciones, explicaciones (ⓘ) y confeti. */
'use strict';

/* ───────── Ilustraciones (SVG propios, toman los colores del tema) ─────────
   Clases: i-a acento, i-a2 acento claro, i-p panel, i-m apagado, i-t trazo, i-o oro. Constantes: sin datos del usuario. */
const ILUSTRACIONES = {
  ticket: '<ellipse class="i-m" cx="100" cy="128" rx="58" ry="6" opacity=".25"/><path class="i-p i-t" d="M62 18h76v104l-9.5-7-9.5 7-9.5-7-9.5 7-9.5-7-9.5 7-9.5-7-9.5 7z"/><rect class="i-m" x="74" y="34" width="40" height="7" rx="3.5" opacity=".5"/><rect class="i-m" x="74" y="50" width="52" height="5" rx="2.5" opacity=".3"/><rect class="i-m" x="74" y="62" width="44" height="5" rx="2.5" opacity=".3"/><rect class="i-m" x="74" y="74" width="48" height="5" rx="2.5" opacity=".3"/><rect class="i-a" x="74" y="92" width="52" height="9" rx="4.5"/><circle class="i-a2 flota" cx="150" cy="34" r="14"/><path class="i-t-b" d="M144 34h12M150 28v12"/>',
  buscar: '<ellipse class="i-m" cx="100" cy="128" rx="50" ry="6" opacity=".25"/><circle class="i-p i-t" cx="90" cy="64" r="34"/><circle class="i-a2" cx="90" cy="64" r="22" opacity=".35"/><path class="i-t-g" d="M114 88l26 26"/><path class="i-t-b" d="M80 56q10-10 20 0" opacity=".8"/><circle class="i-a flota" cx="150" cy="30" r="5"/><circle class="i-o flota d2" cx="42" cy="38" r="4"/>',
  grafico: '<ellipse class="i-m" cx="100" cy="128" rx="62" ry="6" opacity=".25"/><rect class="i-p i-t" x="36" y="20" width="128" height="96" rx="14"/><rect class="i-m" x="54" y="84" width="14" height="20" rx="4" opacity=".45"/><rect class="i-m" x="78" y="70" width="14" height="34" rx="4" opacity=".55"/><rect class="i-a2" x="102" y="58" width="14" height="46" rx="4"/><rect class="i-a" x="126" y="40" width="14" height="64" rx="4"/><path class="i-t-a dibuja" d="M50 74l26-14 22 6 40-30"/><circle class="i-o flota" cx="160" cy="24" r="11"/><path class="i-t-b" d="M156 24h8M160 20v8" opacity=".9"/>',
  nomina: '<ellipse class="i-m" cx="100" cy="128" rx="60" ry="6" opacity=".25"/><rect class="i-p i-t" x="40" y="42" width="120" height="78" rx="12"/><path class="i-t" d="M42 46l58 40 58-40" fill="none"/><rect class="i-a2 sube" x="68" y="14" width="64" height="44" rx="8"/><text class="i-txt" x="100" y="44" text-anchor="middle">€</text>',
  hucha: '<ellipse class="i-m" cx="100" cy="128" rx="56" ry="6" opacity=".25"/><path class="i-a2" d="M48 78c0-26 22-44 52-44 18 0 30 6 38 14l14-6v20l8 4v18l-12 4c-4 8-10 14-18 18v14h-16v-8c-8 2-18 2-26 0v8H72v-14c-14-6-24-16-24-28z"/><circle class="i-fg" cx="126" cy="66" r="4"/><rect class="i-a" x="88" y="40" width="24" height="5" rx="2.5"/><circle class="i-o cae" cx="100" cy="18" r="10"/><path class="i-t-b cae" d="M96 18h8"/>',
  escudo: '<ellipse class="i-m" cx="100" cy="128" rx="44" ry="6" opacity=".25"/><path class="i-a2" d="M100 14l44 16v30c0 30-18 52-44 62-26-10-44-32-44-62V30z"/><path class="i-a" d="M100 26l32 12v22c0 22-13 39-32 47z" opacity=".7"/><path class="i-t-b dibuja" d="M82 66l12 12 24-26"/>',
  meta: '<ellipse class="i-m" cx="100" cy="128" rx="66" ry="6" opacity=".25"/><path class="i-m" d="M30 122l46-62 22 28 18-22 54 56z" opacity=".5"/><path class="i-a2" d="M76 60l22 28 18-22 54 56H30z" opacity=".55"/><path class="i-t" d="M116 66V20" /><path class="i-o ondea" d="M116 20h32l-8 10 8 10h-32z"/><circle class="i-a flota" cx="44" cy="40" r="6"/>',
  ok: '<ellipse class="i-m" cx="100" cy="128" rx="40" ry="6" opacity=".25"/><circle class="i-a2" cx="100" cy="66" r="44"/><circle class="i-a" cx="100" cy="66" r="32" opacity=".8"/><path class="i-t-b dibuja" d="M84 66l11 11 22-24"/><circle class="i-o flota" cx="152" cy="34" r="5"/><circle class="i-a flota d2" cx="46" cy="96" r="4"/>',
  trofeo: '<ellipse class="i-m" cx="100" cy="128" rx="44" ry="6" opacity=".25"/><path class="i-o" d="M70 20h60v26c0 18-13 32-30 32S70 64 70 46z"/><path class="i-t" d="M70 30H54c0 16 8 24 18 26M130 30h16c0 16-8 24-18 26" fill="none"/><rect class="i-o" x="92" y="76" width="16" height="22" opacity=".8"/><rect class="i-p i-t" x="72" y="98" width="56" height="18" rx="5"/><path class="i-t-b" d="M90 40l7 7 14-14" opacity=".9"/><circle class="i-a flota" cx="40" cy="30" r="5"/><circle class="i-a2 flota d2" cx="160" cy="44" r="6"/>',
  movil: '<ellipse class="i-m" cx="100" cy="128" rx="46" ry="6" opacity=".25"/><rect class="i-p i-t" x="70" y="12" width="60" height="110" rx="14"/><rect class="i-m" x="90" y="18" width="20" height="5" rx="2.5" opacity=".5"/><rect class="i-a2" x="80" y="40" width="40" height="26" rx="6"/><path class="i-t-a onda" d="M140 52q10 14 0 28M150 44q16 22 0 44"/><rect class="i-a" x="80" y="90" width="40" height="8" rx="4"/>',
  calendario: '<ellipse class="i-m" cx="100" cy="128" rx="56" ry="6" opacity=".25"/><rect class="i-p i-t" x="46" y="24" width="108" height="94" rx="14"/><rect class="i-a" x="46" y="24" width="108" height="24" rx="12"/><rect class="i-a" x="46" y="36" width="108" height="12"/><g class="i-m" opacity=".45"><rect x="62" y="62" width="14" height="12" rx="3"/><rect x="84" y="62" width="14" height="12" rx="3"/><rect x="106" y="62" width="14" height="12" rx="3"/><rect x="62" y="84" width="14" height="12" rx="3"/><rect x="106" y="84" width="14" height="12" rx="3"/></g><rect class="i-a2 late" x="84" y="84" width="14" height="12" rx="3"/><path class="i-t-a" d="M128 92a14 14 0 1 1 0 .1" fill="none"/>',
  reloj: '<ellipse class="i-m" cx="100" cy="128" rx="42" ry="6" opacity=".25"/><circle class="i-p i-t" cx="100" cy="66" r="46"/><circle class="i-a2" cx="100" cy="66" r="36" opacity=".35"/><path class="i-t-g gira" d="M100 66V40"/><path class="i-t-g" d="M100 66l18 10"/><circle class="i-a" cx="100" cy="66" r="5"/>'
};

function ilustracion(nombre, clase) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 140');
  svg.setAttribute('class', 'ilustracion' + (clase ? ' ' + clase : ''));
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ILUSTRACIONES[nombre] || ILUSTRACIONES.ticket;
  return svg;
}

/* Estado vacío con ilustración, título, texto y una acción opcional. */
function vacio(ilu, titulo, texto, accion) {
  return h('div', {class: 'vacio'},
    ilustracion(ilu),
    titulo ? h('p', {class: 'vacio-tit'}, titulo) : null,
    texto ? h('p', {class: 'vacio-txt'}, texto) : null,
    accion ? (accion.href
      ? h('a', {class: 'btn pri', href: accion.href}, accion.texto)
      : h('button', {class: 'btn pri', type: 'button', onclick: accion.onclick}, accion.texto)) : null);
}

/* ───────── Explicaciones (ⓘ) ───────── */

const EXPLICACIONES = {
  patrimonio: ['grafico', 'Patrimonio neto', ['Es todo lo que tienes: la suma de todas tus cuentas, tu dinero en efectivo y tus inversiones.', 'La línea del gráfico muestra cómo ha cambiado. Desliza el dedo por ella para ver cada fecha.']],
  disponible: ['ticket', 'Dinero disponible', ['Lo que puedes gastar sin tocar tus ahorros: tu cuenta corriente y el efectivo.', 'Baja solo cuando apuntas un gasto y sube cuando cobras o te devuelven dinero.']],
  invertido: ['grafico', 'Invertido y ahorrado', ['Tu dinero trabajando: la cartera de fondos y la cuenta remunerada.', 'No cuenta el dinero del día a día ni el fondo de emergencia.']],
  colchon: ['escudo', 'Colchón', ['Cuántos meses podrías vivir con tu fondo de emergencia y tu cuenta remunerada si dejaras de cobrar.', 'Se calcula con tus gastos previstos. Lo recomendable es tener entre 3 y 6 meses.']],
  fire: ['meta', 'Libertad financiera (FIRE)', ['Es el dinero invertido que necesitas para vivir de sus rendimientos sin trabajar.', 'Con la regla del 4 %: si gastas 1.000 € al mes (12.000 € al año), necesitas unos 300.000 €. La barra muestra cuánto llevas.']],
  tasa: ['hucha', 'Tasa de ahorro', ['Qué parte de lo que entra cada mes consigues guardar: (ingresos − gastos) ÷ ingresos.', 'Por encima del 20 % es un buen ritmo; por encima del 40 %, excelente.']],
  devuelto: ['ok', 'Bizum y devoluciones', ['Dinero que te devuelven: la parte de una cena que pagaste tú, una devolución de una compra…', 'No resta de tus gastos (así sabes lo que pagaste de verdad), pero sí cuenta como dinero que entra.']],
  nomina: ['nomina', 'El reparto de la nómina', ['En tu cuenta corriente se quedan los gastos del mes siguiente más un margen (o dices tú cuánto quieres ahorrar).', 'Lo que sobra va primero a completar tu colchón en la cuenta remunerada; cuando ya cubre los meses que quieres, va un 20 % a la cuenta remunerada y un 80 % a invertir (ajustable). Se cambia en Ajustes → Reglas.']]
};

function explicar(clave) {
  const e = EXPLICACIONES[clave];
  if (!e) return;
  const [ilu, titulo, textos] = e;
  const dlg = document.getElementById('dialogo');
  const form = document.getElementById('dialogo-form');
  dlg.onclose = null;
  form.replaceChildren(
    h('div', {class: 'asa', 'aria-hidden': 'true'}),
    ilustracion(ilu, 'grande'),
    h('h3', null, titulo),
    ...textos.map((t) => h('p', {class: 'hoja-texto'}, t)),
    h('button', {class: 'btn pri ancho', type: 'button', onclick: () => dlg.close()}, 'Entendido'));
  form.onsubmit = (ev) => ev.preventDefault();
  abrirHoja();
}

function botonInfo(clave) {
  return h('button', {class: 'info', type: 'button', 'aria-label': 'Qué es', onclick: (ev) => { ev.preventDefault(); ev.stopPropagation(); explicar(clave); }}, icono('info'));
}

/* ───────── Animaciones ───────── */

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Las cifras grandes cuentan hasta su valor al entrar en una pantalla. */
function animarCifras(raiz) {
  if (sinMovimiento()) return;
  raiz.querySelectorAll('.heroe-num').forEach((el) => {
    if (el.id === 'heroe-num') return;   // la de Inicio ya se anima aparte
    const texto = el.textContent.trim();
    const m = texto.match(/^(−|-)?([\d.]+)(,(\d{1,2}))?\s?€$/);
    if (!m) return;
    const valor = Number(m[2].replace(/\./g, '') + (m[4] ? '.' + m[4] : '')) * (m[1] ? -1 : 1);
    const fmt = m[4] ? eur2 : eur0;
    animarNumero(el, valor, (v) => fmt.format(v));
  });
}

/* Confeti para celebrar (repartir la nómina, el resumen del año…). */
function celebrar() {
  if (sinMovimiento()) return;
  const capa = h('div', {class: 'confeti', 'aria-hidden': 'true'});
  const colores = [css('--accent'), '#22d3ee', '#fbbf24', '#f472b6', '#a78bfa', css('--oro') || '#e8c983'];
  for (let i = 0; i < 46; i++) {
    const p = h('span');
    p.style.cssText = `left:${Math.random() * 100}%;background:${colores[i % colores.length]};` +
      `--dx:${(Math.random() - .5) * 160}px;--rot:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * .25}s;` +
      `animation-duration:${1.6 + Math.random() * 1.2}s;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px;border-radius:${Math.random() > .5 ? '50%' : '2px'}`;
    capa.append(p);
  }
  document.body.append(capa);
  setTimeout(() => capa.remove(), 3200);
}

/* El icono de la pestaña da un saltito al tocarla. */
document.addEventListener('click', (ev) => {
  const a = ev.target.closest && ev.target.closest('.tabs a');
  if (!a || sinMovimiento()) return;
  a.classList.remove('salta'); void a.offsetWidth; a.classList.add('salta');
});
