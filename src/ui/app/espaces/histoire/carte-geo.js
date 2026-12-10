// KOTONOHA · HISTOIRE DU JAPON : projection de la carte historique (sans DOM : utilisée aussi par les tests).
// Grande carte : latitude et longitude projetées linéairement ; Okinawa (au sud du 30e parallèle) dans un médaillon à l'échelle triple.
export const LARGEUR = 1080, HAUTEUR = 1140;
const LON0 = 128.6, LAT0 = 45.9, SX = 60, SY = 74, MARGE = 20;
/** Médaillon d'Okinawa : en bas à droite, en mer, à l'échelle triple. */
export const MEDAILLON = Object.freeze({ x: 790, y: 850, l: 250, h: 250, lat0: 27.0, lon0: 127.45, sx: 180, sy: 222 });
const dansMedaillon = (lat) => lat < 30;

/** [latitude, longitude] -> [x, y] de la carte (les lieux d'Okinawa vont dans le médaillon). */
export function projeter(lat, lon) {
  if (dansMedaillon(lat)) { const m = MEDAILLON; return [Number((m.x + 20 + (lon - m.lon0) * m.sx).toFixed(1)), Number((m.y + 36 + (m.lat0 - lat) * m.sy).toFixed(1))]; }
  return [Number(((lon - LON0) * SX + MARGE).toFixed(1)), Number(((LAT0 - lat) * SY + MARGE).toFixed(1))];
}
