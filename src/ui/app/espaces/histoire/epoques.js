// KOTONOHA · HISTOIRE DU JAPON : les treize époques de la carte interactive (#/histoire/carte/<époque>), dans l'ordre. Chaque époque
// regroupe ses chapitres (donnees.js) et nomme ses capitales (lieux.js) ; les lieux affichés sont ceux dont `epoques` a une entrée
// pour elle. Texte original, rédigé pour KOTONOHA.

/** @typedef {{id: string, titre: string, ja: string, bornes: string, resume: string, chapitres: string[], capitales: string[]}} Epoque */
/** @type {readonly Epoque[]} */
export const EPOQUES = Object.freeze([
  {
    id: 'prehistoire', titre: 'Paléolithique et Jōmon', ja: '旧石器{きゅうせっき}・縄文{じょうもん}', bornes: 'vers 38 000 – vers 800 ou 400 av. J.-C.',
    resume: 'Des chasseurs-cueilleurs peuplent l’archipel, encore relié au continent au début de la période. Avec Jōmon viennent les premières poteries du monde et de grands villages permanents.',
    chapitres: ['paleolithique', 'jomon'], capitales: [],
  },
  {
    id: 'yayoi', titre: 'Yayoi et le pays de Wa', ja: '弥生{やよい}', bornes: 'vers 800 ou 400 av. J.-C. – vers 250 ou 300',
    resume: 'La riziculture irriguée et le métal arrivent du continent par Kyūshū. Des villages fortifiés et des chefferies apparaissent ; les annales chinoises parlent du pays de Wa et de sa reine Himiko.',
    chapitres: ['yayoi', 'himiko'], capitales: [],
  },
  {
    id: 'kofun', titre: 'Kofun, le royaume de Yamato', ja: '古墳{こふん}', bornes: 'vers 250 ou 300 – vers 600',
    resume: 'De grands tumulus en trou de serrure marquent la puissance des chefs du Yamato, dans le bassin de Nara et la plaine d’Ōsaka. Leur alliance devient peu à peu une royauté.',
    chapitres: ['kofun'], capitales: [],
  },
  {
    id: 'asuka', titre: 'Asuka', ja: '飛鳥{あすか}', bornes: '538 ou 592 – 710',
    resume: 'Le bouddhisme entre à la cour, qui siège à Asuka. Le prince Shōtoku, puis la réforme de Taika, organisent un État sur le modèle chinois.',
    chapitres: ['asuka', 'taika'], capitales: ['asuka'],
  },
  {
    id: 'nara', titre: 'Nara', ja: '奈良{なら}', bornes: '710 – 794',
    resume: 'Première capitale fixe, Heijō-kyō copie le plan de Chang’an. L’État des codes s’appuie sur le bouddhisme : le grand Bouddha du Tōdai-ji en est le symbole.',
    chapitres: ['nara'], capitales: ['nara'],
  },
  {
    id: 'heian', titre: 'Heian', ja: '平安{へいあん}', bornes: '794 – 1185',
    resume: 'La cour s’installe à Heian-kyō, future Kyōto, pour près de quatre siècles de culture raffinée sous les Fujiwara. Dans les provinces, les guerriers montent en puissance.',
    chapitres: ['heian-debut', 'fujiwara', 'genpei'], capitales: ['kyoto'],
  },
  {
    id: 'kamakura', titre: 'Kamakura', ja: '鎌倉{かまくら}', bornes: '1185 – 1333',
    resume: 'Le premier gouvernement guerrier siège à Kamakura, tandis que la cour reste à Kyōto. Il repousse deux invasions mongoles avant de s’effondrer.',
    chapitres: ['kamakura', 'mongols'], capitales: ['kamakura', 'kyoto'],
  },
  {
    id: 'muromachi', titre: 'Muromachi', ja: '室町{むろまち}', bornes: '1336 – 1467',
    resume: 'Les shōguns Ashikaga gouvernent depuis Kyōto, d’abord face à une cour rivale à Yoshino. Le nō, le zen et l’art du thé s’épanouissent.',
    chapitres: ['muromachi', 'muromachi-culture'], capitales: ['kyoto'],
  },
  {
    id: 'sengoku', titre: 'Provinces en guerre et unification', ja: '戦国{せんごく}・安土桃山{あづちももやま}', bornes: '1467 – 1600',
    resume: 'Après la guerre d’Ōnin, les seigneurs se disputent le pays. Portugais et missionnaires arrivent ; Nobunaga, Hideyoshi puis Ieyasu réunifient l’archipel.',
    chapitres: ['sengoku', 'europeens', 'nobunaga', 'hideyoshi'], capitales: ['kyoto', 'azuchi', 'osaka'],
  },
  {
    id: 'edo', titre: 'Edo', ja: '江戸{えど}', bornes: '1600 ou 1603 – 1868',
    resume: 'Deux siècles et demi de paix sous les Tokugawa, depuis Edo. Les contacts avec l’étranger passent par quelques portes, dont Nagasaki ; les villes et leur culture prospèrent.',
    chapitres: ['ieyasu', 'edo-ordre', 'edo-societe', 'bakumatsu'], capitales: ['edo', 'kyoto'],
  },
  {
    id: 'meiji', titre: 'Meiji', ja: '明治{めいじ}', bornes: '1868 – 1912',
    resume: 'L’empereur s’installe à Tōkyō. Le pays s’industrialise, se dote d’une constitution, annexe Hokkaidō et Okinawa et bâtit un empire colonial.',
    chapitres: ['meiji', 'empire'], capitales: ['edo'],
  },
  {
    id: 'guerres', titre: 'Taishō et Shōwa d’avant-guerre', ja: '大正{たいしょう}・昭和{しょうわ}', bornes: '1912 – 1945',
    resume: 'Une démocratie fragile cède la place au militarisme. La guerre, d’abord en Chine puis dans le Pacifique, s’achève par les bombardements et la défaite.',
    chapitres: ['taisho', 'guerre'], capitales: ['edo'],
  },
  {
    id: 'contemporain', titre: 'Depuis 1945', ja: '戦後{せんご}', bornes: 'depuis 1945',
    resume: 'Occupation, nouvelle constitution, puis croissance rapide font du Japon une grande puissance économique, éprouvée depuis 1990 par la stagnation et les catastrophes.',
    chapitres: ['occupation', 'croissance', 'heisei', 'reiwa'], capitales: ['edo'],
  },
]);

export const EPOQUE_DU_CHAPITRE = Object.freeze(Object.fromEntries(EPOQUES.flatMap((e) => e.chapitres.map((c) => [c, e.id]))));
