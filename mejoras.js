/* Recurrentes, resumen mensual, avisos, impuestos, bienvenida e historial de versiones. */
'use strict';

/* ───────────────────────── Gastos recurrentes ───────────────────────── */

const mesAnterior = (ym) => { let [y, m] = ym.split('-').map(Number); m -= 1; if (m < 1) { m = 12; y -= 1; } return y + '-' + String(m).padStart(2, '0'); };
const diasDelMes = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
const fechaRecurrente = (r, ym) => ym + '-' + String(Math.min(Math.max(1, Math.round(r.dia) || 1), diasDelMes(ym))).padStart(2, '0');

/* Un recurrente nuevo empieza en su próxima fecha: este mes si su día aún no ha llegado, si no el siguiente. */
function primerMesRecurrente(r) {
  const mes = hoy().slice(0, 7);
  return fechaRecurrente(r, mes) > hoy() ? mesAnterior(mes) : mes;
}

/* Apunta los recurrentes que tocan hasta hoy. Devuelve cuántos ha apuntado. */
function aplicarRecurrentes() {
  const mesHoy = hoy().slice(0, 7);
  let n = 0;
  for (const r of state.recurrentes) {
    if (!r.activo || !(r.importe > 0)) continue;
    let m = r.ultimo ? mesSiguiente(r.ultimo) : mesHoy;
    let vueltas = 0;
    while (m <= mesHoy && vueltas++ < 24) {
      const fecha = fechaRecurrente(r, m);
      if (fecha > hoy()) break;
      const ya = state.gastos.some((g) => String(g.fecha).slice(0, 7) === m && Math.abs(g.importe - r.importe) < 0.005 &&
        (g.concepto === r.concepto || g.categoria === r.categoria));
      if (!ya) { const g = {id: newId(), fecha, concepto: r.concepto, categoria: r.categoria, importe: r.importe, cuenta: cuentaPorDefecto()}; descontarGasto(g); state.gastos.push(g); n++; }
      r.ultimo = m;
      m = mesSiguiente(m);
    }
  }
  return n;
}

function vistaRecurrentes() {
  const total = sum(state.recurrentes.filter((r) => r.activo), (r) => r.importe);
  return [volver('#gastos', 'Gastos'),
    h('section', {class: 'heroe heroe-peq'},
      h('span', {class: 'heroe-lbl'}, 'Gastos fijos al mes'),
      h('span', {class: 'heroe-num'}, eur2.format(total)),
      h('span', {class: 'heroe-sub'}, state.recurrentes.filter((r) => r.activo).length + ' activos · se apuntan solos el día que toca')),
    tablaEditable('recurrentes', {orden: (a, b) => a.dia - b.dia})];
}

/* ───────────────────────── Resumen del mes y tasa de ahorro ───────────────────────── */

function resumenMes(st, m) {
  const ingresos = sum(st.ingresos.filter((i) => i.mes === m), (i) => i.importe);
  const delMes = st.gastos.filter((g) => String(g.fecha).slice(0, 7) === m);
  const gastos = sum(delMes.filter((g) => g.importe > 0), (g) => g.importe);        // lo que pagaste
  const devuelto = -sum(delMes.filter((g) => g.importe < 0), (g) => g.importe);     // Bizum y devoluciones
  const invertido = sum(st.movimientos.filter((x) => x.mes_nomina === m), (x) => x.importe);
  const ahorro = ingresos + devuelto - gastos;
  return {m, ingresos, gastos, devuelto, invertido, ahorro, tasa: ingresos ? ahorro / ingresos : null};
}
function mesesConMovimiento(st) {
  const set = new Set([hoy().slice(0, 7)]);
  st.ingresos.forEach((i) => i.mes && set.add(i.mes));
  st.gastos.forEach((g) => g.fecha && set.add(String(g.fecha).slice(0, 7)));
  return [...set].filter((m) => m <= hoy().slice(0, 7)).sort();
}

let mesResumenSel = null;
function vistaResumen() {
  const st = state;
  const meses = mesesConMovimiento(st);
  if (!mesResumenSel || !meses.includes(mesResumenSel)) mesResumenSel = [...meses].reverse().find((m) => st.ingresos.some((i) => i.mes === m)) || meses[meses.length - 1];
  const sel = mesResumenSel, i = meses.indexOf(sel);
  const ir = (m) => { mesResumenSel = m; render(); };
  const r = resumenMes(st, sel);
  const ult = meses.slice(-12).map((m) => resumenMes(st, m));
  const max = Math.max(1, ...ult.map((x) => Math.max(x.ingresos, x.gastos)));
  const conTasa = ult.filter((x) => x.tasa != null);
  const media = conTasa.length ? sum(conTasa, (x) => x.ahorro) / sum(conTasa, (x) => x.ingresos) : null;
  return [volver('#gastos', 'Gastos'),
    h('div', {class: 'mes-nav'},
      h('button', {class: 'redondo', type: 'button', 'aria-label': 'Mes anterior', disabled: i <= 0, onclick: () => ir(meses[i - 1])}, icono('atras')),
      h('span', {class: 'mes-nombre'}, mesLargo(sel)),
      h('button', {class: 'redondo', type: 'button', 'aria-label': 'Mes siguiente', disabled: i >= meses.length - 1, onclick: () => ir(meses[i + 1])}, icono('chevron'))),
    h('section', {class: 'heroe heroe-centro'},
      h('span', {class: 'heroe-lbl'}, r.ahorro >= 0 ? 'Has ahorrado' : 'Has gastado de más'),
      h('span', {class: 'heroe-num ' + (r.ahorro >= 0 ? '' : 'bad')}, eur2.format(Math.abs(r.ahorro))),
      r.tasa != null
        ? h('span', {class: 'heroe-sub'}, h('span', {class: 'pill ' + (r.tasa >= 0 ? 'pill-ok' : 'pill-bad')}, 'Tasa de ahorro ' + pct1.format(r.tasa)), botonInfo('tasa'))
        : h('span', {class: 'heroe-sub'}, 'Apunta la nómina de ' + mesNombre(sel) + ' para ver tu tasa de ahorro')),
    h('div', {class: 'kpis'},
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Ingresos'), h('span', {class: 'kpi-num ok'}, eur0.format(r.ingresos))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Gastos'), h('span', {class: 'kpi-num'}, eur0.format(r.gastos))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Invertido'), h('span', {class: 'kpi-num'}, eur0.format(r.invertido)))),
    r.devuelto ? h('p', {class: 'note centro'}, 'Además te han devuelto ', h('b', {class: 'ok'}, eur0.format(r.devuelto)), ' (Bizum y devoluciones), que cuentan como dinero que entra.') : null,
    (() => {
      const otros = st.ingresos.filter((x) => x.mes === sel && !esNomina(x));
      if (!otros.length) return null;
      return h('section', {class: 'card'},
        h('div', {class: 'card-cab'}, h('h2', null, 'Dinero que te han dado'), h('span', {class: 'num-m ok'}, '+' + eur0.format(sum(otros, (x) => x.importe)))),
        h('ul', {class: 'lista'}, otros.map((x) => h('li', null, h('button', {class: 'fila', type: 'button', onclick: () => editRow('ingresos', x.id)},
          h('span', {class: 'avatar sm', style: '--c:#76e78e'}, icono('billete')),
          h('span', {class: 'fila-txt'}, h('span', null, x.concepto || 'Ingreso'), h('span', {class: 'e'}, x.fecha ? fechaCorta(x.fecha) : mesNombre(x.mes))),
          h('span', {class: 'fila-imp ok'}, '+' + eur2.format(x.importe)))))));
    })(),
    h('section', {class: 'card'},
      h('div', {class: 'card-cab'}, h('h2', null, 'Mes a mes'), media != null ? h('span', {class: 'sub'}, 'Media ' + pct0.format(media)) : null),
      h('div', {class: 'leyenda'}, h('span', null, h('span', {class: 'dot', style: 'background:var(--accent)'}), 'Ingresos'), h('span', null, h('span', {class: 'dot', style: 'background:var(--muted-bar)'}), 'Gastos')),
      h('div', {class: 'columnas dobles'}, ult.map((x) => h('button', {class: 'columna' + (x.m === sel ? ' activa' : ''), type: 'button', onclick: () => ir(x.m), 'aria-label': mesLargo(x.m)},
        h('span', {class: 'col-num ' + (x.tasa == null ? '' : x.tasa >= 0 ? 'ok' : 'bad')}, x.tasa == null ? '—' : pct0.format(x.tasa)),
        h('span', {class: 'col-par'},
          h('span', {class: 'b-ing', style: `height:${Math.max(2, x.ingresos / max * 100)}%`}),
          h('span', {class: 'b-gas', style: `height:${Math.max(2, Math.max(0, x.gastos) / max * 100)}%`})),
        h('span', {class: 'col-mes'}, mesNombre(x.m).slice(0, 3))))),
      h('p', {class: 'note'}, 'Tasa de ahorro = (ingresos − gastos) / ingresos del mes. Por encima del 20 % es un buen ritmo.')),
    h('a', {class: 'aviso-fila', href: '#nominas'}, icono('documento'), 'Nóminas y transferencias', icono('chevron', 'chev')),
    h('a', {class: 'aviso-fila', href: '#anual', onclick: () => { anioSel = sel.slice(0, 4); }}, icono('reloj'), 'Ver el resumen de ' + sel.slice(0, 4), icono('chevron', 'chev'))];
}

function tarjetaAhorro() {
  const meses = mesesConMovimiento(state).filter((m) => state.ingresos.some((i) => i.mes === m));
  if (!meses.length) return null;
  const r = resumenMes(state, meses[meses.length - 1]);
  const ult = meses.slice(-6).map((m) => resumenMes(state, m));
  return h('a', {class: 'card card-enlace', href: '#resumen'},
    h('div', {class: 'card-cab'}, h('h2', null, 'Ahorro de ' + mesNombre(r.m)), icono('chevron', 'chev')),
    h('div', {class: 'fila-sep'},
      h('span', {class: 'num-m ' + (r.ahorro >= 0 ? '' : 'bad')}, eur2.format(r.ahorro)),
      h('span', {class: 'pill ' + (r.tasa >= 0 ? 'pill-ok' : 'pill-bad')}, pct1.format(r.tasa))),
    ult.length > 1 ? h('div', {class: 'mini-barras'}, ult.map((x) => h('span', {class: x.tasa >= 0 ? '' : 'neg', style: `height:${Math.max(8, Math.min(100, Math.abs(x.tasa) * 200))}%`, title: mesNombre(x.m) + ' ' + pct0.format(x.tasa)}))) : null,
    h('span', {class: 'sub'}, 'Ingresos ' + eur0.format(r.ingresos) + ' · gastos ' + eur0.format(r.gastos)));
}

/* ───────────────────────── Avisos ───────────────────────── */

