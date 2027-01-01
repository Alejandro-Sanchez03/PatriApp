/* Marcas y emoticonos para que los gastos se reconozcan de un vistazo. */
'use strict';

/* [patrón en el concepto, nombre, dominio (para el logo), emoticono de respaldo] */
const MARCAS = [
  // Supermercados
  [/mercadona/i, 'Mercadona', 'mercadona.es', '🛒'], [/\blidl\b/i, 'Lidl', 'lidl.es', '🛒'], [/carrefour/i, 'Carrefour', 'carrefour.es', '🛒'],
  [/\bdia\b|dia %|supermercados dia/i, 'Dia', 'dia.es', '🛒'], [/alcampo|auchan/i, 'Alcampo', 'alcampo.es', '🛒'], [/eroski/i, 'Eroski', 'eroski.es', '🛒'],
  [/\baldi\b/i, 'Aldi', 'aldi.es', '🛒'], [/consum/i, 'Consum', 'consum.es', '🛒'], [/hipercor/i, 'Hipercor', 'hipercor.es', '🛒'],
  [/ahorramas/i, 'Ahorramás', 'ahorramas.com', '🛒'], [/\bbm\b supermercado|supermercados bm/i, 'BM', 'bmsupermercados.es', '🛒'],
  [/covirán|coviran/i, 'Covirán', 'coviran.es', '🛒'], [/hiperdino/i, 'HiperDino', 'hiperdino.es', '🛒'], [/bonpreu/i, 'Bonpreu', 'bonpreuesclat.cat', '🛒'],
  [/gadis/i, 'Gadis', 'gadis.es', '🛒'], [/froiz/i, 'Froiz', 'froiz.com', '🛒'], [/masymas|más y más/i, 'masymas', 'masymas.com', '🛒'],
  // Gasolineras
  [/repsol/i, 'Repsol', 'repsol.es', '⛽'], [/cepsa|moeve/i, 'Cepsa', 'cepsa.es', '⛽'], [/\bbp\b/i, 'BP', 'bp.com', '⛽'],
  [/galp/i, 'Galp', 'galp.com', '⛽'], [/\bshell\b/i, 'Shell', 'shell.es', '⛽'], [/plenoil/i, 'Plenoil', 'plenoil.es', '⛽'],
  [/ballenoil/i, 'Ballenoil', 'ballenoil.es', '⛽'], [/petroprix/i, 'Petroprix', 'petroprix.com', '⛽'], [/avia\b/i, 'Avia', 'avia.es', '⛽'],
  // Comida
  [/mcdonald|mc donald/i, "McDonald's", 'mcdonalds.es', '🍔'], [/burger king/i, 'Burger King', 'burgerking.es', '🍔'], [/\bkfc\b/i, 'KFC', 'kfc.es', '🍗'],
  [/telepizza/i, 'Telepizza', 'telepizza.es', '🍕'], [/domino/i, "Domino's", 'dominospizza.es', '🍕'], [/starbucks/i, 'Starbucks', 'starbucks.es', '☕'],
  [/100 montaditos/i, '100 Montaditos', 'spain.100montaditos.com', '🍺'], [/goiko/i, 'Goiko', 'goiko.com', '🍔'], [/taco bell/i, 'Taco Bell', 'tacobell.es', '🌮'],
  [/glovo/i, 'Glovo', 'glovoapp.com', '🛵'], [/just ?eat/i, 'Just Eat', 'just-eat.es', '🛵'], [/uber ?eats/i, 'Uber Eats', 'ubereats.com', '🛵'],
  [/tgtg|too good to go/i, 'Too Good To Go', 'toogoodtogo.com', '🥡'], [/vips/i, 'VIPS', 'vips.es', '🍽️'], [/foster/i, "Foster's Hollywood", 'fostershollywood.es', '🍔'],
  // Compras
  [/amazon|amzn/i, 'Amazon', 'amazon.es', '📦'], [/aliexpress/i, 'AliExpress', 'aliexpress.com', '📦'], [/shein/i, 'Shein', 'shein.com', '👕'],
  [/temu/i, 'Temu', 'temu.com', '📦'], [/zara/i, 'Zara', 'zara.com', '👕'], [/primark/i, 'Primark', 'primark.com', '👕'],
  [/pull ?& ?bear|pull and bear/i, 'Pull&Bear', 'pullandbear.com', '👕'], [/bershka/i, 'Bershka', 'bershka.com', '👕'], [/stradivarius/i, 'Stradivarius', 'stradivarius.com', '👕'],
  [/lefties/i, 'Lefties', 'lefties.com', '👕'], [/mango/i, 'Mango', 'mango.com', '👕'], [/\bh ?& ?m\b|hennes/i, 'H&M', 'hm.com', '👕'],
  [/decathlon/i, 'Decathlon', 'decathlon.es', '⚽'], [/ikea/i, 'IKEA', 'ikea.com', '🛋️'], [/media ?markt/i, 'MediaMarkt', 'mediamarkt.es', '🔌'],
  [/leroy merlin/i, 'Leroy Merlin', 'leroymerlin.es', '🔨'], [/el corte ingl/i, 'El Corte Inglés', 'elcorteingles.es', '🛍️'], [/fnac/i, 'Fnac', 'fnac.es', '🎧'],
  [/pccomponentes/i, 'PcComponentes', 'pccomponentes.com', '💻'], [/druni/i, 'Druni', 'druni.es', '💄'], [/primor/i, 'Primor', 'primor.eu', '💄'],
  [/sephora/i, 'Sephora', 'sephora.es', '💄'], [/action\b/i, 'Action', 'action.com', '🛍️'], [/tiger\b|flying tiger/i, 'Flying Tiger', 'flyingtiger.com', '🛍️'],
  [/wallapop/i, 'Wallapop', 'wallapop.com', '🤝'], [/vinted/i, 'Vinted', 'vinted.es', '👕'], [/kiwoko/i, 'Kiwoko', 'kiwoko.com', '🐶'], [/tiendanimal/i, 'Tiendanimal', 'tiendanimal.es', '🐶'],
  // Transporte y viajes
  [/\buber\b(?! ?eats)/i, 'Uber', 'uber.com', '🚕'], [/cabify/i, 'Cabify', 'cabify.com', '🚕'], [/\bbolt\b/i, 'Bolt', 'bolt.eu', '🚕'],
  [/renfe/i, 'Renfe', 'renfe.com', '🚆'], [/iryo/i, 'Iryo', 'iryo.eu', '🚆'], [/ouigo/i, 'Ouigo', 'ouigo.com', '🚆'], [/alsa\b/i, 'ALSA', 'alsa.es', '🚌'],
  [/ryanair/i, 'Ryanair', 'ryanair.com', '✈️'], [/vueling/i, 'Vueling', 'vueling.com', '✈️'], [/iberia/i, 'Iberia', 'iberia.com', '✈️'],
  [/booking/i, 'Booking', 'booking.com', '🏨'], [/airbnb/i, 'Airbnb', 'airbnb.es', '🏠'], [/blablacar/i, 'BlaBlaCar', 'blablacar.es', '🚗'],
  [/telpark|parking|aparcamiento/i, 'Parking', '', '🅿️'], [/autopista|peaje|via-t|vía-t/i, 'Peaje', '', '🛣️'],
  // Suscripciones y tecnología
  [/netflix/i, 'Netflix', 'netflix.com', '🎬'], [/spotify/i, 'Spotify', 'spotify.com', '🎵'], [/hbo|max\.com/i, 'HBO Max', 'max.com', '🎬'],
  [/disney/i, 'Disney+', 'disneyplus.com', '🎬'], [/prime video|amazon prime/i, 'Prime Video', 'primevideo.com', '🎬'], [/dazn/i, 'DAZN', 'dazn.com', '⚽'],
  [/apple\.com|itunes|icloud|app store/i, 'Apple', 'apple.com', '🍎'], [/google|youtube/i, 'Google', 'google.com', '🔎'], [/playstation|psn|sony interactive/i, 'PlayStation', 'playstation.com', '🎮'],
  [/steam/i, 'Steam', 'steampowered.com', '🎮'], [/nintendo/i, 'Nintendo', 'nintendo.es', '🎮'], [/xbox|microsoft/i, 'Microsoft', 'microsoft.com', '💻'],
  [/chatgpt|openai/i, 'ChatGPT', 'openai.com', '🤖'], [/claude|anthropic/i, 'Claude', 'claude.ai', '🤖'],
  // Casa y servicios
  [/movistar|telef[oó]nica/i, 'Movistar', 'movistar.es', '📱'], [/vodafone/i, 'Vodafone', 'vodafone.es', '📱'], [/orange/i, 'Orange', 'orange.es', '📱'],
  [/\bdigi\b/i, 'Digi', 'digimobil.es', '📱'], [/o2\b/i, 'O2', 'o2online.es', '📱'], [/pepephone/i, 'Pepephone', 'pepephone.com', '📱'], [/lowi/i, 'Lowi', 'lowi.es', '📱'],
  [/masmovil|más ?móvil/i, 'MásMóvil', 'masmovil.es', '📱'], [/yoigo/i, 'Yoigo', 'yoigo.com', '📱'], [/simyo/i, 'Simyo', 'simyo.es', '📱'],
  [/endesa/i, 'Endesa', 'endesa.com', '💡'], [/iberdrola/i, 'Iberdrola', 'iberdrola.es', '💡'], [/naturgy/i, 'Naturgy', 'naturgy.es', '💡'],
  [/holaluz/i, 'Holaluz', 'holaluz.com', '💡'], [/totalenergies/i, 'TotalEnergies', 'totalenergies.es', '💡'], [/canal de isabel|aguas de|emasesa|aqualia/i, 'Agua', '', '💧'],
  [/basic[- ]?fit/i, 'Basic-Fit', 'basic-fit.com', '🏋️'], [/mcfit/i, 'McFit', 'mcfit.com', '🏋️'], [/altafit/i, 'Altafit', 'altafitgymclub.com', '🏋️'],
  [/mapfre/i, 'Mapfre', 'mapfre.es', '🛡️'], [/mutua madrile/i, 'Mutua Madrileña', 'mutua.es', '🛡️'], [/l[ií]nea directa/i, 'Línea Directa', 'lineadirecta.com', '🛡️'],
  [/paypal/i, 'PayPal', 'paypal.com', '💳'], [/bizum/i, 'Bizum', 'bizum.es', '💸'],
  // Sin marca concreta
  [/farmacia/i, 'Farmacia', '', '💊'], [/estanco|tabac/i, 'Estanco', '', '🚬'], [/loter[ií]a|onlae|apuestas/i, 'Lotería', '', '🎟️'],
  [/peluquer|barber/i, 'Peluquería', '', '💈'], [/cine|yelmo|cinesa|kinépolis/i, 'Cine', '', '🍿'], [/cajero|retirada/i, 'Cajero', '', '🏧']
];

