// KOTONOHA 2.0 · adaptateur navigateur du catalogue V1 : lit les fichiers servis et délègue la vérification au domaine.
import { chargerCatalogue } from '../core/catalogue.js';

/**
 * @param {string} [base] adresse du dossier du catalogue (par défaut, relative à ce module)
 * @param {typeof fetch} [f]
 */
export function chargerCatalogueServi(base = new URL('../../donnees/catalogue-v1/', import.meta.url).href, f = globalThis.fetch) {
  return chargerCatalogue(async (nom) => {
    const r = await f(new URL(nom, base), { cache: 'no-store' });
    if (!r.ok) throw new Error(`catalogue V1 : ${nom} indisponible (${r.status})`);
    return r.text();
  });
}