function calcAvisos() {
  const st = state, out = [];
  const mesHoy = hoy().slice(0, 7);
  const gm = calcGastosMes(st, mesHoy);
  for (const r of gm.rows) {
    if (r.previsto > 0 && r.neto >= r.previsto * 0.9) {
      out.push({ico: estiloCategoria(r.concepto).ico, color: r.neto > r.previsto ? '#ff7a7a' : '#f5b14c', href: '#gastos',
        texto: r.neto > r.previsto ? 'Te has pasado en ' + r.concepto : 'Llevas el ' + pct0.format(r.neto / r.previsto) + ' de ' + r.concepto,
        detalle: eur0.format(r.neto) + ' de ' + eur0.format(r.previsto) + (r.devuelto ? ' (ya restado lo devuelto)' : '')});
    }
  }
  const hist = st.historial.map((x) => x.fecha).sort();
  const ultimaFoto = hist[hist.length - 1];
  const dias = (f) => Math.floor((Date.now() - toDate(f).getTime()) / 864e5);
  if (st.saldos.length && (!ultimaFoto || dias(ultimaFoto) > 30)) {
    out.push({ico: 'saldos', color: '#94a3b8', href: '#saldos', texto: 'Actualiza tus saldos', detalle: ultimaFoto ? 'Hace ' + dias(ultimaFoto) + ' días de la última vez' : 'Aún no los has guardado'});
  }
  if (st.config.carteraEstimadaDesde && dias(st.config.carteraEstimadaDesde) > 25) {
    out.push({ico: 'inversion', color: '#76e78e', href: '#ajustar-cartera', texto: 'Ajusta la cartera con MyInvestor', detalle: 'Estimada desde el ' + fechaCorta(st.config.carteraEstimadaDesde)});
  }
  const rep = calcReparto(st, calcMesGastos(st));
  if (rep && !rep.cerrada && sum(rep.rows.filter((x) => !x.otra), (x) => x.pendiente) > 0) {
    out.push({ico: 'documento', color: '#7aa2ff', href: '#nominas', texto: 'Tienes la nómina de ' + mesNombre(rep.nomina) + ' sin repartir', detalle: 'Te falta mover ' + eur0.format(sum(rep.rows.filter((x) => !x.otra), (x) => x.pendiente))});
  }
  return out;
}
function tarjetaAvisos() {
  const avisos = calcAvisos();
  if (!avisos.length) return null;
  return h('section', {class: 'card avisos'},
    h('h2', null, 'Avisos'),
    h('ul', {class: 'lista'}, avisos.slice(0, 4).map((a) => h('li', null, h('a', {class: 'fila', href: a.href},
      h('span', {class: 'avatar sm', style: '--c:' + a.color}, icono(a.ico)),
      h('span', {class: 'fila-txt'}, h('span', null, a.texto), h('span', {class: 'e'}, a.detalle)),
      icono('chevron', 'chev'))))));
}

/* ───────────────────────── Impuestos si vendieras ───────────────────────── */

/* IRPF de la base del ahorro (tramos estatales + autonómicos según la normativa de 2025). */
const TRAMOS_AHORRO = [[6000, 0.19], [50000, 0.21], [200000, 0.23], [300000, 0.27], [Infinity, 0.30]];
function irpfAhorro(base) {
  let resto = Math.max(0, base), anterior = 0, total = 0;
  for (const [hasta, tipo] of TRAMOS_AHORRO) {
    const tramo = Math.min(resto, hasta - anterior);
    total += tramo * tipo; resto -= tramo; anterior = hasta;
    if (resto <= 0) break;
  }
  return total;
}
function tarjetaImpuestos(res) {
  if (!state.cartera.length) return null;
  const ganancia = res.ganancia, impuesto = irpfAhorro(ganancia);
  return h('section', {class: 'card'},
    h('h2', null, 'Si vendieras hoy'),
    h('div', {class: 'kpis dentro'},
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Ganancia'), h('span', {class: 'kpi-num ' + (ganancia >= 0 ? 'ok' : 'bad')}, signed(ganancia))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'IRPF aprox.'), h('span', {class: 'kpi-num'}, eur0.format(impuesto))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Te quedaría'), h('span', {class: 'kpi-num'}, eur0.format(res.fondos - impuesto)))),
    h('p', {class: 'note'}, 'Solo pagas al vender y por la ganancia, con los tramos del ahorro (19 % hasta 6.000 €, 21 % hasta 50.000 €…). Los traspasos entre fondos no tributan. Es una estimación: no tiene en cuenta otras ganancias o pérdidas del año.'));
}

/* ───────────────────────── Bienvenida para cuentas nuevas ───────────────────────── */

const PLANTILLAS_CUENTAS = [
  ['Cuenta corriente', 'Liquidez', 'Banco donde cobras la nómina', true],
  ['Cuenta remunerada', 'Cuenta remunerada', 'Trade Republic, Revolut…', false],
  ['Fondo de emergencia', 'Fondo de emergencia', 'Dinero apartado para imprevistos', false],
  ['Cartera de fondos', 'Inversión', 'MyInvestor, Indexa…', false],
  ['Efectivo en casa', 'Efectivo', '', false]
];
function vistaBienvenida() {
  const filas = PLANTILLAS_CUENTAS.map(([cuenta, grupo, ayuda, marcada]) => ({cuenta, grupo,
    chk: h('input', {type: 'checkbox', checked: marcada, 'aria-label': 'Tengo ' + cuenta}),
    entidad: h('input', {type: 'text', placeholder: ayuda || 'Entidad (opcional)', autocomplete: 'off', 'aria-label': 'Entidad de ' + cuenta}),
    saldo: h('input', {type: 'number', step: '0.01', inputmode: 'decimal', placeholder: '0', 'aria-label': 'Saldo de ' + cuenta})}));
  const nombre = h('input', {type: 'text', id: 'b-nombre', value: state.config.nombre || '', autocomplete: 'given-name'});
  const nomina = h('input', {type: 'number', step: '0.01', inputmode: 'decimal', id: 'b-nomina', placeholder: 'Ej. 1500'});
  const gasto = h('input', {type: 'number', step: '0.01', inputmode: 'decimal', id: 'b-gasto', placeholder: 'Ej. 1000'});
  filas.forEach((f) => f.saldo.addEventListener('input', () => { if (f.saldo.value) f.chk.checked = true; }));
  const form = h('form', {class: 'form'},
    h('h3', {class: 'paso'}, h('span', null, '1'), 'Tus cuentas'),
    h('ul', {class: 'lista'}, filas.map((f) => h('li', {class: 'bienv-cuenta'},
      h('label', {class: 'chk'}, f.chk, h('span', null, h('b', null, f.cuenta))),
      h('div', {class: 'row'}, f.entidad, h('span', {class: 'input-euro'}, f.saldo, '€'))))),
    h('h3', {class: 'paso'}, h('span', null, '2'), 'Tu nómina y tus gastos'),
    h('div', {class: 'row'},
      h('label', {class: 'f', for: 'b-nombre'}, 'Tu nombre', nombre),
      h('label', {class: 'f', for: 'b-nomina'}, 'Nómina al mes (€)', nomina),
      h('label', {class: 'f', for: 'b-gasto'}, 'Gastas al mes, más o menos (€)', gasto)),
    h('button', {class: 'btn pri ancho', type: 'submit'}, 'Empezar'));
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    for (const f of filas) {
      if (!f.chk.checked) continue;
      state.saldos.push({id: newId(), cuenta: f.cuenta, entidad: f.entidad.value.trim(), grupo: f.grupo, saldo: coerce({t: 'money'}, f.saldo.value)});
    }
    if (!state.saldos.length) return toast('Marca al menos una cuenta');
    state.config.nombre = nombre.value.trim();
    const n = coerce({t: 'money'}, nomina.value), g = coerce({t: 'money'}, gasto.value), mes = hoy().slice(0, 7);
    if (n > 0) state.ingresos.push({id: newId(), mes, concepto: 'Nómina', importe: n, cerrada: false});
    if (g > 0) for (const m of [mes, mesSiguiente(mes)]) state.presupuesto.push({id: newId(), mes: m, concepto: 'Gastos del mes', cantidad: 1, unidad: 'mes', precio: g, pendiente: false});
    fotoSaldos(hoy());
    save();
    location.hash = '#panel';
    toast('¡Listo! Ya puedes apuntar tus gastos con el botón +');
  });
  return [h('section', {class: 'heroe'},
      h('span', {class: 'heroe-lbl'}, 'Bienvenido a PatriApp'),
      h('span', {class: 'num-m'}, 'Vamos a configurarla en un minuto'),
      h('span', {class: 'heroe-sub'}, 'Marca las cuentas que tienes y escribe lo que hay en cada una. Todo se puede cambiar después.')),
    h('section', {class: 'card'}, form)];
}

/* ───────────────────────── Historial de versiones ───────────────────────── */

const COPIAS_KEY = 'patrimonio-copias';
/* Copia diaria en el propio dispositivo (últimos 7 días), además del historial en la nube. */
function guardarCopiaLocal() {
  try {
    const copias = JSON.parse(localStorage.getItem(COPIAS_KEY) || '[]');
    if (copias.length && copias[0].fecha === hoy()) return;
    if (!totalFilas(state)) return;
    copias.unshift({fecha: hoy(), creado: new Date().toISOString(), state});
    localStorage.setItem(COPIAS_KEY, JSON.stringify(copias.slice(0, 7)));
  } catch (e) { /* sin espacio: no pasa nada */ }
}
function copiasLocales() {
  try { return JSON.parse(localStorage.getItem(COPIAS_KEY) || '[]'); } catch (e) { return []; }
}