/* Emoticono de cada categoría (por palabras clave, como los colores). */
const EMOJI_CATEGORIAS = [
  [/super|aliment|mercado/i, '🛒'], [/gasolin|combustib|diesel/i, '⛽'], [/alojamiento|hotel/i, '🏨'],
  [/apartamento|alquiler|hipoteca|vivienda|piso|casa/i, '🏠'], [/restaurante|comida fuera|bar|cafeter|cena/i, '🍽️'],
  [/suscrip/i, '🔁'], [/fisio|salud|m[eé]dic|farmacia|dentista/i, '🩺'], [/deport|gimnasio/i, '🏋️'], [/material/i, '🧰'],
  [/compras|online|ropa/i, '🛍️'], [/academia|curso|libro|formaci|oposici/i, '📚'], [/bizum|amigos|transfer/i, '💸'],
  [/ocio|cine|fiesta|concierto/i, '🎉'], [/viaje/i, '✈️'], [/coche|seguro|taller|itv/i, '🚗'], [/regalo/i, '🎁'],
  [/luz|agua|gas\b|factura|internet|m[oó]vil|tel[eé]fono/i, '💡'], [/mascota|perro|gato/i, '🐶'], [/transporte|tren|bus|metro|taxi/i, '🚆'],
  [/ahorro|inver/i, '🐷'], [/otros/i, '🏷️']
];
function emojiCategoria(cat) {
  for (const [re, e] of EMOJI_CATEGORIAS) if (re.test(cat || '')) return e;
  return '🏷️';
}

