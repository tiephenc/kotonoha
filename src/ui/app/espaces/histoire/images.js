// KOTONOHA · HISTOIRE DU JAPON : une illustration par époque (carte des époques, #/histoire/carte/<époque>).
// Toutes les images viennent de Wikimedia Commons : œuvres anciennes du domaine public (reproduction fidèle d'une œuvre 2D)
// ou photographies d'objets et de lieux sous licence libre, dont l'auteur est crédité. Détail : LICENCES-IMAGES.md.
// Fichiers : ./images/<id>.webp (960 px au plus, convertis depuis des vignettes de 1000 px de Commons).
// `alt` : description de l'image pour les lecteurs d'écran ; `legende` : œuvre, artiste, date ; `source` : page de l'œuvre sur Commons.

/** @typedef {{fichier: string, largeur: number, hauteur: number, alt: string, legende: string, auteur: string, licence: string, source: string}} ImageEpoque */
/** Licences acceptées : domaine public, CC0, CC BY, CC BY-SA. */
export const LICENCES_AUTORISEES = Object.freeze(['Domaine public', 'CC0', 'CC BY 4.0', 'CC BY-SA 2.5', 'CC BY-SA 4.0']);

/** @type {Readonly<Record<string, ImageEpoque>>} */
export const IMAGES = Object.freeze({
  prehistoire: {
    fichier: 'prehistoire.webp', largeur: 480, hauteur: 640,
    alt: 'Poterie jōmon de style « flammes » : un vase en terre cuite brune, au pied cannelé, dont le bord est surmonté de grandes crêtes ajourées en forme de flammes et orné de spirales en relief.',
    legende: 'Vase de style « flammes » (kaen doki), époque Jōmon moyen, vers 3000 av. J.-C.',
    auteur: 'Netherzone', licence: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Jomon_Flame_Style_Pottery,_3000_BC.jpg',
  },
  yayoi: {
    fichier: 'yayoi.webp', largeur: 417, hauteur: 640,
    alt: 'Cloche de bronze dōtaku : un objet en forme de cloche aplatie, à large anse, dont les panneaux gravés montrent de petites scènes, comme des animaux et un bâtiment sur pilotis.',
    legende: 'Dōtaku (cloche de bronze), époque Yayoi, IIe–Ier siècle av. J.-C., Musée national de Tokyo (trésor national).',
    auteur: 'Daderot', licence: 'CC0',
    source: 'https://commons.wikimedia.org/wiki/File:Dotaku_(bell-shaped_bronze),_Yayoi_period,_2nd-1st_century_BC,_reportedly_from_Kagawa,_a_National_Treasure_-_Tokyo_National_Museum_-_DSC06320.JPG',
  },
  kofun: {
    fichier: 'kofun.webp', largeur: 435, hauteur: 640,
    alt: 'Statue de terre cuite haniwa représentant un guerrier debout, casqué et vêtu d’une armure à lamelles, la main posée sur son épée, sur un socle cylindrique.',
    legende: 'Haniwa : guerrier en armure keikō, VIe siècle, Musée national de Tokyo (trésor national).',
    auteur: 'Kakidai', licence: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Haniwa_-_Warrior_in_Keiko_Armor.jpg',
  },
  asuka: {
    fichier: 'asuka.webp', largeur: 427, hauteur: 640,
    alt: 'Pagode à cinq étages du Hōryū-ji, à Ikaruga près de Nara, aux toits de tuiles superposés, entourée d’arbres.',
    legende: 'Pagode à cinq étages du Hōryū-ji, Ikaruga (Nara), l’un des plus anciens édifices en bois du monde (fin du VIIe siècle).',
    auteur: 'Daderot', licence: 'CC0',
    source: 'https://commons.wikimedia.org/wiki/File:Five-storied_Pagoda_-_H%C5%8Dry%C5%AB-ji_-_Ikaruga,_Nara,_Japan_-_DSC07559.jpg',
  },
  nara: {
    fichier: 'nara.webp', largeur: 768, hauteur: 640,
    alt: 'Le Grand Bouddha de Nara dans le Daibutsuden du Tōdai-ji : une immense statue de bronze sombre, la main droite levée, devant une auréole dorée ornée de petits bouddhas, entre deux piliers rouges.',
    legende: 'Grand Bouddha (Daibutsu) du Tōdai-ji, Nara, dont la fondation date de l’époque de Nara (consécration en 752).',
    auteur: 'Zairon', licence: 'CC BY 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Nara_Todai-ji_Daibutsuden_Interior_Daibutsu_05.jpg',
  },
  heian: {
    fichier: 'heian.webp', largeur: 960, hauteur: 519,
    alt: 'Scène du Genji monogatari emaki : sous un auvent aux rideaux rayés, une dame de cour à la longue chevelure et un homme à la coiffe noire, dessinés en vue plongeante sur fond de papier doré.',
    legende: 'Genji monogatari emaki (rouleau illustré du Dit du Genji), chapitre Yadorigi, XIIe siècle.',
    auteur: 'Artiste anonyme du XIIe siècle', licence: 'Domaine public',
    source: 'https://commons.wikimedia.org/wiki/File:GENJI-monogatari-emaki-YADORIGI.jpg',
  },
  kamakura: {
    fichier: 'kamakura.webp', largeur: 683, hauteur: 640,
    alt: 'Un guerrier japonais en armure verte et casque à cimier, penché sur sa monture qui se cabre, atteint de flèches, devant un pin ; des flèches et un nuage de fumée rayé de rouge occupent le haut de l’image.',
    legende: 'Takezaki Suenaga au combat, détail d’une copie du Mōko Shūrai Ekotoba (rouleau des invasions mongoles, vers 1293), copie de Tosa Nagataka, époque d’Edo.',
    auteur: 'Tosa Nagataka (copie d’après Takezaki Suenaga)', licence: 'Domaine public',
    source: 'https://commons.wikimedia.org/wiki/File:Samurai_Takezaki_Suenaga_detail_M%C5%8Dko_Sh%C5%ABrai_Ekotoba.jpg',
  },
  muromachi: {
    fichier: 'muromachi.webp', largeur: 960, hauteur: 507,
    alt: 'Peinture à l’encre noire en lavis : vue en perspective d’une baie, avec une longue flèche de sable plantée de pins, des temples groupés sur la rive et des montagnes dans la brume.',
    legende: 'Sesshū Tōyō, Vue d’Ama-no-Hashidate, encre sur papier, vers 1501–1506 (trésor national).',
    auteur: 'Sesshū Tōyō', licence: 'Domaine public',
    source: 'https://commons.wikimedia.org/wiki/File:Sesshu_-_View_of_Ama-no-Hashidate.jpg',
  },
  sengoku: {
    fichier: 'sengoku.webp', largeur: 960, hauteur: 416,
    alt: 'Paravent à six panneaux sur fond doré : la bataille de Nagashino, avec des rangs de fantassins armés de fusils derrière des palissades, des cavaliers, des bannières et une rivière sombre qui serpente.',
    legende: 'Paravent de la bataille de Nagashino (1575), peinture japonaise du XVIIIe siècle, ville de Toyota.',
    auteur: 'Artiste inconnu', licence: 'Domaine public',
    source: 'https://commons.wikimedia.org/wiki/File:Nagashino_Kassen_Zu_Byoubu,_Toyota.jpg',
  },
  edo: {
    fichier: 'edo.webp', largeur: 943, hauteur: 640,
    alt: 'Estampe en couleurs : des passants s’abritent sous des chapeaux et des parapluies de papier jaune sur un pont rouge, sous une averse de traits noirs, avec le mont Fuji, un château et des barques au loin.',
    legende: 'Utagawa Hiroshige, Averse soudaine à Nihonbashi (série Tōto meisho, Lieux célèbres de la capitale de l’Est), estampe, 1833–1834.',
    auteur: 'Utagawa Hiroshige (Metropolitan Museum of Art)', licence: 'CC0',
    source: 'https://commons.wikimedia.org/wiki/File:%E6%9D%B1%E9%83%BD%E5%90%8D%E6%89%80_%E6%97%A5%E6%9C%AC%E6%A9%8B%E3%81%AE%E7%99%BD%E9%9B%A8-Sunshower_at_Nihonbashi_MET_DP123275.jpg',
  },
  meiji: {
    fichier: 'meiji.webp', largeur: 960, hauteur: 458,
    alt: 'Triptyque d’estampe en couleurs : un cortège impérial à l’occidentale, avec une calèche dorée tirée par des chevaux gris et des cavaliers en uniforme, devant un pont de pierre et les murs d’un château.',
    legende: 'Kobayashi Ikuhide, cortège impérial sortant du nouveau palais, triptyque d’estampes, 1889.',
    auteur: 'Kobayashi Ikuhide', licence: 'Domaine public',
    source: 'https://commons.wikimedia.org/wiki/File:Meiji_Emperor_and_Empress_Arriving_in_Tokyo_by_Kobayashi_Ikuhide.JPG',
  },
  guerres: {
    fichier: 'guerres.webp', largeur: 798, hauteur: 575,
    alt: 'Photographie en noir et blanc d’une ville rasée par le séisme de 1923 : des étendues de décombres, quelques maisons encore debout et des poteaux télégraphiques, avec un fleuve ou une baie au fond.',
    legende: 'Ruines après le grand séisme du Kantō, 1er septembre 1923. Photographie de l’époque, bibliothèque centrale de Yokohama.',
    auteur: 'Photographe inconnu (bibliothèque centrale de Yokohama)', licence: 'Domaine public',
    source: 'https://commons.wikimedia.org/wiki/File:Kanto-daishinsai.jpg',
  },
  contemporain: {
    fichier: 'contemporain.webp', largeur: 923, hauteur: 640,
    alt: 'Le dôme de Genbaku à Hiroshima : la carcasse d’un bâtiment en briques dont la coupole n’est plus qu’une armature de métal, au bord d’une rivière, avec des promeneurs sous les arbres et des immeubles modernes derrière.',
    legende: 'Dôme de Genbaku, mémorial de la paix de Hiroshima (inscrit au patrimoine mondial), photographie de 2004.',
    auteur: 'Dan Smith', licence: 'CC BY-SA 2.5',
    source: 'https://commons.wikimedia.org/wiki/File:A-Bomb_Dome.jpg',
  },
});