let versionesNube = null;   // null = sin cargar; {error} o {lista}
async function cargarVersiones() {
  if (!(typeof CONFIGURADO !== 'undefined' && CONFIGURADO && usuario)) { versionesNube = {lista: []}; return; }
  try {
    const {data, error} = await sb.from('datos_versiones').select('id, creado').eq('user_id', usuario.id).order('creado', {ascending: false}).limit(60);
    versionesNube = error ? {error: /does not exist|relation|schema cache|404/i.test(error.message || '') ? 'falta' : 'red'} : {lista: data || []};
  } catch (e) {
    versionesNube = {error: 'red'};
  }
  if (location.hash === '#versiones') render();
}
function resumenDatos(st) {
  const s = normalize(st);
  return eur0.format(sum(s.saldos, (r) => r.saldo)) + ' · ' + s.gastos.length + ' gastos';
}
async function restaurar(contenido, cuando) {
  const actual = resumenDatos(state), antes = resumenDatos(contenido);
  if (!(await confirmar('Ahora: ' + actual + '\nEntonces: ' + antes, {titulo: '¿Volver a como estaba el ' + cuando + '?', aceptar: 'Restaurar'}))) return;
  guardarCopiaLocal();
  state = normalize(contenido);
  save();
  location.hash = '#panel';
  toast('Datos restaurados');
}
function vistaVersiones() {
  if (versionesNube === null) { versionesNube = {cargando: true}; cargarVersiones(); }
  const fechaHora = (iso) => new Date(iso).toLocaleString('es-ES', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
  const out = [volver(),
    h('section', {class: 'heroe heroe-peq'},
      h('span', {class: 'heroe-lbl'}, 'Historial de versiones'),
      h('span', {class: 'num-m'}, 'Vuelve atrás si algo sale mal'),
      h('span', {class: 'heroe-sub'}, 'Se guarda una versión de tus datos cada hora que haces cambios. Al restaurar, lo de ahora también queda guardado.'))];
  const nube = versionesNube;
  if (typeof CONFIGURADO !== 'undefined' && CONFIGURADO) {
    out.push(h('section', {class: 'card'},
      h('div', {class: 'card-cab'}, h('h2', null, 'En tu cuenta'), h('button', {class: 'btn-txt', type: 'button', onclick: () => { versionesNube = null; render(); }}, 'Recargar')),
      nube.cargando ? h('div', {class: 'cargando'})
        : nube.error === 'falta' ? h('p', {class: 'empty'}, 'El historial en la nube aún no está activado. Hay que ejecutar una vez supabase/actualizacion-v8.sql en Supabase (te lo explico en el README).')
        : nube.error ? h('p', {class: 'empty'}, 'No se ha podido cargar. ¿Tienes conexión?')
        : nube.lista.length ? h('ul', {class: 'lista'}, nube.lista.map((v) => h('li', null, h('button', {class: 'fila', type: 'button', onclick: async () => {
            let data = null, error = null;
            try { ({data, error} = await sb.from('datos_versiones').select('contenido').eq('id', v.id).single()); } catch (e) { error = e; }
            if (error || !data) return toast('No se ha podido cargar esa versión');
            restaurar(data.contenido, fechaHora(v.creado));
          }},
            h('span', {class: 'avatar sm', style: '--c:#fbbf24'}, icono('reloj')),
            h('span', {class: 'fila-txt'}, h('span', null, fechaHora(v.creado))),
            icono('chevron', 'chev')))))
        : vacio('reloj', 'Todavía no hay versiones', 'Aparecerán cuando hagas cambios.')));
  }
  const locales = copiasLocales();
  out.push(h('section', {class: 'card'},
    h('h2', null, 'En este dispositivo'),
    locales.length ? h('ul', {class: 'lista'}, locales.map((c) => h('li', null, h('button', {class: 'fila', type: 'button', onclick: () => restaurar(c.state, fechaLarga(c.fecha))},
      h('span', {class: 'avatar sm', style: '--c:#94a3b8'}, icono('copia')),
      h('span', {class: 'fila-txt'}, h('span', null, fechaLarga(c.fecha)), h('span', {class: 'e'}, resumenDatos(c.state))),
      icono('chevron', 'chev')))))
      : h('p', {class: 'empty'}, 'Se guarda una copia al día de los últimos 7 días.')));
  return out;
}

/* ───────────────────────── Tutorial de la primera vez ───────────────────────── */

const TUTORIAL_KEY = 'patrimonio-tutorial-visto';
const TUTORIAL_VERSION = '2';   // sube al añadir pasos: quien ya lo vio solo verá las novedades
const PASOS_TUTORIAL = [
  ['inversion', '#76e78e', 'Bienvenido a PatriApp', 'Todo tu dinero en un vistazo: tu patrimonio neto en grande y cómo evoluciona. Desliza el dedo por el gráfico para ver cada fecha.'],
  ['gastos', '#f472b6', 'Apunta tus gastos en un toque', 'Pulsa el botón verde + para añadir un gasto, o importa el Excel de tu banco desde Gastos: la app pone la categoría sola.'],
  ['billete', '#f5f5f7', 'Paga con el móvil y se apunta solo', 'Con Apple Pay, cada pago que hagas con el iPhone o el Apple Watch puede apuntarse automáticamente en PatriApp, con su categoría.', 'Está desactivado: actívalo en Ajustes → Pagos con Apple Pay.'],
  ['repetir', '#22d3ee', 'Los fijos se apuntan solos', 'Alquiler, suscripciones, academia… Añádelos en Gastos → Fijos y cada mes aparecerán sin que hagas nada.'],
  ['hucha', '#fbbf24', 'Tu nómina, bien repartida', 'Cuando cobras, la app te dice cuánto dejar para tus gastos y cuánto mover a ahorro e inversión. Al apuntar la transferencia, el dinero se mueve solo entre tus cuentas.'],
  ['banco', '#7aa2ff', 'Tu cartera, siempre al día', 'Cada lunes se buscan los precios de tus fondos. Cuando quieras, ajústala con los datos reales de tu banco en Inversión.'],
  ['escudo', '#a78bfa', 'Tus datos, seguros', 'Solo tú ves tus datos. Activa Face ID en Ajustes, y si algo sale mal, vuelve atrás desde el Historial de versiones.']
];

function tutorialVisto() {
  try { return localStorage.getItem(TUTORIAL_KEY); } catch (e) { return TUTORIAL_VERSION; }
}
/* Pasos nuevos en cada versión del tutorial (para quien ya vio la anterior). */
const NOVEDADES_TUTORIAL = {'1': ['Paga con el móvil y se apunta solo']};
function mostrarTutorial(forzar) {
  const visto = tutorialVisto();
  if (!forzar && visto === TUTORIAL_VERSION) return;
  if (document.getElementById('tutorial')) return;
  const novedades = !forzar && visto && NOVEDADES_TUTORIAL[visto];
  const pasos = novedades ? PASOS_TUTORIAL.filter((p) => novedades.includes(p[2])) : PASOS_TUTORIAL;
  const cerrar = () => {
    try { localStorage.setItem(TUTORIAL_KEY, TUTORIAL_VERSION); } catch (e) { /* nada */ }
    capa.classList.add('saliendo');
    setTimeout(() => capa.remove(), 250);
    document.body.style.overflow = '';
  };
  const pista = h('div', {class: 'tut-pista'}, pasos.map(([ico, color, titulo, texto, caja]) => h('section', {class: 'tut-paso'},
    novedades ? h('span', {class: 'pill pill-ok'}, 'Novedad') : null,
    h('div', {class: 'tut-dibujo', style: '--c:' + color}, h('span', {class: 'tut-aro'}), h('span', {class: 'tut-icono'}, icono(ico))),
    h('h2', null, titulo),
    h('p', null, texto),
    caja ? h('div', {class: 'tut-caja'}, icono('ajustes'), h('span', null, caja)) : null)));
  const puntos = h('div', {class: 'tut-puntos', hidden: pasos.length < 2}, pasos.map((_, i) => h('span', {class: i === 0 ? 'activo' : ''})));
  const siguiente = h('button', {class: 'btn pri ancho', type: 'button'}, 'Siguiente');
  const saltar = h('button', {class: 'btn-txt tut-saltar', type: 'button', onclick: cerrar}, 'Saltar');
  const actual = () => Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
  const pintar = () => {
    const i = actual();
    [...puntos.children].forEach((p, j) => p.classList.toggle('activo', j === i));
    const ultimo = i >= pasos.length - 1;
    siguiente.textContent = ultimo ? (novedades ? 'Entendido' : 'Empezar') : 'Siguiente';
    saltar.style.visibility = ultimo ? 'hidden' : 'visible';
  };
  pista.addEventListener('scroll', () => requestAnimationFrame(pintar), {passive: true});
  siguiente.addEventListener('click', () => {
    const i = actual();
    if (i >= pasos.length - 1) return cerrar();
    pista.scrollTo({left: (i + 1) * pista.clientWidth, behavior: 'smooth'});
  });
  const capa = h('div', {id: 'tutorial', class: 'tutorial', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tutorial de PatriApp'},
    h('div', {class: 'tut-cab'}, h('img', {src: 'icon-192.png', alt: '', width: '34', height: '34'}), saltar),
    pista,
    h('div', {class: 'tut-pie'}, puntos, siguiente));
  document.body.append(capa);
  document.body.style.overflow = 'hidden';
  pintar();
  setTimeout(() => siguiente.focus(), 50);
}

/* ───────────────────────── Pagos con Apple Pay (Atajos del iPhone) ───────────────────────── */

const ATAJO_KEY = 'patrimonio-atajo';   // código del atajo guardado en este dispositivo para poder volver a copiarlo
const nubeActiva = () => typeof CONFIGURADO !== 'undefined' && CONFIGURADO && usuario;
const urlAtajo = () => String((window.PATRIMONIO_CONFIG || {}).supabaseUrl || '').replace(/\/$/, '') + '/rest/v1/rpc/apuntar_pago';
const claveAtajo = () => String((window.PATRIMONIO_CONFIG || {}).supabaseAnonKey || '');

function codigoAtajo() {
  try { const c = JSON.parse(localStorage.getItem(ATAJO_KEY)); return c && usuario && c.uid === usuario.id ? c.token : null; } catch (e) { return null; }
}

/* Recoge los pagos que ha enviado el atajo y los apunta como gastos. */
let recogiendoPagos = false;
async function recogerPagos() {
  if (!state.config.applePay || !nubeActiva() || recogiendoPagos) return 0;
  recogiendoPagos = true;
  try {
    const {data, error} = await sb.from('pagos_pendientes').select('id, importe_texto, comercio, tarjeta, creado').eq('user_id', usuario.id).order('creado', {ascending: true}).limit(200);
    if (error || !data || !data.length) return 0;
    const hechos = new Set(state.config.pagosProcesados || []);
    const mapa = aprenderCategorias();
    let n = 0, prueba = false, sinImporte = 0;
    for (const p of data) {
      if (hechos.has(p.id)) continue;
      hechos.add(p.id);
      if (p.comercio === 'PRUEBA PATRIAPP') { prueba = true; continue; }
      const importe = Math.abs(leerImporte(p.importe_texto));
      state.config.applePayUltimo = {creado: p.creado, importe: p.importe_texto || '', comercio: p.comercio || '', ok: importe > 0};
      if (!(importe > 0)) { sinImporte++; continue; }
      const fecha = new Date(p.creado);
      const concepto = (p.comercio || '').trim() || 'Pago con Apple Pay';
      const g = {id: newId(), fecha: fecha.getFullYear() + '-' + String(fecha.getMonth() + 1).padStart(2, '0') + '-' + String(fecha.getDate()).padStart(2, '0'),
        concepto, categoria: sugerirCategoria(concepto, mapa), importe: round2(importe), cuenta: cuentaPorDefecto()};
      descontarGasto(g);
      state.gastos.push(g);
      n++;
    }
    state.config.pagosProcesados = [...hechos].slice(-300);
    save();
    try { await sb.from('pagos_pendientes').delete().in('id', data.map((p) => p.id)); } catch (e) { /* se reintentará; ya están marcados */ }
    if (sinImporte) { render(); toast('Ha llegado un pago sin importe: revisa la variable «Importe» del atajo'); }
    else if (n) { render(); toast(n === 1 ? 'Se ha añadido 1 pago con Apple Pay' : 'Se han añadido ' + n + ' pagos con Apple Pay'); }
    else if (prueba) toast('¡El atajo funciona! Ya puedes pagar con Apple Pay');
    if (location.hash === '#applepay') render();
    return n;
  } catch (e) {
    return 0;
  } finally {
    recogiendoPagos = false;
  }
}

/* Estado del atajo según el servidor (actualización 10). null = sin cargar. */
let infoAtajo = null;
async function cargarInfoAtajo() {
  try {
    const {data, error} = await sb.rpc('info_atajo');
    infoAtajo = error ? {sinServidor: true} : (data || {});
  } catch (e) { infoAtajo = {sinServidor: true}; }
  if (location.hash === '#applepay') render();
}
const cuandoFue = (iso) => {
  const d = new Date(iso), ahora = new Date();
  const hora = d.toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'});
  const dias = Math.floor((new Date(ahora.toDateString()) - new Date(d.toDateString())) / 864e5);
  return dias === 0 ? 'hoy a las ' + hora : dias === 1 ? 'ayer a las ' + hora : d.toLocaleDateString('es-ES', {day: 'numeric', month: 'long'}) + ' a las ' + hora;
};
function tarjetaUltimoPago() {
  const srv = infoAtajo && !infoAtajo.cargando && !infoAtajo.sinServidor && infoAtajo.ultimo_pago ? infoAtajo : null;
  const loc = state.config.applePayUltimo;
  // Lo más reciente entre lo que sabe el servidor y lo que ha recogido la app
  const ult = srv && (!loc || new Date(srv.ultimo_pago) >= new Date(loc.creado))
    ? {creado: srv.ultimo_pago, importe: srv.ultimo_importe || '', comercio: srv.ultimo_comercio || '', ok: leerImporte(srv.ultimo_importe) !== 0 && Number.isFinite(leerImporte(srv.ultimo_importe))}
    : loc;
  if (!ult) {
    return h('section', {class: 'card ultimo-pago'},
      h('span', {class: 'avatar sm', style: '--c:#94a3b8'}, icono('reloj')),
      h('div', {class: 'fila-txt'}, h('span', null, 'Aún no ha llegado ningún pago'), h('span', {class: 'e'}, 'Haz un pago con Apple Pay y vuelve aquí')));
  }
  return h('section', {class: 'card ultimo-pago'},
    h('span', {class: 'avatar sm', style: '--c:' + (ult.ok ? '#76e78e' : '#f5b14c')}, icono(ult.ok ? 'check' : 'reloj')),
    h('div', {class: 'fila-txt'},
      h('span', null, 'Último pago recibido ' + cuandoFue(ult.creado)),
      h('span', {class: 'e'}, ult.ok
        ? [ult.comercio || 'Sin comercio', ' · ', ult.importe].join('')
        : 'Llegó sin importe: en el atajo, el campo «importe» debe tener la variable «Importe»'),
      srv && srv.recibidos ? h('span', {class: 'e'}, srv.recibidos + (srv.recibidos === 1 ? ' pago recibido' : ' pagos recibidos') + ' en total') : null));
}

function botonCopiar(texto, etiqueta) {
  return h('button', {class: 'btn sm', type: 'button', onclick: async () => {
    try { await navigator.clipboard.writeText(texto); toast(etiqueta + ' copiado'); }
    catch (e) { toast('No se pudo copiar: mantén pulsado el texto para copiarlo'); }
  }}, 'Copiar');
}
function datoCopiable(titulo, valor, etiqueta) {
  return h('div', {class: 'dato-copia'},
    h('span', {class: 'lbl'}, titulo),
    h('div', {class: 'dato-fila'}, h('code', null, valor), botonCopiar(valor, etiqueta)));
}

function vistaApplePay() {
  const activo = !!state.config.applePay;
  const out = [volver(),
    h('section', {class: 'heroe heroe-peq'},
      h('div', {class: 'apay-cab'}, h('span', {class: 'avatar', style: '--c:#f5f5f7'}, icono('billete')), h('span', {class: 'pill ' + (activo ? 'pill-ok' : '')}, activo ? 'Activado' : 'Desactivado')),
      h('span', {class: 'num-m'}, 'Pagos con Apple Pay'),
      h('span', {class: 'heroe-sub'}, 'Cada vez que pagues acercando el iPhone o el Apple Watch, el gasto se apunta solo en PatriApp, con su categoría.'))];

  if (!nubeActiva()) {
    out.push(h('section', {class: 'card'}, h('p', {class: 'empty'}, 'Necesitas iniciar sesión con tu cuenta para usar esta función.')));
    return out;
  }

  const activar = async () => {
    let token = null, error = null;
    try { ({data: token, error} = await sb.rpc('crear_token_atajo')); } catch (e) { error = e; }
    if (error || !token) return toast(/function|does not exist|schema cache/i.test(String(error && error.message)) ? 'Falta activar esta función en Supabase (actualización 9)' : 'No se pudo activar. ¿Tienes conexión?');
    try { localStorage.setItem(ATAJO_KEY, JSON.stringify({uid: usuario.id, token})); } catch (e) { /* nada */ }
    state.config.applePay = true;
    save(); render();
    toast('Activado: ahora crea el atajo en tu iPhone');
  };
  const desactivar = async () => {
    if (!(await confirmar('El atajo dejará de funcionar y se borrará tu código. Puedes volver a activarlo cuando quieras.', {titulo: '¿Desactivar Apple Pay?', aceptar: 'Desactivar', peligro: true}))) return;
    try { await sb.rpc('desactivar_atajo'); } catch (e) { /* se desactiva igualmente en la app */ }
    try { localStorage.removeItem(ATAJO_KEY); } catch (e) { /* nada */ }
    state.config.applePay = false;
    save(); render(); toast('Desactivado');
  };

  if (!activo) {
    out.push(h('section', {class: 'card'},
      h('h2', null, 'Cómo funciona'),
      h('ul', {class: 'pasos'},
        h('li', null, 'Al activarlo se crea un ', h('b', null, 'código secreto'), ' solo para ti.'),
        h('li', null, 'Creas una automatización en la app ', h('b', null, 'Atajos'), ' del iPhone (te lo explico paso a paso).'),
        h('li', null, 'Al pagar con Apple Pay, el atajo envía el importe y el comercio a tu cuenta, sin abrir nada.'),
        h('li', null, 'Al abrir PatriApp, los pagos aparecen apuntados con su categoría.')),
      h('p', {class: 'note'}, 'Solo capta pagos con Apple Pay en tiendas. Para la tarjeta física o compras online, usa «Importar del banco»: no se duplican.'),
      h('button', {class: 'btn pri ancho', type: 'button', onclick: activar}, 'Activar')));
    return out;
  }

  if (infoAtajo === null) { infoAtajo = {cargando: true}; cargarInfoAtajo(); }
  out.push(tarjetaUltimoPago());
  const token = codigoAtajo();
  const cuerpo = h('div', {class: 'tabla-json'},
    h('div', null, h('code', null, 'token'), h('span', null, 'Texto → tu código')),
    h('div', null, h('code', null, 'importe'), h('span', null, 'Texto → variable «Importe»')),
    h('div', null, h('code', null, 'comercio'), h('span', null, 'Texto → variable «Comercio»')));
  out.push(h('section', {class: 'card'},
    h('h2', null, 'Crea el atajo en tu iPhone'),
    h('ol', {class: 'pasos numerados'},
      h('li', null, 'Abre la app ', h('b', null, 'Atajos'), ' → pestaña ', h('b', null, 'Automatización'), ' → ', h('b', null, '+'), '.'),
      h('li', null, 'Elige ', h('b', null, 'Transacción'), ' (o «Cartera»). Marca tus tarjetas, deja todas las categorías, elige ', h('b', null, 'Ejecutar inmediatamente'), ' y pulsa ', h('b', null, 'Siguiente'), ' → ', h('b', null, 'Nueva automatización en blanco'), '.'),
      h('li', null, 'Añade la acción ', h('b', null, 'Obtener contenido de URL'), ' y pega la dirección:'),
      h('li', {class: 'sin-num'}, datoCopiable('URL', urlAtajo(), 'URL')),
      h('li', null, 'Toca el ', h('b', null, 'círculo azul ›'), ' que hay junto a la dirección para desplegar más opciones. ', h('b', null, 'Método'), ' → POST.'),
      h('li', null, 'En ', h('b', null, 'Cabeceras'), ' añade ', h('b', null, 'dos'), ' cabeceras. En cada una, la clave va a la izquierda y el valor a la derecha:'),
      h('li', {class: 'sin-num'},
        h('p', {class: 'cab-tit'}, 'Cabecera 1'), datoCopiable('Clave (izquierda)', 'apikey', 'Clave'), datoCopiable('Valor (derecha)', claveAtajo(), 'Valor'),
        h('p', {class: 'cab-tit'}, 'Cabecera 2'), datoCopiable('Clave (izquierda)', 'Content-Type', 'Clave'), datoCopiable('Valor (derecha)', 'application/json', 'Valor')),
      h('li', null, 'En ', h('b', null, 'Cuerpo de la solicitud'), ' elige ', h('b', null, 'JSON'), ' y añade tres campos de tipo Texto:'),
      h('li', {class: 'sin-num'}, cuerpo, token ? datoCopiable('Tu código (token)', token, 'Código') : h('p', {class: 'empty'}, 'El código se creó en otro dispositivo. Pulsa «Cambiar código» para verlo aquí.')),
      h('li', null, 'En ', h('b', null, 'importe'), ' y ', h('b', null, 'comercio'), ' no escribas nada: toca la casilla y, en la barra que sale encima del teclado, elige ', h('b', null, '«Entrada del atajo»'), '. Tócala otra vez y elige ', h('b', null, '«Importe»'), ' (o «Comercio»). Debe quedar una píldora azul. Pulsa ', h('b', null, 'OK'), ' y listo.'),
      h('li', null, h('b', null, 'Opcional:'), ' añade debajo la acción ', h('b', null, 'Mostrar notificación'), ' con la variable «Contenido de la URL». Al pagar verás «ok» si ha llegado.')),
    h('p', {class: 'note'}, 'El código solo sirve para añadir pagos a tu cuenta: no permite leer tus datos. No lo compartas.')));
  out.push(h('section', {class: 'card'},
    h('h2', null, 'Comprobar'),
    h('p', {class: 'note'}, 'Tras tu primer pago con Apple Pay, abre PatriApp: verás el aviso con los pagos añadidos. También puedes probar la conexión ahora:'),
    h('div', {class: 'btns'},
      h('button', {class: 'btn', type: 'button', onclick: async () => {
        if (!token) return toast('Pulsa «Cambiar código» para tenerlo en este dispositivo');
        try {
          const r = await fetch(urlAtajo(), {method: 'POST', headers: {apikey: claveAtajo(), 'Content-Type': 'application/json'}, body: JSON.stringify({token, importe: '0,01 €', comercio: 'PRUEBA PATRIAPP'})});
          if (!r.ok) throw new Error(String(r.status));
          await recogerPagos();
        } catch (e) { toast('La conexión ha fallado (' + e.message + ')'); }
      }}, 'Probar conexión'),
      h('button', {class: 'btn', type: 'button', onclick: async () => { const n = await recogerPagos(); if (!n) toast('No hay pagos nuevos'); }}, 'Buscar pagos ahora'))),
    h('section', {class: 'card'},
      h('div', {class: 'btns'},
        h('button', {class: 'btn', type: 'button', onclick: async () => {
          if (!(await confirmar('El código antiguo dejará de funcionar: tendrás que pegar el nuevo en el atajo.', {titulo: '¿Cambiar el código?', aceptar: 'Cambiar'}))) return;
          activar();
        }}, 'Cambiar código'),
        h('button', {class: 'btn dan', type: 'button', onclick: desactivar}, 'Desactivar'))));
  return out;
}


/* ───────────────────────── Notificaciones ───────────────────────── */

const PREFS_AVISOS = {cartera: true, mensual: true, presupuesto: true, diaCobro: 0, ajuste: true};
let estadoAvisos = null;   // null = sin comprobar; {soportado, permiso, sub, prefs}

const b64aBytes = (t) => { const p = '='.repeat((4 - t.length % 4) % 4); const b = atob((t + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
const bytesAb64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function comprobarAvisos() {
  const soportado = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let sub = null, prefs = {...PREFS_AVISOS, ...(state.config.avisos || {})};
  if (soportado) {
    try {
      const reg = await navigator.serviceWorker.ready;
      sub = await reg.pushManager.getSubscription();
      if (sub && nubeActiva()) {
        const {data} = await sb.from('push_subs').select('prefs').eq('endpoint', sub.endpoint).maybeSingle();
        if (data && data.prefs) prefs = {...prefs, ...data.prefs};
      }
    } catch (e) { /* sin service worker todavía */ }
  }
  estadoAvisos = {soportado, permiso: soportado ? Notification.permission : 'no', sub, prefs};
  if (location.hash === '#notificaciones') render();
}

async function guardarSuscripcion(sub, prefs) {
  const j = sub.toJSON();
  const fila = {endpoint: sub.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, prefs};
  const {error} = await sb.from('push_subs').upsert(fila, {onConflict: 'endpoint'});
  if (error) throw error;
}

async function activarAvisos() {
  const clave = (window.PATRIMONIO_CONFIG || {}).vapidPublicKey;
  if (!clave) return toast('Falta la clave de notificaciones en config.js');
  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') { await comprobarAvisos(); return toast('Sin permiso: actívalo en Ajustes del iPhone → Notificaciones → PatriApp'); }
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64aBytes(clave)});
    const prefs = {...PREFS_AVISOS, ...(state.config.avisos || {})};
    await guardarSuscripcion(sub, prefs);
    state.config.avisos = prefs; save();
    toast('Notificaciones activadas en este dispositivo');
  } catch (e) {
    toast(/push_subs|does not exist|schema cache/i.test(String(e && e.message)) ? 'Falta activar esta función en Supabase (actualización 11)' : 'No se pudieron activar: ' + (e && e.message || e));
  }
  comprobarAvisos();
}

async function desactivarAvisos() {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      try { await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); } catch (e) { /* nada */ }
      await sub.unsubscribe();
    }
  } catch (e) { /* nada */ }
  toast('Notificaciones desactivadas en este dispositivo');
  comprobarAvisos();
}