function marcaDe(texto) {
  const t = String(texto || '');
  for (const [re, nombre, dominio, emoji] of MARCAS) if (re.test(t)) return {nombre, dominio, emoji};
  return null;
}

/* Avatar de un gasto: logo de la marca si se reconoce; si no (o sin conexión), su emoticono o el de la categoría. */
const logosFallidos = new Set();
function avatarGasto(g) {
  const m = marcaDe(g.concepto);
  const emoji = (m && m.emoji) || emojiCategoria(g.categoria);
  const color = estiloCategoria(g.categoria).color;
  const caja = h('span', {class: 'avatar avatar-gasto', style: '--c:' + color, title: m ? m.nombre : g.categoria}, h('span', {class: 'emoji', 'aria-hidden': 'true'}, emoji));
  if (m && m.dominio && state.config.logosMarcas !== false && !logosFallidos.has(m.dominio)) {
    const img = h('img', {class: 'logo-marca', alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer',
      src: 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(m.dominio)});
    img.addEventListener('load', () => {
      // Google devuelve un globo genérico de 16 px cuando no tiene el logo: en ese caso se queda el emoticono
      if (img.naturalWidth && img.naturalWidth < 32) { logosFallidos.add(m.dominio); img.remove(); return; }
      caja.classList.add('con-logo');
    });
    img.addEventListener('error', () => { logosFallidos.add(m.dominio); img.remove(); });
    caja.append(img);
  }
  return caja;
}