async function guardarPrefsAvisos(prefs) {
  state.config.avisos = prefs; save();
  if (estadoAvisos && estadoAvisos.sub && nubeActiva()) {
    try { await sb.from('push_subs').update({prefs}).eq('endpoint', estadoAvisos.sub.endpoint); } catch (e) { /* se reintenta al volver */ }
  }
  estadoAvisos = {...estadoAvisos, prefs};
  toast('Guardado');
}

function vistaNotificaciones() {
  if (estadoAvisos === null) { estadoAvisos = {cargando: true}; comprobarAvisos(); }
  const e = estadoAvisos;
  const out = [volver(),
    h('section', {class: 'heroe heroe-peq'},
      h('div', {class: 'apay-cab'}, h('span', {class: 'avatar', style: '--c:#fbbf24'}, icono('campana')),
        e.cargando ? null : h('span', {class: 'pill ' + (e.sub ? 'pill-ok' : '')}, e.sub ? 'Activadas' : 'Desactivadas')),
      h('span', {class: 'num-m'}, 'Notificaciones'),
      h('span', {class: 'heroe-sub'}, 'Avisos en el móvil aunque la app esté cerrada. Se activan en cada dispositivo.'))];
  if (e.cargando) { out.push(h('div', {class: 'cargando'})); return out; }
  if (!nubeActiva()) { out.push(h('section', {class: 'card'}, h('p', {class: 'empty'}, 'Necesitas iniciar sesión con tu cuenta para recibir notificaciones.'))); return out; }
  if (!e.soportado) {
    out.push(h('section', {class: 'card'}, h('p', {class: 'empty'}, 'Este navegador no permite notificaciones. En iPhone funcionan con la app instalada en la pantalla de inicio desde Safari (iOS 16.4 o posterior): ábrela desde su icono.')));
    return out;
  }
  if (!e.sub) {
    out.push(h('section', {class: 'card'},
      e.permiso === 'denied'
        ? h('p', {class: 'note'}, 'Has bloqueado las notificaciones. Actívalas en Ajustes del iPhone → Notificaciones → PatriApp y vuelve aquí.')
        : h('p', {class: 'note'}, 'Al activarlas, el iPhone te pedirá permiso.'),
      h('button', {class: 'btn pri ancho', type: 'button', onclick: activarAvisos}, 'Activar notificaciones')));
  }
  const p = {...PREFS_AVISOS, ...e.prefs};
  const chk = (k, ico, color, titulo, detalle) => {
    const input = h('input', {type: 'checkbox', checked: !!p[k], 'aria-label': titulo});
    input.addEventListener('change', () => guardarPrefsAvisos({...PREFS_AVISOS, ...estadoAvisos.prefs, [k]: input.checked}));
    return h('li', null, h('label', {class: 'fila fila-chk'},
      h('span', {class: 'avatar sm', style: '--c:' + color}, icono(ico)),
      h('span', {class: 'fila-txt'}, h('span', null, titulo), h('span', {class: 'e'}, detalle)),
      input));
  };
  const dia = h('input', {type: 'number', min: '0', max: '31', step: '1', inputmode: 'numeric', value: p.diaCobro ? String(p.diaCobro) : '', placeholder: '—', class: 'input-dia', 'aria-label': 'Día de cobro'});
  dia.addEventListener('change', () => guardarPrefsAvisos({...PREFS_AVISOS, ...estadoAvisos.prefs, diaCobro: Math.max(0, Math.min(31, Math.round(Number(dia.value) || 0)))}));
  out.push(h('h3', {class: 'grupo-tit'}, 'Qué quieres recibir'),
    h('ul', {class: 'grupo'},
      chk('cartera', 'inversion', '#76e78e', 'Tu cartera cada lunes', 'Lo que han ganado o perdido tus fondos al actualizar los precios'),
      chk('mensual', 'reloj', '#7aa2ff', 'Resúmenes y recordatorio', 'El último día de cada mes, cómo ha ido (y el 31 de diciembre, el año); el día 1, aviso para actualizar saldos'),
      chk('presupuesto', 'tarta', '#f472b6', 'Presupuesto', 'Al llegar al 90 % de una categoría y si te pasas'),
      chk('ajuste', 'check', '#22d3ee', 'Cuadrar la cartera', 'El día 5, si hace más de 2 meses que no la ajustas con MyInvestor'),
      h('li', null, h('div', {class: 'fila fila-chk'},
        h('span', {class: 'avatar sm', style: '--c:#fbbf24'}, icono('documento')),
        h('span', {class: 'fila-txt'}, h('span', null, 'Día de cobro'), h('span', {class: 'e'}, '«¿Has cobrado? Apunta la nómina» ese día. Vacío = sin aviso')),
        dia))),
    h('p', {class: 'note'}, 'Las notificaciones las envía GitHub varias veces al día (por la mañana, a mediodía y por la tarde), así que pueden llegar con unas horas de diferencia. «Recibir una notificación real» comprueba que todo el camino funciona: te llega solo a este dispositivo en el próximo envío.'));
  if (e.sub) {
    out.push(h('section', {class: 'card'}, h('div', {class: 'btns'},
      h('button', {class: 'btn', type: 'button', onclick: async () => {
        try {
          const reg = await navigator.serviceWorker.ready;
          await reg.showNotification('PatriApp', {body: 'Así se verán tus avisos.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'prueba'});
        } catch (e) { toast('No se pudo mostrar: revisa el permiso en Ajustes del iPhone → Notificaciones → PatriApp'); }
      }}, 'Probar en este dispositivo'),
      h('button', {class: 'btn pri', type: 'button', onclick: async () => {
        try {
          const prefs = {...PREFS_AVISOS, ...estadoAvisos.prefs, pruebaPedida: new Date().toISOString()};
          const {error} = await sb.from('push_subs').update({prefs}).eq('endpoint', estadoAvisos.sub.endpoint);
          if (error) throw error;
          estadoAvisos = {...estadoAvisos, prefs};
          toast('Pedida: te llegará en el próximo envío (mañana, mediodía o tarde)');
        } catch (err) {
          const msg = (err && (err.message || err.details || err.code)) || String(err);
          console.error('Prueba de notificación', err);
          toast('No se pudo pedir: ' + String(msg).slice(0, 120));
        }
      }}, 'Recibir una notificación real'),
      h('button', {class: 'btn dan', type: 'button', onclick: desactivarAvisos}, 'Desactivar aquí'))));
  }
  return out;
}


/* ───────────────────────── Dinero que te dan (no es gasto ni devolución) ───────────────────────── */

/* Hoja «Me dan dinero»: se apunta como ingreso y se suma al saldo de la cuenta elegida.
   reemplaza = id de un gasto que se convierte (por ejemplo, un Bizum apuntado como «Me devuelven»). */
function nuevoIngresoExtra(inicial = {}, reemplaza = null) {
  const dlg = document.getElementById('dialogo');
  const form = document.getElementById('dialogo-form');
  dlg.onclose = null;
  const cuentas = state.saldos.slice().sort((a, b) => (a.grupo === 'Liquidez' ? -1 : 0) - (b.grupo === 'Liquidez' ? -1 : 0));
  const volverA = (devolucion) => {
    const el = form.elements;
    const datos = {fecha: el.fecha.value, concepto: el.concepto.value, categoria: '', importe: (devolucion ? -1 : 1) * (coerce({t: 'money'}, el.importe.value) || 0) || ''};
    if (reemplaza) editRow('gastos', reemplaza); else editRow('gastos', null, datos);
  };
  form.replaceChildren(...[
    h('div', {class: 'asa', 'aria-hidden': 'true'}),
    h('div', {class: 'hoja-cab'},
      h('button', {class: 'btn-txt', type: 'button', onclick: () => dlg.close()}, 'Cancelar'),
      h('h3', null, reemplaza ? 'Cambiar a ingreso' : 'Me dan dinero'),
      h('button', {class: 'btn-txt fuerte', type: 'submit'}, 'Guardar')),
    h('div', {class: 'segmentos tres', role: 'group', 'aria-label': 'Tipo'},
      h('button', {class: 'seg', type: 'button', onclick: () => volverA(false)}, 'Gasto'),
      h('button', {class: 'seg', type: 'button', onclick: () => volverA(true)}, 'Me devuelven'),
      h('button', {class: 'seg activo ok', type: 'button', 'aria-pressed': 'true'}, 'Me dan dinero')),
    h('div', {class: 'form'}, h('div', {class: 'row'},
      h('label', {class: 'f'}, 'Fecha', h('input', {type: 'date', name: 'fecha', value: inicial.fecha || hoy(), required: true})),
      h('label', {class: 'f'}, 'Concepto', h('input', {type: 'text', name: 'concepto', value: inicial.concepto || '', placeholder: 'Bizum de mamá', required: true, autocomplete: 'off'})),
      h('label', {class: 'f'}, 'Importe que recibes', h('input', {type: 'number', name: 'importe', step: '0.01', inputmode: 'decimal', value: inicial.importe ? String(Math.abs(coerce({t: 'money'}, inicial.importe))) : '', required: true})),
      cuentas.length ? h('label', {class: 'f'}, 'Entra en la cuenta', h('select', {name: 'cuenta'}, cuentas.map((c) => h('option', {value: c.id}, c.cuenta + (c.entidad ? ' · ' + c.entidad : ''))))) : null)),
    cuentas.length ? h('label', {class: 'chk'}, h('input', {type: 'checkbox', name: 'sumar', checked: true}), 'Sumarlo al saldo de esa cuenta') : null,
    h('p', {class: 'note'}, 'Para dinero que te dan y no es una devolución: un Bizum de tu familia, un regalo, algo que vendes… Cuenta como ingreso del mes y no toca tus gastos.')].filter(Boolean));
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const el = form.elements;
    const importe = Math.abs(coerce({t: 'money'}, el.importe.value));
    if (!(importe > 0)) return toast('Pon un importe mayor que 0');
    const fecha = el.fecha.value || hoy(), concepto = el.concepto.value.trim();
    state.ingresos.push({id: newId(), mes: fecha.slice(0, 7), concepto, importe, cerrada: false, tipo: 'otro', fecha});
    if (reemplaza) { const g = state.gastos.find((x) => x.id === reemplaza); if (g) devolverGasto(g); state.gastos = state.gastos.filter((x) => x.id !== reemplaza); }
    let destino = '';
    if (el.cuenta && el.sumar && el.sumar.checked) {
      const c = state.saldos.find((x) => x.id === el.cuenta.value);
      if (c) { c.saldo = round2(c.saldo + importe); destino = ' · sumado a ' + c.cuenta; fotoSaldos(hoy()); }
    }
    save();
    dlg.close();
    render();
    toast((esBizumRecibido(concepto) ? 'Te han hecho un Bizum de ' : 'Has recibido ') + eur2.format(importe) + destino);
  };
  abrirHoja();
}

/* ───────────────────────── Asistente de la nómina: «mete tanto aquí y tanto allí» ───────────────────────── */

/* Gasto previsto del mes siguiente a la nómina: su presupuesto o, si no hay, la media de lo que te costaron los últimos meses. */
function gastoPrevistoTrasNomina(st, nomina) {
  const mes = mesSiguiente(nomina);
  const pres = calcGastosMes(st, mes).previsto;
  if (pres > 0) return {valor: pres, origen: 'tu presupuesto de ' + mesNombre(mes), mes};
  const cerrados = mesesConMovimiento(st).filter((m) => m < hoy().slice(0, 7)).slice(-3).map((m) => calcGastosMes(st, m).neto).filter((v) => v > 0);
  if (cerrados.length) return {valor: Math.round(sum(cerrados, (v) => v) / cerrados.length), origen: 'la media de tus últimos ' + cerrados.length + (cerrados.length === 1 ? ' mes' : ' meses'), mes};
  return {valor: 0, origen: '', mes};
}

/* Reparto con un gasto previsto concreto (misma regla que la tarjeta de Inicio). */
function repartoCon(st, nomina, previsto) {
  const c = st.config;
  const movido = sum(st.movimientos.filter((m) => m.mes_nomina === nomina), (m) => m.importe);
  const corriente = sum(st.saldos.filter((r) => r.grupo === 'Liquidez'), (r) => r.saldo) + movido;
  const sobra = Math.max(0, corriente - previsto - c.margen);
  const {tr, idx, motivo} = partirSobra(st, sobra, previsto);
  return {corriente, sobra, tr, idx, queda: corriente - tr - idx, movido, motivo};
}

let modoAsistente = 'gastos';
function asistenteNomina(nomina) {
  nomina = nomina || ultimaNomina(state);
  if (!nomina) return toast('Primero apunta tu nómina');
  const dlg = document.getElementById('dialogo');
  const form = document.getElementById('dialogo-form');
  dlg.onclose = null;
  const importe = sum(state.ingresos.filter((i) => i.mes === nomina && esNomina(i)), (i) => i.importe);
  const prev = gastoPrevistoTrasNomina(state, nomina);
  const [dTR, dInv] = destinos();
  const corriente = repartoCon(state, nomina, 0).corriente;
  const gasto = h('input', {type: 'number', name: 'gasto', step: '1', inputmode: 'decimal', value: prev.valor ? String(Math.round(prev.valor)) : '', placeholder: 'Ej. 1000'});
  const ahorro = h('input', {type: 'number', name: 'ahorro', step: '10', min: '0', inputmode: 'decimal', placeholder: 'Ej. 400'});
  const res = h('div', {class: 'reparto-res'});
  const nota = h('p', {class: 'note'});
  const bloque = h('div');
  let r = null;
  const fila = (ico, color, titulo, detalle, valor, clase) => h('div', {class: 'fila'},
    h('span', {class: 'avatar sm', style: '--c:' + color}, icono(ico)),
    h('span', {class: 'fila-txt'}, h('span', null, titulo), detalle ? h('span', {class: 'e'}, detalle) : null),
    h('span', {class: 'fila-imp ' + (clase || '')}, valor));
  const pintar = () => {
    if (modoAsistente === 'ahorro') {
      const x = Math.max(0, Math.min(coerce({t: 'money'}, ahorro.value) || 0, corriente));
      const p = partirSobra(state, x, prev.valor);
      r = {corriente, tr: p.tr, idx: p.idx, queda: corriente - p.tr - p.idx, motivo: p.motivo};
      const paraGastar = r.queda - state.config.margen;
      nota.replaceChildren(!x ? 'Escribe cuánto quieres ahorrar este mes.'
        : prev.valor && paraGastar < prev.valor ? '⚠️ Te quedarían ' + eur0.format(paraGastar) + ' para ' + mesNombre(prev.mes) + ' (más el margen), menos de los ' + eur0.format(prev.valor) + ' que sueles gastar.'
        : 'Te quedan ' + eur0.format(paraGastar) + ' para gastar en ' + mesNombre(prev.mes) + ', más ' + eur0.format(state.config.margen) + ' de margen.');
    } else {
      r = repartoCon(state, nomina, coerce({t: 'money'}, gasto.value) || 0);
      nota.replaceChildren(prev.origen ? 'Te propongo ' + eur0.format(prev.valor) + ' según ' + prev.origen + '. Cámbialo si este mes será distinto (por ejemplo, más o menos noches de apartamento).' : 'Pon lo que calculas gastar ese mes.');
    }
    const filas = [fila('banco', '#94a3b8', 'Se queda en tu cuenta', modoAsistente === 'ahorro' ? 'Para tus gastos y el margen' : 'Gastos de ' + mesNombre(prev.mes) + ' + ' + eur0.format(state.config.margen) + ' de margen', eur2.format(r.queda))];
    if (r.tr > 0) filas.push(fila('hucha', '#22d3ee', 'Mueve a ' + dTR, 'Para tu colchón', eur0.format(r.tr), 'ok'));
    if (r.idx > 0) filas.push(fila('inversion', '#76e78e', 'Mueve a ' + dInv, 'Para invertir', eur0.format(r.idx), 'ok'));
    if (r.tr + r.idx > 0) filas.push(h('p', {class: 'motivo'}, r.motivo));
    else filas.push(h('p', {class: 'empty'}, modoAsistente === 'ahorro' ? 'Nada que mover todavía.' : 'Este mes no te sobra para ahorrar o invertir: déjalo todo en la cuenta.'));
    res.replaceChildren(...filas);
    boton.disabled = !(r.tr + r.idx > 0);
  };
  const boton = h('button', {class: 'btn pri ancho', type: 'submit'}, 'Ya lo he movido: apuntarlo');
  gasto.addEventListener('input', pintar);
  ahorro.addEventListener('input', pintar);
  const seg = (k, t) => h('button', {class: 'seg' + (modoAsistente === k ? ' activo' : ''), type: 'button', onclick: (ev) => {
    modoAsistente = k;
    ev.currentTarget.parentNode.querySelectorAll('.seg').forEach((b) => b.classList.toggle('activo', b === ev.currentTarget));
    montar();
  }}, t);
  const montar = () => {
    bloque.replaceChildren(modoAsistente === 'ahorro'
      ? h('label', {class: 'f'}, '¿Cuánto quieres ahorrar este mes?', ahorro)
      : h('label', {class: 'f'}, '¿Cuánto vas a gastar en ' + mesNombre(prev.mes) + '?', gasto));
    pintar();
  };
  form.replaceChildren(
    h('div', {class: 'asa', 'aria-hidden': 'true'}),
    h('div', {class: 'hoja-cab'},
      h('button', {class: 'btn-txt', type: 'button', onclick: () => dlg.close()}, 'Luego'),
      h('h3', null, 'Reparte tu nómina', botonInfo('nomina')),
      h('span')),
    h('p', {class: 'hoja-texto'}, 'Nómina de ' + mesNombre(nomina) + ': ', h('b', null, eur2.format(importe)), '. En tu cuenta corriente hay ', h('b', null, eur2.format(corriente)), '.'),
    h('div', {class: 'segmentos', style: 'grid-template-columns:1fr 1fr'}, seg('gastos', 'Según mis gastos'), seg('ahorro', 'Quiero ahorrar…')),
    bloque, nota, res, boton,
    h('p', {class: 'note'}, 'Haz las transferencias desde tu banco y pulsa el botón: se apuntan y se mueve el dinero en tus saldos.'));
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (!r || !(r.tr + r.idx > 0)) return;
    const g = coerce({t: 'money'}, gasto.value);
    // Si no había presupuesto del mes siguiente, se guarda lo que has dicho para que el resto de la app cuadre
    if (modoAsistente === 'gastos' && !calcGastosMes(state, prev.mes).previsto && g > 0) state.presupuesto.push({id: newId(), mes: prev.mes, concepto: 'Gastos del mes', cantidad: 1, unidad: 'mes', precio: g, pendiente: false});
    for (const [destino, imp] of [[dTR, r.tr], [dInv, r.idx]]) {
      if (!(imp > 0)) continue;
      const m = {id: newId(), fecha: hoy(), mes_nomina: nomina, destino, importe: imp};
      state.movimientos.push(m);
      aplicarTransferencia(m);
    }
    save();
    dlg.close();
    render();
    toast('Apuntado: ' + [r.tr > 0 ? eur0.format(r.tr) + ' a ' + dTR : '', r.idx > 0 ? eur0.format(r.idx) + ' a ' + dInv : ''].filter(Boolean).join(' y '));
    celebrar();
  };
  montar();
  abrirHoja();
}

/* ───────────────────────── Resumen del año ───────────────────────── */

let anioSel = null;
function resumenAnio(st, anio) {
  const meses = Array.from({length: 12}, (_, i) => anio + '-' + String(i + 1).padStart(2, '0')).filter((m) => m <= hoy().slice(0, 7));
  const porMes = meses.map((m) => resumenMes(st, m)).filter((r) => r.ingresos || r.gastos || r.devuelto);
  const nomina = sum(st.ingresos.filter((i) => String(i.mes).startsWith(anio) && esNomina(i)), (i) => i.importe);
  const otros = sum(st.ingresos.filter((i) => String(i.mes).startsWith(anio) && !esNomina(i)), (i) => i.importe);
  const gastos = sum(porMes, (r) => r.gastos), devuelto = sum(porMes, (r) => r.devuelto);
  const invertido = sum(st.movimientos.filter((m) => String(m.mes_nomina).startsWith(anio)), (m) => m.importe);
  const ahorro = nomina + otros + devuelto - gastos;
  // Categorías: lo que te costaron en el año (pagado − devuelto)
  const cats = {};
  for (const g of st.gastos) if (String(g.fecha).startsWith(anio)) cats[g.categoria] = (cats[g.categoria] || 0) + g.importe;
  const top = Object.entries(cats).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  // Patrimonio: primera foto del año frente a hoy (o la última foto del año si ya terminó)
  const fotos = st.historial.filter((x) => String(x.fecha).startsWith(anio)).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  const inicio = fotos.length ? totHist(fotos[0]) : null;
  const fin = anio === hoy().slice(0, 4) ? calcResumen(st).patrimonio : fotos.length ? totHist(fotos[fotos.length - 1]) : null;
  const mejor = porMes.filter((r) => r.tasa != null).sort((a, b) => b.ahorro - a.ahorro)[0] || null;
  return {anio, porMes, nomina, otros, ingresos: nomina + otros, gastos, devuelto, invertido, ahorro, tasa: nomina + otros ? ahorro / (nomina + otros) : null,
    top, inicio, fin, desde: fotos.length ? fotos[0].fecha : null, mejor};
}

function vistaAnual() {
  const st = state;
  const anios = [...new Set([...st.gastos.map((g) => String(g.fecha).slice(0, 4)), ...st.ingresos.map((i) => String(i.mes).slice(0, 4))].filter((a) => /^\d{4}$/.test(a)))].sort();
  if (!anios.length) return [volver('#panel', 'Inicio'), vacio('trofeo', 'Aún no hay datos', 'Cuando apuntes gastos e ingresos verás aquí el resumen del año.')];
  if (ultimaVista !== 'anual') setTimeout(celebrar, 400);
  if (!anioSel || !anios.includes(anioSel)) anioSel = hoy().slice(5) <= '01-31' && anios.includes(String(Number(hoy().slice(0, 4)) - 1)) ? String(Number(hoy().slice(0, 4)) - 1) : anios[anios.length - 1];
  const r = resumenAnio(st, anioSel), i = anios.indexOf(anioSel);
  const ir = (a) => { anioSel = a; render(); };
  const maxAh = Math.max(1, ...r.porMes.map((x) => Math.abs(x.ahorro)));
  const totTop = sum(r.top, (x) => x[1]) || 1;
  const f = calcFire(st);
  return [volver('#panel', 'Inicio'),
    h('div', {class: 'mes-nav'},
      h('button', {class: 'redondo', type: 'button', 'aria-label': 'Año anterior', disabled: i <= 0, onclick: () => ir(anios[i - 1])}, icono('atras')),
      h('span', {class: 'mes-nombre'}, 'Tu ' + anioSel),
      h('button', {class: 'redondo', type: 'button', 'aria-label': 'Año siguiente', disabled: i >= anios.length - 1, onclick: () => ir(anios[i + 1])}, icono('chevron'))),
    h('section', {class: 'heroe heroe-centro'},
      h('span', {class: 'heroe-lbl'}, r.ahorro >= 0 ? 'Has ahorrado en ' + anioSel : 'Has gastado de más en ' + anioSel),
      h('span', {class: 'heroe-num ' + (r.ahorro >= 0 ? '' : 'bad')}, eur2.format(Math.abs(r.ahorro))),
      r.tasa != null ? h('span', {class: 'heroe-sub'}, h('span', {class: 'pill ' + (r.tasa >= 0 ? 'pill-ok' : 'pill-bad')}, 'Tasa de ahorro ' + pct1.format(r.tasa)), botonInfo('tasa')) : null,
      r.inicio != null && r.fin != null ? h('span', {class: 'heroe-sub'}, 'Patrimonio: ' + eur0.format(r.inicio) + ' → ', h('b', null, eur0.format(r.fin)), ' ', h('span', {class: r.fin >= r.inicio ? 'ok' : 'bad'}, '(' + (r.fin >= r.inicio ? '+' : '−') + eur0.format(Math.abs(r.fin - r.inicio)) + ')')) : null),
    h('div', {class: 'kpis'},
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Ingresos'), h('span', {class: 'kpi-num ok'}, eur0.format(r.ingresos))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Gastos'), h('span', {class: 'kpi-num'}, eur0.format(r.gastos))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Invertido'), h('span', {class: 'kpi-num'}, eur0.format(r.invertido)))),
    r.devuelto || r.otros ? h('p', {class: 'note centro'}, [r.devuelto ? 'Te devolvieron ' + eur0.format(r.devuelto) + ' (Bizum y devoluciones)' : '', r.otros ? 'te dieron ' + eur0.format(r.otros) + ' aparte de la nómina' : ''].filter(Boolean).join(' y ') + '.') : null,
    r.porMes.length ? h('section', {class: 'card'},
      h('div', {class: 'card-cab'}, h('h2', null, 'Ahorro mes a mes'), r.mejor ? h('span', {class: 'sub'}, 'Mejor: ' + mesNombre(r.mejor.m)) : null),
      h('div', {class: 'columnas'}, r.porMes.map((x) => h('button', {class: 'columna', type: 'button', onclick: () => { mesResumenSel = x.m; location.hash = '#resumen'; }, 'aria-label': mesLargo(x.m) + ': ' + eur0.format(x.ahorro)},
        h('span', {class: 'col-num ' + (x.ahorro >= 0 ? '' : 'bad')}, eur0.format(x.ahorro)),
        h('span', {class: 'col-barra'}, h('span', {class: x.ahorro >= 0 ? '' : 'neg', style: `height:${Math.max(3, Math.abs(x.ahorro) / maxAh * 100)}%`})),
        h('span', {class: 'col-mes'}, mesNombre(x.m).slice(0, 3)))))) : null,
    r.top.length ? h('section', {class: 'card'},
      h('h2', null, 'En qué se te fue más'),
      h('ul', {class: 'lista'}, r.top.map(([cat, v]) => h('li', {class: 'fila'},
        avatarCategoria(cat),
        h('span', {class: 'fila-txt'}, h('span', null, cat), h('span', {class: 'e'}, pct0.format(v / totTop) + ' de estas categorías')),
        h('span', {class: 'fila-imp'}, eur0.format(v)))))) : null,
    f.objetivo ? h('a', {class: 'card card-enlace', href: '#fire'},
      h('div', {class: 'card-cab'}, h('h2', null, 'Rumbo a la libertad financiera'), icono('chevron', 'chev')),
      h('span', {class: 'track grueso'}, h('span', {class: 'fill', style: `width:${f.progreso * 100}%;background:linear-gradient(90deg, var(--accent-2), var(--accent))`})),
      h('span', {class: 'sub'}, pct1.format(f.progreso) + ' de tu objetivo' + (f.alcanzable ? ' · a este ritmo, en ' + f.fechaMeta.getFullYear() : ''))) : null];
}

/* Tarjeta de Inicio: del 15 de diciembre al 31 de enero. */
function tarjetaAnual() {
  const d = hoy().slice(5);
  if (!(d >= '12-15' || d <= '01-31')) return null;
  const anio = d >= '12-15' ? hoy().slice(0, 4) : String(Number(hoy().slice(0, 4)) - 1);
  const r = resumenAnio(state, anio);
  if (!r.porMes.length) return null;
  return h('a', {class: 'card card-enlace anual', href: '#anual', onclick: () => { anioSel = anio; }},
    h('div', {class: 'card-cab'}, h('h2', null, '🎉 Tu ' + anio + ' en resumen'), icono('chevron', 'chev')),
    h('span', {class: 'sub'}, (r.ahorro >= 0 ? 'Has ahorrado ' : 'Has gastado de más ') + eur0.format(Math.abs(r.ahorro)) + (r.invertido ? ' e invertido ' + eur0.format(r.invertido) : '') + '. Tócalo para verlo entero.'));
}

/* ───────── Nóminas: entrada única en Inicio ───────── */

function filaNominas() {
  const mes = hoy().slice(0, 7);
  const nom = state.ingresos.find((i) => i.mes === mes && esNomina(i));
  const movido = sum(state.movimientos.filter((m) => m.mes_nomina === mes), (m) => m.importe);
  const det = !nom ? '¿Has cobrado? Dime cuánto y te digo cómo repartirlo'
    : movido > 0 ? 'Nómina de ' + mesNombre(mes) + ': ' + eur2.format(nom.importe)
    : 'Nómina de ' + mesNombre(mes) + ': ' + eur2.format(nom.importe) + ' · toca para repartirla';
  return h('a', {class: 'aviso-fila', href: '#panel', onclick: (ev) => { ev.preventDefault(); abrirNominas(); }},
    icono('billete'),
    h('span', {class: 'fila-txt'}, h('span', null, 'Nóminas'), h('span', {class: 'e'}, det)),
    icono('chevron', 'chev'));
}

function abrirNominas() {
  const mes = hoy().slice(0, 7);
  const nom = state.ingresos.find((i) => i.mes === mes && esNomina(i));
  const hechos = state.movimientos.filter((m) => m.mes_nomina === mes);
  // Ya apuntada pero sin repartir: directamente al reparto
  if (nom && !hechos.length) return asistenteNomina(mes);
  const dlg = document.getElementById('dialogo');
  const form = document.getElementById('dialogo-form');
  dlg.onclose = null;
  const cab = (titulo, derecha) => h('div', {class: 'hoja-cab'},
    h('button', {class: 'btn-txt', type: 'button', onclick: () => dlg.close()}, 'Cerrar'), h('h3', null, titulo), derecha || h('span'));
  const verTodas = h('a', {class: 'btn-txt', href: '#nominas', onclick: () => dlg.close()}, 'Ver todas las nóminas y transferencias');
  if (nom) {
    // Ya repartida: resumen de lo que se hizo
    form.replaceChildren(
      h('div', {class: 'asa', 'aria-hidden': 'true'}), cab('Nóminas'),
      ilustracion('ok'),
      h('p', {class: 'hoja-texto'}, 'La nómina de ' + mesNombre(mes) + ' (', h('b', null, eur2.format(nom.importe)), ') ya está repartida:'),
      h('div', {class: 'reparto-res'}, ...hechos.map((m) => h('div', {class: 'fila'},
        h('span', {class: 'fila-txt'}, h('span', null, m.destino), h('span', {class: 'e'}, fechaLarga(m.fecha))),
        h('span', {class: 'fila-imp ok'}, eur2.format(m.importe))))),
      verTodas);
    form.onsubmit = (ev) => ev.preventDefault();
    return abrirHoja();
  }
  // Sin nómina este mes: preguntar cuánto
  const importe = h('input', {type: 'number', name: 'importe', step: '0.01', min: '0.01', inputmode: 'decimal', required: true, placeholder: 'Ej. 1300,00'});
  const cuenta = cuentaPorDefecto();
  const sumar = state.saldos.some((r) => r.grupo === 'Liquidez')
    ? h('label', {class: 'chk'}, h('input', {type: 'checkbox', name: 'sumar', checked: true}), 'Sumarla a ' + cuenta + ' (desmárcalo si ya has puesto el saldo con la nómina)') : null;
  form.replaceChildren(
    h('div', {class: 'asa', 'aria-hidden': 'true'}), cab('Nóminas'),
    ilustracion('nomina'),
    h('label', {class: 'f'}, '¿Cuánto has cobrado en ' + mesNombre(mes) + '?', importe),
    sumar,
    h('button', {class: 'btn pri ancho', type: 'submit'}, 'Ver cómo repartirla'),
    verTodas);
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const imp = coerce({t: 'money'}, importe.value);
    if (!(imp > 0)) return;
    state.ingresos.push({id: newId(), mes, concepto: 'Nómina', importe: imp, cerrada: false, fecha: hoy()});
    const c = form.elements.sumar && form.elements.sumar.checked && buscarCuenta(cuenta);
    if (c) { c.saldo = round2(c.saldo + imp); fotoSaldos(hoy()); }
    save();
    dlg.close();
    render();
    setTimeout(() => asistenteNomina(mes), 350);
  };
  abrirHoja();
  setTimeout(() => importe.focus(), 300);
}

/* ───────── Cuadrar con el banco ───────── */

/* Al poner el saldo real de una cuenta del día a día, la diferencia con lo que esperaba la app
   es dinero que no has apuntado: se ofrece apuntarlo (sin volver a tocar el saldo, que ya es el real). */
function cuadrarConBanco(descuadres) {
  const dlg = document.getElementById('dialogo');
  const form = document.getElementById('dialogo-form');
  dlg.onclose = null;
  const pendientes = descuadres.slice();
  const pintar = () => {
    if (!pendientes.length) { dlg.close(); render(); return; }
    const d = pendientes[0];
    const dif = round2(d.real - d.esperado);
    const falta = dif < 0;
    const apuntar = () => {
      if (falta) {
        state.gastos.push({id: newId(), fecha: hoy(), concepto: 'Gastos sin apuntar', categoria: 'Otros', importe: -dif, cuenta: d.cuenta, descontado: '', creado: new Date().toISOString()});
      } else {
        state.ingresos.push({id: newId(), mes: hoy().slice(0, 7), concepto: 'Ingreso sin apuntar', importe: dif, cerrada: false, tipo: 'otro', fecha: hoy()});
      }
      save();
      toast(falta ? 'Apuntado como gasto: ' + eur2.format(-dif) : 'Apuntado como ingreso: ' + eur2.format(dif));
      pendientes.shift(); pintar();
    };
    form.replaceChildren(
      h('div', {class: 'asa', 'aria-hidden': 'true'}),
      h('div', {class: 'hoja-cab'}, h('span'), h('h3', null, 'Cuadre con el banco'), h('span')),
      ilustracion(falta ? 'buscar' : 'hucha'),
      h('div', {class: 'reparto-res'},
        h('div', {class: 'fila'}, h('span', {class: 'fila-txt'}, h('span', null, 'Según tus apuntes'), h('span', {class: 'e'}, d.cuenta)), h('span', {class: 'fila-imp'}, eur2.format(d.esperado))),
        h('div', {class: 'fila'}, h('span', {class: 'fila-txt'}, h('span', null, 'Según el banco')), h('span', {class: 'fila-imp'}, eur2.format(d.real))),
        h('div', {class: 'fila'}, h('span', {class: 'fila-txt'}, h('span', null, falta ? 'Sin apuntar (gastos)' : 'Sin apuntar (entradas)')), h('span', {class: 'fila-imp ' + (falta ? 'bad' : 'ok')}, (falta ? '−' : '+') + eur2.format(Math.abs(dif))))),
      h('p', {class: 'hoja-texto'}, falta
        ? 'Hay ' + eur2.format(-dif) + ' que han salido de la cuenta y no están en tus gastos. Puedes apuntarlos para que tus resúmenes cuadren, o buscarlos en Gastos e importarlos del banco.'
        : 'Hay ' + eur2.format(dif) + ' más de lo que esperaba la app: algún ingreso o devolución sin apuntar.'),
      h('button', {class: 'btn pri ancho', type: 'button', onclick: apuntar}, falta ? 'Apuntar como gasto «Otros»' : 'Apuntar como ingreso'),
      falta ? h('button', {class: 'btn ancho', type: 'button', onclick: () => { dlg.close(); location.hash = '#importar'; }}, 'Importar movimientos del banco') : null,
      h('button', {class: 'btn-txt', type: 'button', onclick: () => { pendientes.shift(); pintar(); }}, 'Dejarlo así'));
    form.onsubmit = (ev) => ev.preventDefault();
  };
  pintar();
  abrirHoja();
}

/* ───────── Trading 212 ───────── */

const esTrading212 = (r) => /trading ?212|\bt212\b/i.test((r.cuenta || '') + ' ' + (r.entidad || ''));
const cuentaT212 = () => state.saldos.find(esTrading212) || null;

function seccionTrading212() {
  const c = cuentaT212();
  const cab = h('h2', {class: 'seccion'}, h('span', {class: 'avatar sm avatar-emoji', style: '--c:#38bdf8'}, h('span', {class: 'emoji', 'aria-hidden': 'true'}, '📈')), 'Trading 212');
  if (!c) {
    return [cab, h('section', {class: 'card'},
      h('p', {class: 'note'}, 'Lleva aquí lo que tienes en Trading 212 (acciones, ETF o efectivo): se suma a tu patrimonio y ves lo que ganas.'),
      h('button', {class: 'btn pri ancho', type: 'button', onclick: () => editarT212(true)}, 'Añadir Trading 212'))];
  }
  const t = state.config.t212 || {};
  const aportado = Number(t.aportado) || 0;
  const gan = c.saldo - aportado;
  return [cab, h('section', {class: 'card'},
    h('span', {class: 'heroe-lbl'}, 'Valor'),
    h('span', {class: 'num-m'}, eur2.format(c.saldo)),
    aportado > 0 ? h('div', {class: 'kpis dentro'},
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Aportado'), h('span', {class: 'kpi-num'}, eur2.format(aportado))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Ganancia'), h('span', {class: 'kpi-num ' + (gan >= 0 ? 'ok' : 'bad')}, (gan >= 0 ? '+' : '−') + eur2.format(Math.abs(gan)))),
      h('div', {class: 'kpi'}, h('span', {class: 'kpi-lbl'}, 'Rentab.'), h('span', {class: 'kpi-num ' + (gan >= 0 ? 'ok' : 'bad')}, (gan >= 0 ? '+' : '−') + pct1.format(Math.abs(gan / aportado))))) : null,
    t.posiciones ? h('p', {class: 'note'}, 'En: ' + t.posiciones) : null,
    h('p', {class: 'note'}, c.actualizado ? 'Actualizado el ' + fechaCorta(String(c.actualizado).slice(0, 10)) + '. ' : '', 'Copia el valor de la app de Trading 212 cuando quieras; se suma a tu patrimonio.'),
    h('div', {class: 'btns'}, h('button', {class: 'btn', type: 'button', onclick: () => editarT212(false)}, 'Actualizar')))];
}

function editarT212(nueva) {
  const dlg = document.getElementById('dialogo');
  const form = document.getElementById('dialogo-form');
  dlg.onclose = null;
  const c = cuentaT212();
  const t = state.config.t212 || {};
  const valor = h('input', {type: 'number', name: 'valor', step: '0.01', min: '0', inputmode: 'decimal', required: true, value: c ? String(c.saldo) : '', placeholder: 'Ej. 44,50'});
  const aport = h('input', {type: 'number', name: 'aportado', step: '0.01', min: '0', inputmode: 'decimal', value: t.aportado ? String(t.aportado) : '', placeholder: 'Opcional'});
  const pos = h('input', {type: 'text', name: 'posiciones', value: t.posiciones || '', placeholder: 'Ej. VWCE, efectivo', autocomplete: 'off'});
  form.replaceChildren(
    h('div', {class: 'asa', 'aria-hidden': 'true'}),
    h('div', {class: 'hoja-cab'},
      h('button', {class: 'btn-txt', type: 'button', onclick: () => dlg.close()}, 'Cancelar'),
      h('h3', null, 'Trading 212'),
      h('button', {class: 'btn-txt fuerte', type: 'submit'}, 'Guardar')),
    h('label', {class: 'f'}, 'Valor total ahora (€)', valor),
    h('label', {class: 'f'}, 'Lo que has metido en total (€)', aport),
    h('label', {class: 'f'}, 'En qué lo tienes (opcional)', pos),
    h('p', {class: 'note'}, 'En la app de Trading 212 verás el valor total de tu cuenta. Con lo que has metido, PatriApp calcula lo que ganas o pierdes.'),
    !nueva && c ? h('button', {class: 'btn dan ancho', type: 'button', onclick: () => {
      state.saldos = state.saldos.filter((r) => r !== c); delete state.config.t212; save(); dlg.close(); render(); toast('Trading 212 quitado');
    }}, 'Quitar Trading 212') : null);
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (!form.reportValidity()) return;
    const v = coerce({t: 'money'}, valor.value);
    let cuenta = cuentaT212();
    if (!cuenta) { cuenta = {id: newId(), cuenta: 'Trading 212', entidad: 'Trading 212', grupo: 'Inversión', saldo: 0}; state.saldos.push(cuenta); }
    cuenta.saldo = v;
    cuenta.actualizado = new Date().toISOString();
    state.config.t212 = {aportado: coerce({t: 'money'}, aport.value) || 0, posiciones: pos.value.trim()};
    fotoSaldos(hoy());
    save(); dlg.close(); render();
    toast('Trading 212 guardado');
  };
  abrirHoja();
}
