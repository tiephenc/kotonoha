// KOTONOHA · HISTOIRE DU JAPON (#/histoire) : fiches « Lieux » de la carte. Textes originaux, recoupés avec Wikipédia (liens
// indiqués dans chaque fiche) ; `epoques` dit le rôle du lieu à chaque époque (affiché sur la carte) ; `⟦n⟧` renvoie au point
// discuté n de `discute`. Ordre : chronologique, selon la première importance historique du lieu.
export const LIEUX = Object.freeze([
  {
    id: 'sannai-maruyama', nom: 'Sannai-Maruyama', ja: '三内丸山{さんないまるやま}', lat: 40.81, lon: 140.70, type: 'site', region: 'préfecture d’Aomori',
    resume: 'Grand village de l’époque Jōmon, habité pendant près de dix-sept siècles, qui montre une société de chasseurs sédentaires bien plus organisée qu’on ne l’imaginait.',
    epoques: { prehistoire: 'grand village jōmon habité pendant près de dix-sept siècles, avec ses maisons, ses sépultures et sa tour à six poteaux.' },
    texte: [
      'Au nord de Honshū, près d’Aomori, Sannai-Maruyama est l’un des plus grands villages de l’époque Jōmon. Il fut occupé, avec des interruptions, d’environ 3900 à 2200 av. J.-C. ⟦1⟧. En 1992, des travaux destinés à un stade de base-ball ont mis au jour des milliers d’objets : le projet a été abandonné et le site conservé.',
      'On y a repéré plus de 800 habitations, de grandes maisons collectives, des fosses de stockage, des sépultures d’adultes et d’enfants, et une tour à six poteaux, reconstituée aujourd’hui. Les habitants vivaient de chasse, de pêche et de cueillette, notamment de châtaignes ; certains chercheurs y voient un début de gestion des arbres ⟦2⟧.',
      'Du jade venu de loin et de l’obsidienne de Hokkaidō ou de Nagano prouvent des échanges à longue distance, sans doute par mer. Le site fait partie des sites jōmon du nord du Japon inscrits à l’UNESCO en 2021. Il invite à ne plus voir les Jōmon comme de simples nomades.',
    ],
    discute: [
      { s: '◇', t: 'Durée et rythme de l’occupation : on retient en général 3900 – 2200 av. J.-C. (Jōmon moyen), mais le village n’était pas peuplé de façon continue.' },
      { s: '※', t: 'Les châtaigniers étaient-ils cultivés ou seulement entretenus ? Les analyses polliniques et génétiques sont interprétées différemment.' },
    ],
    vocab: [['縄文{じょうもん}', 'Jōmon (motif de corde)'], ['遺跡{いせき}', 'site archéologique'], ['竪穴住居{たてあなじゅうきょ}', 'maison semi-enterrée'], ['土器{どき}', 'poterie']],
    personnages: [], recits: [], chapitres: ['jomon'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Sannai_Maruyama'],
  },
  {
    id: 'yoshinogari', nom: 'Yoshinogari', ja: '吉野ヶ里{よしのがり}', lat: 33.32, lon: 130.38, type: 'site', region: 'préfecture de Saga',
    resume: 'Immense village fortifié de l’époque Yayoi, entouré de fossés, où des tombes de chefs et des armes montrent une société hiérarchisée et guerrière.',
    epoques: { yayoi: 'vaste village entouré de fossés et de palissades, dont les tombes de chefs révèlent une société déjà hiérarchisée.' },
    texte: [
      'Dans le nord de Kyūshū, Yoshinogari est le plus grand site fossoyé de l’époque Yayoi. Il couvre environ quarante hectares. On y distingue un grand fossé extérieur, des enceintes plus petites qui protégeaient des habitations et des tours de guet reconstituées. Les fouilles, menées sans interruption depuis 1986, ont révélé une occupation qui commence avant notre ère.',
      'Un tertre de trente mètres sur quarante abritait des jarres funéraires contenant des perles de verre et des poignards de bronze venus de la péninsule coréenne. Ces tombes isolées désignent sans doute des dirigeants. Des squelettes blessés ou décapités, retrouvés ailleurs, évoquent les conflits de l’époque.',
      'Après sa découverte, la presse a parfois présenté Yoshinogari comme la capitale de Yamatai, le royaume de la reine Himiko ⟦1⟧. La plupart des archéologues rejettent cette identification. Le parc historique, ouvert en 1992, reconstitue le village ; certains de ses décors sont des hypothèses plutôt que des certitudes.',
    ],
    discute: [
      { s: '※', t: 'Le lien avec Yamatai fait débat : les médias l’ont popularisé, mais la majorité des archéologues ne le retient pas. L’emplacement de Yamatai reste lui-même discuté.' },
    ],
    vocab: [['弥生{やよい}', 'Yayoi'], ['環濠集落{かんごうしゅうらく}', 'village entouré de fossés'], ['稲作{いなさく}', 'riziculture'], ['卑弥呼{ひみこ}', 'Himiko, reine de Yamatai']],
    personnages: ['himiko'], recits: [], chapitres: ['yayoi', 'himiko'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Site_de_Yoshinogari', 'https://fr.wikipedia.org/wiki/Yoshinogari'],
  },
  {
    id: 'takachiho', nom: 'Takachiho', ja: '高千穂{たかちほ}', lat: 32.71, lon: 131.30, type: 'site', region: 'préfecture de Miyazaki',
    resume: 'Bourg de montagne du Kyūshū que la tradition mythologique désigne comme le lieu de descente de Ninigi, petit-fils d’Amaterasu et ancêtre des empereurs.',
    epoques: { yayoi: 'cadre légendaire de la descente de Ninigi, ancêtre des souverains, que les chroniques situent aux temps les plus anciens.' },
    texte: [
      'Takachiho est une petite ville du centre de Kyūshū, au bord de la rivière Gokase, au pied de montagnes boisées. Le Kojiki et le Nihon shoki racontent que Ninigi, petit-fils d’Amaterasu, serait descendu du ciel sur une cime appelée Takachiho, avec les trois trésors sacrés ⟦1⟧. Plusieurs lieux de la région revendiquent ce récit.',
      'La tradition place aussi dans les environs d’autres épisodes de la mythologie. On y vénère la grotte où Amaterasu se serait cachée, et le sanctuaire de Takachiho, près d’un sommet volcanique, évoque la descente de la lignée divine. Les mythes sont ici des repères culturels, non des faits historiques.',
      'Aujourd’hui, des danses rituelles, 神楽{かぐら}, sont données dans les sanctuaires du bourg pendant l’automne et l’hiver. Le lieu attire des visiteurs pour ses gorges, ses sanctuaires et son atmosphère. Pour l’historien, Takachiho dit surtout comment le Japon ancien a situé ses origines dans un décor de montagnes.',
    ],
    discute: [
      { s: '△', t: 'Le mont Takachiho de la descente de Ninigi est localisé différemment selon les traditions : la région de Takachiho et le massif de Kirishima en Kyūshū se disputent cet honneur. Il s’agit d’une tradition légendaire.' },
    ],
    vocab: [['神話{しんわ}', 'mythe'], ['神楽{かぐら}', 'danse sacrée shintō'], ['天孫降臨{てんそんこうりん}', 'descente du petit-fils du ciel'], ['山{やま}', 'montagne']],
    personnages: [], recits: ['tenson', 'amaterasu', 'shinto'], chapitres: ['lire', 'kofun'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Takachiho'],
  },
  {
    id: 'izumo', nom: 'Izumo', ja: '出雲大社{いずもたいしゃ}', lat: 35.40, lon: 132.69, type: 'sanctuaire', region: 'préfecture de Shimane',
    resume: 'Grand sanctuaire consacré à Ōkuninushi, où se réunissent selon la tradition les kami du Japon en octobre, au cœur d’une région riche en mythes.',
    epoques: {
      yayoi: 'région dont les épées et cloches de bronze enfouies attestent une puissance locale avant la naissance de l’État.',
      kofun: 'région dotée de tumulus et de chefs puissants, que les mythes décrivent comme le domaine d’Ōkuninushi.',
      edo: 'sanctuaire reconstruit en 1744, centre de pèlerinage où l’on vient prier pour les mariages et les rencontres.',
    },
    texte: [
      'Dans l’ancienne province d’Izumo, côté mer du Japon, se dresse le sanctuaire d’Izumo, dédié à Ōkuninushi, le kami qui, selon le Kojiki, céda le « pays » aux descendants d’Amaterasu. Son bâtiment principal mesure environ vingt-quatre mètres de haut ; la tradition affirme qu’il fut jadis bien plus élevé, et de gros poteaux retrouvés à proximité vont dans ce sens ⟦1⟧.',
      'Le dixième mois du calendrier ancien, on croit que les kami du pays se rassemblent ici : partout ailleurs on l’appelle « mois sans dieux », 神無月{かんなづき}, mais à Izumo c’est le « mois des dieux présents ». Le sanctuaire est aussi réputé pour les unions heureuses. Le bâtiment actuel date de 1744 et il est classé trésor national.',
      'Dès l’Antiquité, la région a pesé : en 1984, plus de trois cents épées de bronze ont été retrouvées enterrées au même endroit à Kōjindani, et le Izumo no kuni fudoki, rédigé au VIIIe siècle, conserve ses légendes. Les liens exacts avec le pouvoir de Yamato restent discutés.',
    ],
    discute: [
      { s: '※', t: 'La hauteur ancienne du bâtiment principal (jusqu’à 48 mètres selon une hypothèse) est débattue ; les poteaux découverts en 2000 soutiennent l’idée d’un édifice très haut, sans la trancher.' },
    ],
    vocab: [['神社{じんじゃ}', 'sanctuaire shintō'], ['神無月{かんなづき}', 'dixième mois (mois sans dieux)'], ['縁結{えんむす}び', 'mise en relation, union (mariage, rencontres)'], ['神{かみ}', 'kami, divinité']],
    personnages: [], recits: ['okuninushi', 'susanoo', 'shinto'], chapitres: ['yayoi', 'kofun'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Izumo-taisha'],
  },
  {
    id: 'ise', nom: 'Ise', ja: '伊勢神宮{いせじんぐう}', lat: 34.46, lon: 136.73, type: 'sanctuaire', region: 'préfecture de Mie',
    resume: 'Principal sanctuaire shintō, dédié à Amaterasu, reconstruit à l’identique tous les vingt ans depuis la fin du VIIe siècle selon la tradition.',
    epoques: {
      kofun: 'sanctuaire dont la tradition fait remonter la fondation à ces temps anciens, consacré à la déesse solaire de la lignée impériale.',
      asuka: 'sanctuaire de la lignée impériale, dont la reconstruction régulière aurait été instituée vers 690 sous Tenmu et Jitō.',
      edo: 'but de pèlerinage immense pour toutes les classes sociales, jusqu’à plusieurs millions de visiteurs lors de certaines années.',
    },
    texte: [
      'Le sanctuaire d’Ise est formé de deux ensembles principaux : le Naikū, « sanctuaire intérieur », consacré à la déesse solaire Amaterasu, et le Gekū, « sanctuaire extérieur », dédié à Toyouke, déesse de la nourriture, à environ quatre kilomètres. La tradition lui attribue le miroir sacré, l’un des trois trésors impériaux, mais personne ne le montre.',
      'Tous les vingt ans, les bâtiments sont reconstruits à l’identique à côté des anciens, selon un rite appelé 式年遷宮{しきねんせんぐう}. L’usage aurait été décidé à la demande de l’empereur Tenmu, après 672, et la première cérémonie date traditionnellement d’environ 690 ⟦1⟧. La dernière, la soixante-deuxième, a eu lieu en 2013.',
      'À l’époque d’Edo, les pèlerinages à Ise sont devenus un phénomène de masse : des foules de gens du commun, parfois sans autorisation de leur maître, partaient sur les routes. Ise reste aujourd’hui le sanctuaire le plus lié à la maison impériale, et un lieu central du shintō.',
    ],
    discute: [
      { s: '◇', t: 'Date de la première reconstruction : vers 690 sous l’impératrice Jitō selon la tradition ; l’origine exacte du système est mal documentée et son ancienneté est parfois contestée.' },
    ],
    vocab: [['神宮{じんぐう}', 'grand sanctuaire shintō'], ['天照大御神{あまてらすおおみかみ}', 'Amaterasu, déesse solaire'], ['参拝{さんぱい}', 'visite de dévotion'], ['鏡{かがみ}', 'miroir']],
    personnages: ['tenmu'], recits: ['amaterasu', 'tenson', 'shinto'], chapitres: ['asuka', 'edo-societe'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Sanctuaire_d%27Ise'],
  },
  {
    id: 'usa', nom: 'Usa', ja: '宇佐神宮{うさじんぐう}', lat: 33.53, lon: 131.35, type: 'sanctuaire', region: 'préfecture d’Ōita',
    resume: 'Sanctuaire d’origine de Hachiman, kami des guerriers et protecteur du pays, dont plus de quarante mille sanctuaires descendent aujourd’hui.',
    epoques: {
      nara: 'sanctuaire dont l’esprit de Hachiman est porté à Nara en 749 pour protéger la construction du grand Bouddha du Tōdai-ji.',
      heian: 'sanctuaire de premier rang, consulté par la cour pour des oracles et lié à des temples bouddhiques voisins.',
    },
    texte: [
      'Dans le nord-est de Kyūshū, le sanctuaire d’Usa est dédié à Hachiman, associé à l’empereur Ōjin, à l’impératrice Jingū et à une déesse. Les premiers documents situent sa fondation dans les années 710 ou 720 ⟦1⟧. Plus de quarante mille sanctuaires de Hachiman, dans tout le pays, se disent issus de celui-ci.',
      'Usa tient un rôle important au VIIIe siècle. En 749, son esprit est porté jusqu’à Nara pour garantir la fonte du grand Bouddha du Tōdai-ji : l’une des premières preuves de l’alliance entre kami et bouddhas. Plus tard, à l’époque de l’impératrice Shōtoku, un oracle d’Usa fut décisif dans l’affaire du moine Dōkyō, qui aurait aspiré au trône.',
      'Hachiman devient ensuite le protecteur des guerriers : les Minamoto en font leur kami, et Kamakura aura son propre sanctuaire de Hachiman. Les bâtiments actuels datent du milieu du XIXe siècle ; le sanctuaire a conservé une fête, 放生会{ほうじょうえ}, d’origine bouddhique qui libère des animaux. Ce lien ancien avec la guerre explique pourquoi le nom de Hachiman apparaît encore aujourd’hui dans tant de noms de lieux et de sanctuaires du pays.',
    ],
    discute: [
      { s: '◇', t: 'Date de fondation : 725 d’après l’usage courant, mais des documents placent les débuts sous l’ère Wadō (708 – 715).' },
    ],
    vocab: [['八幡{はちまん}', 'Hachiman, kami de la guerre'], ['神託{しんたく}', 'oracle'], ['大仏{だいぶつ}', 'grand Bouddha (statue)'], ['武士{ぶし}', 'guerrier']],
    personnages: ['shomu'], recits: ['jingu', 'shinbutsu', 'shinto'], chapitres: ['nara'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Usa_Jingū', 'https://fr.wikipedia.org/wiki/Usa_(Ōita)'],
  },
  {
    id: 'sakai', nom: 'Sakai', ja: '堺{さかい}', lat: 34.57, lon: 135.49, type: 'ville', region: 'préfecture d’Ōsaka',
    resume: 'Ville portuaire où se dresse le plus grand tumulus du Japon, devenue au Moyen Âge un port marchand autonome, patrie de Sen no Rikyū.',
    epoques: {
      kofun: 'site des immenses tumulus de Mozu, dont celui attribué à Nintoku, la plus vaste tombe du Japon.',
      muromachi: 'port marchand actif dans le commerce avec la Chine et le monde, qui s’administre peu à peu lui-même.',
      sengoku: 'cité marchande semi-autonome, centre d’armes à feu et de thé, courtisée puis soumise par Nobunaga.',
    },
    texte: [
      'Sakai, au bord de la baie d’Ōsaka, abrite les tumulus de Mozu. Le plus grand, le kofun de Daisen, en forme de trou de serrure, est traditionnellement attribué à l’empereur Nintoku. Il couvre une surface parmi les plus vastes du monde pour une tombe ; l’Agence de la maison impériale le gère comme sépulture, ce qui limite les fouilles ⟦1⟧.',
      'Au Moyen Âge, Sakai devient l’un des grands ports du pays et une ville marchande dirigée par des notables, qui la tiennent à l’écart des conflits. Des missionnaires l’ont comparée à Venise. Après l’arrivée des Européens, on y fabrique des fusils à mèche ; Oda Nobunaga la soumet en 1569 et lève sur elle de lourdes taxes.',
      'La ville est aussi liée au thé : Sen no Rikyū, qui a fixé les principes de la cérémonie, y est né. Rasée en 1615 lors du siège d’Ōsaka et bombardée en 1945, elle a été reconstruite. Les tumulus de Mozu-Furuichi ont été inscrits à l’UNESCO en 2019.',
    ],
    discute: [
      { s: '※', t: 'Attribution du kofun de Daisen à Nintoku : elle repose sur les chroniques et une classification administrative ; l’archéologie, limitée par l’interdiction de fouiller, ne la confirme pas.' },
    ],
    vocab: [['古墳{こふん}', 'tumulus'], ['港{みなと}', 'port'], ['茶{ちゃ}の湯{ゆ}', 'cérémonie du thé'], ['商人{しょうにん}', 'marchand']],
    personnages: ['sen-no-rikyu', 'oda-nobunaga'], recits: [], chapitres: ['kofun', 'muromachi', 'sengoku'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Sakai'],
  },
  {
    id: 'asuka', nom: 'Asuka', ja: '飛鳥{あすか}', lat: 34.47, lon: 135.82, type: 'site', region: 'préfecture de Nara',
    resume: 'Vallée du Yamato qui fut le centre politique et religieux du Japon aux VIe et VIIe siècles, avec ses premiers temples et ses palais.',
    epoques: {
      kofun: 'région du Yamato où les clans puissants construisent des tumulus avant de s’y fixer durablement.',
      asuka: 'siège de la cour pendant près d’un siècle, avec les premiers temples bouddhiques et les grandes réformes.',
    },
    texte: [
      'Asuka est une vallée au sud de Nara, aujourd’hui un village. Pendant les VIe et VIIe siècles, les souverains y établissent successivement leurs palais ; on parle de « l’époque d’Asuka ». C’est là que, selon la tradition, le bouddhisme est reçu, que les Soga s’imposent et que le prince Shōtoku œuvre au gouvernement.',
      'Le temple Asuka-dera, fondé par Soga no Umako à la fin du VIe siècle, abrite l’une des plus anciennes statues du Bouddha du pays. Des vestiges de palais ont été fouillés, ainsi que le tumulus d’Ishibutai, dont la chambre de pierre est l’une des plus grandes du Japon. Le tumulus de Takamatsuzuka, voisin, conserve des peintures murales.',
      'La capitale quitte la vallée en 694, pour Fujiwara-kyō, puis pour Heijō-kyō (Nara) en 710. Le site garde cependant un sens fort : on y lit les débuts de l’État japonais ⟦1⟧. Les « anciennes capitales d’Asuka et de Fujiwara » sont proposées au patrimoine mondial. Les pierres de Saruishi, énigmatiques, et le tumulus d’Ishibutai attirent aujourd’hui des visiteurs et des archéologues.',
    ],
    discute: [
      { s: '◇', t: 'Dates de l’époque : le début varie selon l’arrivée du bouddhisme (538 ou 552) ou le règne de Suiko (592) ; Fujiwara-kyō est capitale de 694 à 710.' },
    ],
    vocab: [['飛鳥時代{あすかじだい}', 'époque d’Asuka'], ['宮{みや}', 'palais'], ['都{みやこ}', 'capitale'], ['仏像{ぶつぞう}', 'statue bouddhique']],
    personnages: ['shotoku', 'soga-umako', 'tenji', 'tenmu'], recits: ['bouddhisme'], chapitres: ['kofun', 'asuka', 'taika'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Asuka_(Nara)'],
  },
  {
    id: 'horyuji', nom: 'Hōryū-ji', ja: '法隆寺{ほうりゅうじ}', lat: 34.61, lon: 135.73, type: 'temple', region: 'préfecture de Nara',
    resume: 'Temple fondé selon la tradition par le prince Shōtoku en 607, qui conserve certains des plus anciens bâtiments en bois du monde.',
    epoques: {
      asuka: 'temple lié au prince Shōtoku, fondé vers 607, et premier grand monument du bouddhisme japonais.',
      nara: 'temple reconstruit après l’incendie du VIIe siècle, qui garde des statues et des peintures majeures de l’époque.',
    },
    texte: [
      'À Ikaruga, près de Nara, le Hōryū-ji aurait été fondé en 607 par l’impératrice Suiko et le prince Shōtoku, en accomplissement d’un vœu de l’empereur Yōmei. Des artisans venus de Baekje auraient dirigé les premiers travaux. On le tient pour le premier grand temple de l’école japonaise.',
      'Un incendie, peut-être provoqué par la foudre en 670, a détruit les bâtiments d’origine ⟦1⟧. L’ensemble a été relevé ; le pavillon principal, la pagode à cinq étages et la porte centrale datent de l’époque d’Asuka et sont considérés comme les plus anciennes constructions en bois du monde. Elles ont survécu aux séismes grâce à une charpente souple.',
      'Les peintures du pavillon principal ont brûlé en 1949 : cet accident a conduit à la loi de 1950 sur la protection des biens culturels. En 1993, le Hōryū-ji est devenu, avec le site proche de Hōryū-ji, le premier bien du Japon inscrit à l’UNESCO. Il illustre à la fois la fragilité du patrimoine en bois et l’effort fait au Japon pour le protéger, depuis les lois du milieu du XXe siècle.',
    ],
    discute: [
      { s: '※', t: 'Reconstruction : on a longtemps débattu de savoir si les bâtiments actuels sont ceux de 607 ou une reconstruction postérieure à 670 ; la plupart des spécialistes retiennent la seconde hypothèse.' },
    ],
    vocab: [['五重塔{ごじゅうのとう}', 'pagode à cinq étages'], ['金堂{こんどう}', 'pavillon principal'], ['木造{もくぞう}', 'en bois'], ['世界遺産{せかいいさん}', 'patrimoine mondial']],
    personnages: ['shotoku', 'soga-umako'], recits: ['bouddhisme'], chapitres: ['asuka', 'nara'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Hōryū-ji'],
  },
  {
    id: 'nara', nom: 'Nara / Heijō-kyō', ja: '奈良{なら}', lat: 34.69, lon: 135.84, type: 'capitale', region: 'préfecture de Nara',
    resume: 'Première capitale fixe du Japon (710 – 784), bâtie sur le modèle chinois, qui garde le Tōdai-ji et son grand Bouddha.',
    epoques: {
      kofun: 'région des tumulus de Saki, au nord du bassin de Yamato, proche du centre du pouvoir.',
      nara: 'capitale de 710 à 784, ville de temples où l’on coule le grand Bouddha du Tōdai-ji.',
      heian: 'ancienne capitale restée riche en temples puissants, comme le Kōfuku-ji, proche des Fujiwara.',
    },
    texte: [
      'En 710, la cour s’installe à Heijō-kyō, une capitale en damier inspirée de Chang’an, la grande ville chinoise des Tang. Elle y restera jusqu’en 784. L’aristocratie, les fonctionnaires et les moines s’y concentrent. Les chroniques, les premiers poèmes du Man’yōshū et les codes de lois datent de cette époque.',
      'L’empereur Shōmu fait fondre un colossal Bouddha de bronze au Tōdai-ji, dont la consécration a lieu en 752. Le chantier mobilise des milliers de personnes et marque la volonté de protéger l’État par le bouddhisme. Le moine Ganjin, venu de Chine, enseigne la discipline monastique à Nara au VIIIe siècle.',
      'Quand la cour part, les grands temples demeurent. Aujourd’hui, Nara est une ville paisible où des cerfs en liberté se promènent dans le parc, jadis considérés comme sacrés. Ses monuments historiques ont été inscrits à l’UNESCO en 1998. Les Taira avaient incendié la ville en 1180, ce qui a nécessité de nombreuses reconstructions ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Date de l’inauguration du grand Bouddha : la cérémonie des « yeux » est fixée en 752 ; l’achèvement du bâtiment actuel est plus tardif et il a été reconstruit après 1180 et 1567.' },
    ],
    vocab: [['奈良時代{ならじだい}', 'époque de Nara'], ['大仏{だいぶつ}', 'grand Bouddha (statue)'], ['鹿{しか}', 'cerf'], ['平城京{へいじょうきょう}', 'capitale de Heijō']],
    personnages: ['shomu', 'ganjin'], recits: ['bouddhisme'], chapitres: ['nara'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Nara'],
  },
  {
    id: 'dazaifu', nom: 'Dazaifu', ja: '太宰府{だざいふ}', lat: 33.52, lon: 130.53, type: 'ville', region: 'préfecture de Fukuoka',
    resume: 'Siège de l’administration impériale de Kyūshū, chargé de la défense et de la diplomatie, puis lieu d’exil de Sugawara no Michizane.',
    epoques: {
      asuka: 'poste fortifié créé après la défaite de 663 pour défendre le Kyūshū contre une invasion venue du continent.',
      nara: 'quartier général de l’administration du Kyūshū, qui reçoit les envoyés étrangers et surveille les côtes.',
      heian: 'ville où Sugawara no Michizane est exilé en 901 et où se développe son culte sous le nom de Tenjin.',
    },
    texte: [
      'Dazaifu, au sud-est de Fukuoka, fut du VIIe siècle au Moyen Âge le « gouvernement général » du Kyūshū. Après la défaite japonaise face aux armées Tang et Silla en 663, la cour renforce ses défenses : on y creuse des fossés et on bâtit des forteresses. Le site contrôle aussi les contacts avec la Corée et la Chine.',
      'Sugawara no Michizane, lettré écarté de la cour de Kyōto, y est envoyé en 901 et meurt en 903. Une légende raconte que des malheurs frappent la capitale après sa mort ; on l’apaise en le vénérant comme Tenjin. Le sanctuaire Dazaifu Tenman-gū est construit autour de sa tombe et reste l’un des principaux sanctuaires de Tenjin.',
      'La charge de gouverneur général a perdu sa substance vers la fin de l’époque de Heian, mais le nom est resté. Aujourd’hui, étudiants et familles viennent y demander la réussite aux examens, ce qui en fait un lieu familier de quiconque prépare une épreuve, JLPT compris.',
    ],
    discute: [],
    vocab: [['学問{がくもん}の神{かみ}', 'kami du savoir'], ['梅{うめ}', 'prunier'], ['合格{ごうかく}', 'réussite à un examen'], ['流罪{るざい}', 'exil']],
    personnages: ['sugawara-michizane'], recits: ['onryo', 'shinto'], chapitres: ['heian-debut', 'asuka'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Dazaifu'],
  },
  {
    id: 'kyoto', nom: 'Kyōto / Heian-kyō', ja: '京都{きょうと}', lat: 35.01, lon: 135.77, type: 'capitale', region: 'préfecture de Kyōto',
    resume: 'Capitale impériale de 794 à 1868, ville de la cour, des temples et des arts, dont le centre fut détruit lors de la guerre d’Ōnin.',
    epoques: {
      heian: 'capitale fondée en 794 sous Kanmu, théâtre de la vie de cour, des Fujiwara et de la littérature.',
      kamakura: 'résidence de la cour, restée la capitale impériale tandis que le pouvoir militaire siège à Kamakura.',
      muromachi: 'siège des shōguns Ashikaga, dans le quartier de Muromachi, centre des arts, du nō et du zen.',
      sengoku: 'ville détruite par la guerre d’Ōnin, puis reprise en main par Nobunaga et Hideyoshi.',
      edo: 'résidence de l’empereur et de la cour, surveillée par le shogunat, et grande ville d’artisans, de temples et d’édition.',
    },
    texte: [
      'En 794, l’empereur Kanmu transfère la capitale à Heian-kyō, « capitale de la paix et de la tranquillité », après l’échec de Nagaoka. La ville suit un plan en damier, avec le palais au nord et une grande avenue centrale. Elle restera capitale impériale jusqu’en 1868, même quand le pouvoir réel est ailleurs.',
      'Sous les Heian, la cour y produit une vie de salons : le Dit du Genji, l’Oreiller de Sei Shōnagon, les poèmes. Les Fujiwara y gouvernent. Au XIVe siècle, Ashikaga Yoshimitsu installe sa résidence à Muromachi (1378) ; la ville devient centre des arts. La guerre d’Ōnin (1467 – 1477) la saccage et la plus grande part de ses habitants la quittent.',
      'Reconstruite à la fin du XVIe siècle, Kyōto perd son rôle politique au profit d’Edo après 1600 mais garde son prestige. Les monuments historiques de l’ancienne Kyōto ont été inscrits à l’UNESCO en 1994. Dans la ville, les noms de rues, de temples et de fêtes conservent la mémoire de ces siècles ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Fin de la fonction de capitale : l’empereur s’installe à Edo (rebaptisée Tōkyō) en 1868 ; aucun texte ne déclare formellement Kyōto déchue, d’où des débats sur le statut de « capitale ».' },
    ],
    vocab: [['都{みやこ}', 'capitale'], ['御所{ごしょ}', 'palais impérial'], ['祇園祭{ぎおんまつり}', 'fête de Gion'], ['寺{てら}', 'temple']],
    personnages: ['kanmu', 'fujiwara-michinaga', 'murasaki-shikibu', 'sei-shonagon', 'ashikaga-yoshimitsu', 'zeami'], recits: ['onmyodo', 'onryo'], chapitres: ['heian-debut', 'fujiwara', 'muromachi', 'muromachi-culture'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Kyoto'],
  },
  {
    id: 'hieizan', nom: 'Mont Hiei', ja: '比叡山{ひえいざん}', lat: 35.07, lon: 135.84, type: 'montagne', region: 'préfectures de Kyōto et de Shiga',
    resume: 'Montagne au nord-est de Kyōto, siège de l’Enryaku-ji, monastère de l’école Tendai, qui devint une puissance religieuse et militaire.',
    epoques: {
      heian: 'monastère Tendai fondé par Saichō en 788, protecteur symbolique de la capitale et école de futurs maîtres.',
      kamakura: 'foyer où se forment Dōgen, Shinran et Nichiren, fondateurs de nouvelles écoles bouddhiques.',
      sengoku: 'forteresse monastique incendiée par Oda Nobunaga en 1571 pour briser ses moines-soldats.',
    },
    texte: [
      'Le mont Hiei domine Kyōto au nord-est, à 848 mètres. Saichō y fonde en 788 un ermitage qui devient l’Enryaku-ji, centre de l’école Tendai. Placé dans la direction jugée dangereuse par la géomancie, le monastère protège symboliquement la capitale nouvelle. Il compte des milliers de bâtiments répartis en trois zones.',
      'Au fil des siècles, l’établissement grandit, possède des terres et lève ses propres moines armés, les 僧兵{そうへい}. Ils descendent en procession dans Kyōto pour imposer leurs demandes. Plusieurs fondateurs d’écoles du bouddhisme de Kamakura, dont Shinran, Dōgen et Nichiren, ont étudié sur le mont Hiei avant de s’en détacher.',
      'En 1571, Oda Nobunaga fait brûler les édifices de la montagne, accusée d’avoir soutenu ses ennemis ; les récits parlent de nombreux morts, dont le chiffre est discuté ⟦1⟧. Le monastère a été reconstruit sous Hideyoshi et les Tokugawa. Il est aujourd’hui inscrit à l’UNESCO avec les monuments de Kyōto.',
    ],
    discute: [
      { s: '※', t: 'Nombre de victimes de 1571 : les sources anciennes avancent plusieurs milliers de morts, mais les fouilles ne retrouvent pas de traces d’une destruction aussi totale ; l’ampleur reste discutée.' },
    ],
    vocab: [['天台宗{てんだいしゅう}', 'école Tendai'], ['僧侶{そうりょ}', 'moine bouddhiste'], ['山{やま}', 'montagne'], ['修行{しゅぎょう}', 'ascèse, entraînement']],
    personnages: ['saicho', 'oda-nobunaga', 'dogen', 'shinran', 'nichiren'], recits: ['esoterique', 'bouddhisme'], chapitres: ['heian-debut', 'kamakura', 'nobunaga'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Mont_Hiei'],
  },
  {
    id: 'koyasan', nom: 'Mont Kōya', ja: '高野山{こうやさん}', lat: 34.21, lon: 135.58, type: 'montagne', region: 'préfecture de Wakayama',
    resume: 'Montagne sacrée où Kūkai fonda en 816 le monastère du Shingon, avec un immense cimetière autour de son mausolée.',
    epoques: {
      heian: 'monastère fondé en 816 par Kūkai, centre du bouddhisme Shingon, où l’on enterre peu à peu les fidèles.',
      sengoku: 'communauté de temples puissante que Hideyoshi soumet en 1585 avant de lui laisser ses terres.',
      edo: 'montagne de pèlerinage et de cimetières, où daimyō et lignées se font ériger des tombes.',
    },
    texte: [
      'En 816, l’empereur Saga autorise Kūkai à fonder un ermitage sur le mont Kōya, dans la péninsule de Kii. Il en fait le centre du Shingon, le bouddhisme ésotérique qu’il a rapporté de Chine. Le Kongōbu-ji, temple principal, supervise aujourd’hui des milliers de temples de l’école.',
      'Selon la croyance, Kūkai n’est pas mort mais médite dans son mausolée de l’Okunoin, au bout d’une allée bordée de cryptomères. Des fidèles voulurent reposer près de lui : près de deux cent mille tombes se pressent maintenant dans ce cimetière, des seigneurs aux entreprises modernes.',
      'La montagne devint, comme les routes de Kumano, un pèlerinage très fréquenté. Une cinquantaine de monastères offrent aux visiteurs le gîte et les repas végétariens, 宿坊{しゅくぼう}. Le site est inscrit à l’UNESCO depuis 2004, avec les chemins de pèlerinage de la péninsule de Kii. La visite se fait souvent en suivant une longue allée de cryptomères, et les pèlerins y suivent des horaires de prière réguliers, très tôt le matin.',
    ],
    discute: [
      { s: '△', t: 'La croyance en la « méditation éternelle » de Kūkai (入定{にゅうじょう}) est une tradition de l’école, non un fait vérifiable.' },
    ],
    vocab: [['真言宗{しんごんしゅう}', 'école Shingon'], ['墓{はか}', 'tombe'], ['宿坊{しゅくぼう}', 'hébergement dans un temple'], ['巡礼{じゅんれい}', 'pèlerinage']],
    personnages: ['kukai'], recits: ['esoterique', 'bouddhisme'], chapitres: ['heian-debut', 'hideyoshi'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Mont_Kōya'],
  },
  {
    id: 'kumano', nom: 'Kumano', ja: '熊野{くまの}', lat: 33.84, lon: 135.77, type: 'sanctuaire', region: 'préfecture de Wakayama',
    resume: 'Région montagneuse de la péninsule de Kii, avec ses trois grands sanctuaires et ses chemins de pèlerinage fréquentés par les empereurs retirés.',
    epoques: {
      heian: 'but de pèlerinages de la cour et des empereurs retirés, qui y voient une terre de kami et de bouddhas.',
      kamakura: 'pèlerinage encore très suivi, où les guerriers et le peuple rejoignent nobles et moines.',
      edo: 'chemins fréquentés par de nombreux pèlerins, souvent en route vers Ise.',
    },
    texte: [
      'Kumano désigne un massif forestier de la péninsule de Kii, où se trouvent trois grands sanctuaires : Hongū, Hayatama et Nachi. Pendant des siècles, ils furent associés à des bouddhas : le lieu est un bon exemple du mélange de kami et de bouddhas. On y vénère aussi la cascade de Nachi.',
      'Aux XIe et XIIe siècles, les empereurs retirés effectuent de nombreux pèlerinages à Kumano, parfois des dizaines. Le chemin, 熊野古道{くまのこどう}, relie Kyōto aux sanctuaires en une longue marche. Des routes secondaires viennent de Kōya et d’Ise. Les pèlerins en profitent pour se purifier dans les sources chaudes de Yunomine.',
      'Le réseau de chemins, avec Kōya et Yoshino, est inscrit à l’UNESCO depuis 2004 comme paysage culturel sacré. Il est aujourd’hui parcouru par des marcheurs du monde entier, qui reprennent à pied un pèlerinage vieux de mille ans. Pour un apprenant, c’est aussi un bon lieu où rencontrer des mots courants, comme 道{みち}, le chemin, ou 巡礼{じゅんれい}, le pèlerinage, qui reviennent dans les récits de voyage.',
    ],
    discute: [],
    vocab: [['巡礼{じゅんれい}', 'pèlerinage'], ['滝{たき}', 'cascade'], ['温泉{おんせん}', 'source chaude'], ['道{みち}', 'chemin']],
    personnages: ['shirakawa'], recits: ['shinbutsu', 'shinto', 'bouddhisme'], chapitres: ['fujiwara', 'kamakura'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Kumano_Kodō'],
  },
  {
    id: 'itsukushima', nom: 'Itsukushima / Miyajima', ja: '厳島{いつくしま}', lat: 34.30, lon: 132.32, type: 'sanctuaire', region: 'préfecture de Hiroshima',
    resume: 'Île sacrée de la mer Intérieure, où le sanctuaire aux pilotis et son grand torii dans l’eau doivent beaucoup à Taira no Kiyomori.',
    epoques: {
      heian: 'sanctuaire que Taira no Kiyomori protège et agrandit au XIIe siècle, au sommet de la puissance des Taira.',
      sengoku: 'lieu de la bataille de 1555, où Mōri Motonari écrase les Sue et s’impose dans l’ouest du Japon.',
    },
    texte: [
      'L’île d’Itsukushima, plus connue sous le nom de Miyajima, est une île sacrée de la mer Intérieure. Son sanctuaire, construit sur pilotis, semble flotter à marée haute. On dit que, par respect pour les kami, ni naissance ni enterrement n’y sont autorisés. Le grand torii, planté dans la mer, est l’une des images les plus connues du Japon.',
      'La tradition fait remonter le sanctuaire à la fin du VIe siècle, mais c’est Taira no Kiyomori, au XIIe siècle, qui le protège, le dote d’offrandes et fait bâtir l’ensemble dans l’état proche de l’actuel ⟦1⟧. Il y voyait un soutien pour ses navires et pour sa famille. Les bâtiments actuels remontent pour l’essentiel au XIIIe siècle et à des reconstructions ultérieures.',
      'En 1555, le seigneur Mōri Motonari y remporte, par surprise, une victoire sur Sue Harukata. Le sanctuaire a été inscrit à l’UNESCO en 1996. Après le bombardement de Hiroshima, l’île, proche de la ville, est devenue un lieu de promenade et de mémoire des temps plus anciens.',
    ],
    discute: [
      { s: '◇', t: 'Fondation : la tradition la place en 593 (époque de Suiko) ; les documents sûrs commencent plus tard, et le rôle de Kiyomori au XIIe siècle est mieux établi.' },
    ],
    vocab: [['鳥居{とりい}', 'portique d’un sanctuaire'], ['島{しま}', 'île'], ['潮{しお}', 'marée'], ['平氏{へいし}', 'clan Taira']],
    personnages: ['taira-kiyomori'], recits: ['shinto'], chapitres: ['genpei', 'sengoku'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Itsukushima'],
  },
  {
    id: 'hiraizumi', nom: 'Hiraizumi', ja: '平泉{ひらいずみ}', lat: 39.00, lon: 141.10, type: 'ville', region: 'préfecture d’Iwate',
    resume: 'Capitale prospère des Fujiwara du Nord aux XIe et XIIe siècles, ville de temples dorés, détruite après la défaite face à Yoritomo.',
    epoques: {
      heian: 'capitale des Fujiwara du Nord, rivale en richesse de Kyōto, avec ses temples dorés et ses jardins.',
      kamakura: 'ville incendiée par les troupes de Yoritomo à la fin du XIIe siècle, où meurt Yoshitsune.',
    },
    texte: [
      'Dans le nord de Honshū, Hiraizumi fut la base d’une famille de chefs locaux, les Fujiwara du Nord (Ōshū Fujiwara), à partir de Kiyohira, mort en 1128. Grâce à l’or, aux chevaux et au commerce avec le nord, la ville devint l’une des plus riches du Japon au XIIe siècle ; on l’a comparée à Kyōto.',
      'Le Chūson-ji, avec son pavillon doré, Konjiki-dō, reflète la dévotion à la Terre pure et la volonté de bâtir un royaume de paix après des guerres sanglantes. Les jardins de Mōtsū-ji comptent parmi les plus anciens du Japon. Le site est inscrit à l’UNESCO depuis 2011.',
      'Minamoto no Yoshitsune, poursuivi par son frère Yoritomo, trouve refuge chez Hidehira. Après la mort de celui-ci, ses fils livrent ou affrontent Yoshitsune, qui meurt en 1189 selon la tradition. Yoritomo attaque alors Hiraizumi et la brûle. Le lieu devient un symbole de gloire éphémère. Le poète Matsuo Bashō, passant par là en 1689, y écrira un haïku sur les herbes d’été, seul souvenir du rêve des guerriers d’autrefois.',
    ],
    discute: [
      { s: '◇', t: 'La mort de Yoshitsune est datée de 1189 (Azuma kagami) ; les circonstances exactes de sa fin, et sa survie légendaire en Ezo, relèvent de la légende.' },
    ],
    vocab: [['金色堂{こんじきどう}', 'pavillon doré'], ['極楽浄土{ごくらくじょうど}', 'Terre pure'], ['奥州{おうしゅう}', 'nord-est du Japon'], ['夏草{なつくさ}', 'herbes d’été']],
    personnages: ['minamoto-yoshitsune', 'minamoto-yoritomo'], recits: ['terre-pure', 'benkei'], chapitres: ['fujiwara', 'genpei'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Hiraizumi'],
  },
  {
    id: 'kamakura', nom: 'Kamakura', ja: '鎌倉{かまくら}', lat: 35.32, lon: 139.55, type: 'capitale', region: 'préfecture de Kanagawa',
    resume: 'Siège du premier shogunat, de 1185 ou 1192 à 1333, ville de samouraïs et de temples zen entre mer et collines.',
    epoques: {
      kamakura: 'siège du shogunat de Minamoto no Yoritomo et des régents Hōjō, de 1185 environ jusqu’à 1333.',
      muromachi: 'ville qui reste le siège du gouverneur du Kantō, sous les Ashikaga, avec ses grands temples zen.',
    },
    texte: [
      'Entourée de collines sur trois côtés et ouverte sur la mer, Kamakura est une place facile à défendre. Minamoto no Yoritomo y installe son gouvernement militaire, dont l’établissement est daté entre 1185 et 1192 selon ce qu’on considère comme la naissance du shogunat ⟦1⟧. Il y fait construire le sanctuaire Tsurugaoka Hachiman-gū.',
      'Après lui, la famille Hōjō gouverne en tant que régents, avec Masako puis Tokimune, qui repousse les Mongols. Des moines chinois et japonais y fondent de grands temples zen, comme l’Engaku-ji et le Kenchō-ji. Le Grand Bouddha de bronze du Kōtoku-in, haut d’environ 13 mètres, date du XIIIe siècle.',
      'En 1333, les troupes de Nitta Yoshisada prennent la ville et le régent Hōjō se suicide avec ses fidèles. Kamakura perd son rôle politique mais reste un centre religieux. Aujourd’hui station balnéaire et lieu de promenade, elle donne son nom à toute la période. Plusieurs sentiers de randonnée dans les collines voisines permettent de rejoindre les temples ; la ville reste ainsi l’un des lieux d’histoire médiévale les plus accessibles depuis Tōkyō.',
    ],
    discute: [
      { s: '◇', t: 'Date de naissance du shogunat : 1185 (droit de nommer des gouverneurs), 1190 (rang à la cour) ou 1192 (titre de shōgun) selon les auteurs.' },
    ],
    vocab: [['鎌倉時代{かまくらじだい}', 'époque de Kamakura'], ['将軍{しょうぐん}', 'shōgun'], ['武士{ぶし}', 'guerrier'], ['大仏{だいぶつ}', 'grand Bouddha (statue)']],
    personnages: ['minamoto-yoritomo', 'hojo-masako', 'hojo-tokimune', 'minamoto-yoshitsune', 'dogen', 'nichiren'], recits: ['zen', 'terre-pure'], chapitres: ['kamakura', 'mongols'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Kamakura'],
  },
  {
    id: 'dannoura', nom: 'Dan-no-ura', ja: '壇ノ浦{だんのうら}', lat: 33.96, lon: 130.93, type: 'bataille', region: 'préfecture de Yamaguchi',
    resume: 'Détroit de Kanmon où, le 25 avril 1185, la flotte des Taira est anéantie par les Minamoto, ce qui clôt la guerre de Genpei.',
    epoques: {
      heian: 'cadre de la dernière bataille navale de la guerre de Genpei, où périt le clan Taira.',
      kamakura: 'lieu de la victoire qui ouvre la voie à Yoritomo pour fonder son pouvoir militaire.',
    },
    texte: [
      'Dan-no-ura est un rivage du détroit de Kanmon, entre Honshū et Kyūshū. Le 25 avril 1185, la flotte des Taira, qui emmenait l’enfant-empereur Antoku, y affronte celle des Minamoto sous le commandement de Yoshitsune. Les courants étroits du détroit jouent un rôle décisif ; les récits évoquent un renversement du courant, mais cela reste discuté ⟦1⟧.',
      'Les Taira sont vaincus. Antoku, six ans, se jette dans la mer avec sa grand-mère, selon le récit. Taira no Munemori est capturé puis exécuté. Le trésor sacré, l’épée Kusanagi, aurait été perdu ; la légende en fait un symbole de la fin d’une époque. Selon la légende, des crabes de la région portent sur leur carapace un visage de guerrier : on les appelle les crabes des Heike, 平家蟹{へいけがに}.',
      'Ce drame est devenu une source de légendes : le Dit des Heike le raconte, et l’on dit que les âmes des vaincus hantent la mer. Le sanctuaire Akama, à Shimonoseki, conserve leur mémoire et leur rend hommage chaque année. Chaque année, une cérémonie y est organisée en leur mémoire, et la bataille reste l’un des épisodes les plus racontés de l’histoire médiévale du Japon, de la scène de théâtre à la littérature.',
    ],
    discute: [
      { s: '△', t: 'Le renversement du courant favorable aux Minamoto, la mort d’Antoku et la perte de l’épée relèvent en partie du Dit des Heike, œuvre littéraire.' },
    ],
    vocab: [['海戦{かいせん}', 'bataille navale'], ['平家{へいけ}', 'clan Taira'], ['源氏{げんじ}', 'clan Minamoto'], ['海峡{かいきょう}', 'détroit']],
    personnages: ['taira-kiyomori', 'minamoto-yoshitsune', 'minamoto-yoritomo'], recits: ['heike', 'tenson'], chapitres: ['genpei', 'kamakura'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Bataille_de_Dan-no-ura'],
  },
  {
    id: 'hakata', nom: 'Hakata / Fukuoka', ja: '博多{はかた}', lat: 33.60, lon: 130.41, type: 'port', region: 'préfecture de Fukuoka',
    resume: 'Port du nord de Kyūshū tourné vers la Chine et la Corée, point d’arrivée des invasions mongoles de 1274 et 1281.',
    epoques: {
      yayoi: 'baie du royaume de Na, d’où partent des ambassades vers la Chine, comme le montre le sceau d’or de 57.',
      kamakura: 'port que les Mongols attaquent en 1274 et 1281, protégé par une muraille de pierre.',
      muromachi: 'port marchand tourné vers la Chine des Ming, avec une riche communauté de commerçants.',
    },
    texte: [
      'Hakata est un port naturel de la baie de Hakata, face au continent. Le royaume de Na, qui envoie une ambassade à la Chine des Han en 57, se serait situé autour de cette baie ; le sceau d’or de 57 a été trouvé sur l’île voisine de Shikanoshima en 1784. Le lieu a toujours été une porte d’entrée.',
      'En 1274 puis 1281, les armées mongoles et coréennes débarquent près de Hakata. Les Japonais résistent derrière une muraille de pierre qu’ils ont construite le long de la baie, et des tempêtes détruisent les flottes ennemies, d’où le mot 神風{かみかぜ}, « vent divin ». Hakata reste un port actif de commerce avec la Chine.',
      'Marchands, moines et envoyés y transitent pendant des siècles. En 1889, Hakata, ville marchande, et Fukuoka, ville de samouraïs bâtie autour du château des Kuroda, forment une seule ville. Le nom de Hakata survit dans la gare principale et dans le dialecte local. On y retrouve aussi une grande fête populaire, le Yamakasa, en juillet, qui fait courir de lourds chars à travers les rues depuis plusieurs siècles.',
    ],
    discute: [
      { s: '※', t: 'Rôle du typhon dans l’échec de 1281 : la tradition y voit un « vent divin » ; les historiens insistent aussi sur la résistance japonaise et les difficultés logistiques des Mongols.' },
    ],
    vocab: [['港{みなと}', 'port'], ['神風{かみかぜ}', 'vent divin'], ['元寇{げんこう}', 'invasion mongole'], ['貿易{ぼうえき}', 'commerce extérieur']],
    personnages: ['hojo-tokimune'], recits: [], chapitres: ['himiko', 'mongols', 'muromachi'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Hakata-ku', 'https://fr.wikipedia.org/wiki/Fukuoka'],
  },
  {
    id: 'tsushima', nom: 'Tsushima', ja: '対馬{つしま}', lat: 34.20, lon: 129.29, type: 'ile', region: 'préfecture de Nagasaki',
    resume: 'Île entre le Japon et la Corée, escale obligée des échanges et première cible des invasions mongoles de 1274.',
    epoques: {
      yayoi: 'escale entre la péninsule coréenne et Kyūshū, que les chroniques chinoises décrivent comme un petit pays de Wa.',
      kamakura: 'première île attaquée par les Mongols en 1274, où la garnison japonaise est écrasée.',
      muromachi: 'domaine du clan Sō, médiateur entre le Japon et la Corée, touché par une expédition coréenne en 1419.',
    },
    texte: [
      'Tsushima est une île montagneuse de la mer du Japon, à environ cinquante kilomètres de la Corée. Les chroniques chinoises du IIIe siècle la décrivent comme un petit pays pauvre en terres, vivant des échanges entre le continent et l’archipel. La mythologie la compte parmi les îles nées d’Izanagi et d’Izanami.',
      'En 1274, au début de la première invasion mongole, la flotte des Mongols et des Coréens y débarque avant Iki et Hakata. Les défenseurs, commandés par le gouverneur local, sont massacrés ; cet épisode est souvent cité pour montrer la violence de l’attaque. En 1419, des troupes coréennes y mènent une expédition contre les pirates, l’épisode d’Ōei ⟦1⟧.',
      'À l’époque d’Edo, le clan Sō s’occupe de la diplomatie avec la Corée, ce qui lui assure un rôle central. En 1905, la bataille de Tsushima, victoire de la flotte japonaise sur les Russes, se déroule dans les eaux voisines. Ces deux dates rappellent que l’île, à la frontière maritime du pays, a toujours été exposée aux grands mouvements politiques de la région, comme aux échanges de marchandises et d’idées.',
    ],
    discute: [
      { s: '◇', t: 'Le sens et l’ampleur de l’expédition de 1419 (invasion ou opération contre les pirates) sont décrits différemment par les sources coréennes et japonaises.' },
    ],
    vocab: [['島{しま}', 'île'], ['海峡{かいきょう}', 'détroit'], ['朝鮮{ちょうせん}', 'Corée'], ['国境{こっきょう}', 'frontière']],
    personnages: ['hojo-tokimune'], recits: ['kuniumi'], chapitres: ['himiko', 'mongols', 'muromachi'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Tsushima_(Nagasaki)'],
  },
  {
    id: 'yoshino', nom: 'Yoshino', ja: '吉野{よしの}', lat: 34.35, lon: 135.86, type: 'montagne', region: 'préfecture de Nara',
    resume: 'Montagne aux cerisiers et centre du Shugendō, refuge de Tenmu en 672 puis de la cour du Sud de Go-Daigo à partir de 1336.',
    epoques: {
      asuka: 'refuge du futur Tenmu en 672, puis résidence que visite souvent l’impératrice Jitō.',
      muromachi: 'siège de la cour du Sud fondée par Go-Daigo en 1336, face aux Ashikaga et à la cour de Kyōto.',
    },
    texte: [
      'Au sud de Nara, le mont Yoshino est couvert de milliers de cerisiers, plantés par bosquets à diverses altitudes, de sorte que la floraison monte lentement le long de la pente au printemps. Pour les poètes, c’est le lieu de la fleur par excellence. La montagne est aussi le point de départ d’un pèlerinage de montagne, le Shugendō, vers le mont Ōmine.',
      'En 672, le prince Ōama, futur empereur Tenmu, s’y retire avant de lancer la guerre de Jinshin contre la cour d’Ōmi ; plus tard, l’impératrice Jitō y revient de nombreuses fois. Le site garde ainsi un lien avec la formation de l’État antique ⟦1⟧. Le site conserve plusieurs sanctuaires liés à cette période, et les poèmes qui l’évoquent, dans le Man’yōshū, comptent parmi les plus anciens de la littérature japonaise.',
      'En 1336, après son conflit avec Ashikaga Takauji, l’empereur Go-Daigo s’enfuit de Kyōto et installe sa cour à Yoshino. C’est le début de l’époque des deux cours, du Nord et du Sud, qui dure jusqu’en 1392. Le sanctuaire Yoshino-mizukumari et le Kinpusen-ji évoquent cette histoire. Le site est inscrit à l’UNESCO depuis 2004.',
    ],
    discute: [
      { s: '◇', t: 'Fin de la division des cours : 1392 selon la version usuelle (réunification sous Yoshimitsu) ; la légitimité des deux lignées a été débattue jusqu’à l’époque moderne.' },
    ],
    vocab: [['桜{さくら}', 'cerisier'], ['修験道{しゅげんどう}', 'voie des ascètes de montagne (shugendō)'], ['南朝{なんちょう}', 'cour du Sud'], ['天皇{てんのう}', 'empereur']],
    personnages: ['tenmu', 'go-daigo', 'ashikaga-takauji'], recits: ['shinbutsu'], chapitres: ['asuka', 'muromachi'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Yoshino_(Nara)'],
  },
  {
    id: 'fuji', nom: 'Mont Fuji', ja: '富士山{ふじさん}', lat: 35.36, lon: 138.73, type: 'montagne', region: 'préfectures de Shizuoka et de Yamanashi',
    resume: 'Plus haute montagne du Japon (3 776 m), volcan sacré et sujet d’innombrables œuvres, inscrit à l’UNESCO en 2013.',
    epoques: {
      heian: 'montagne volcanique et sacrée, célébrée par les poèmes de cour et honorée par des ascètes de montagne.',
      edo: 'objet de pèlerinages de confréries et motif d’estampes, comme celles de Hokusai.',
      meiji: 'montagne où l’interdiction faite aux femmes de monter est levée en 1872.',
      contemporain: 'symbole du pays, inscrit à l’UNESCO en 2013 et gravi chaque année par des centaines de milliers de visiteurs.',
    },
    texte: [
      'Le mont Fuji est un stratovolcan de 3 776 mètres, au centre de Honshū. Sa dernière éruption, la grande éruption de Hōei, dura de décembre 1707 à février 1708 et couvrit Edo de cendres. Il est considéré comme actif, mais à faible risque. Sa forme régulière en fait une présence familière depuis Tōkyō par temps clair.',
      'Pour les croyants, la montagne est le domaine d’une divinité féminine, souvent associée à Konohanasakuya-hime. La première ascension connue est attribuée à l’ascète En no Gyōja au VIIe siècle ⟦1⟧. Les femmes en furent longtemps exclues ; l’interdiction fut levée en 1872. À l’époque d’Edo, des confréries organisent le pèlerinage, et des petits « Fuji » artificiels sont construits en ville.',
      'Le Fuji inspire poètes et peintres, dont Hokusai et ses Trente-six vues du mont Fuji. L’UNESCO l’a inscrit en 2013 comme « lieu sacré et source d’inspiration artistique ». Chaque année, environ trois cent mille personnes l’escaladent ; le sentier de Yoshida est payant et limité depuis 2024.',
    ],
    discute: [
      { s: '△', t: 'L’ascension d’En no Gyōja vers 663 est une tradition légendaire : ce fondateur du Shugendō est une figure semi-historique.' },
    ],
    vocab: [['霊峰{れいほう}', 'montagne sacrée'], ['火山{かざん}', 'volcan'], ['登山{とざん}', 'ascension'], ['噴火{ふんか}', 'éruption']],
    personnages: ['hokusai'], recits: ['shinto'], chapitres: ['edo-societe', 'heisei'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Mont_Fuji'],
  },
  {
    id: 'azuchi', nom: 'Azuchi', ja: '安土{あづち}', lat: 35.15, lon: 136.14, type: 'chateau', region: 'préfecture de Shiga',
    resume: 'Château de Nobunaga au bord du lac Biwa, avec un donjon de sept étages, bâti de 1576 à 1579 et incendié en 1582.',
    epoques: {
      sengoku: 'forteresse et ville de Nobunaga, vitrine de sa puissance, dont le donjon brûle quelques jours après sa mort en 1582.',
    },
    texte: [
      'Oda Nobunaga fait bâtir le château d’Azuchi de 1576 à 1579, au sommet d’une colline de 199 mètres au bord du lac Biwa, à un carrefour de routes entre l’est et Kyōto. Son donjon de sept étages, haut d’environ 46 mètres, avait un décor luxueux : il servait autant à impressionner qu’à défendre.',
      'Une petite ville naît au pied de la colline, avec des privilèges fiscaux pour attirer marchands et artisans. Selon des récits, elle comptait jusqu’à cinq mille habitants en 1582. Des missionnaires jésuites ont décrit le palais avec admiration ⟦1⟧. Le château servait aussi de vitrine : Nobunaga y recevait des visiteurs, notamment des missionnaires, et y faisait voir des objets venus d’Europe pour montrer l’ampleur de son pouvoir.',
      'Après la mort de Nobunaga à Honnō-ji en 1582, le château est incendié, sans que l’on sache avec certitude qui l’a fait. Il a servi de modèle au château d’Ōsaka et a donné son nom à une partie de l’époque, Azuchi-Momoyama. Il ne reste que des fondations et des escaliers de pierre.',
    ],
    discute: [
      { s: '※', t: 'Responsable de l’incendie de 1582 : l’armée d’Akechi Mitsuhide, des pillards locaux ou un fils de Nobunaga, selon les sources ; la question n’est pas close.' },
    ],
    vocab: [['城{しろ}', 'château'], ['天守{てんしゅ}', 'donjon'], ['石垣{いしがき}', 'mur de pierre'], ['琵琶湖{びわこ}', 'lac Biwa']],
    personnages: ['oda-nobunaga', 'toyotomi-hideyoshi'], recits: [], chapitres: ['nobunaga'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Château_d%27Azuchi'],
  },
  {
    id: 'kiyosu', nom: 'Kiyosu et Okehazama', ja: '清洲{きよす}', lat: 35.20, lon: 136.85, type: 'bataille', region: 'préfecture d’Aichi',
    resume: 'Province d’Owari, base de Nobunaga, où il vainc Imagawa Yoshimoto à Okehazama en 1560 et amorce son ascension.',
    epoques: {
      sengoku: 'base d’Oda Nobunaga à partir de 1555, lancée dans sa conquête après la victoire d’Okehazama de 1560.',
    },
    texte: [
      'Kiyosu est une petite ville de la province d’Owari, dans l’actuel Aichi. Oda Nobunaga y installe son château en 1555 et en fait sa base. De là, il part contre l’armée d’Imagawa Yoshimoto, un seigneur bien plus puissant qui marche vers Kyōto avec, selon les sources, de 20 000 à 45 000 hommes.',
      'En 1560, près d’Okehazama, Nobunaga attaque par surprise le camp d’Imagawa, avec quelques milliers d’hommes, profitant selon les récits d’un orage. Yoshimoto est tué. L’effectif et la date précise, le 19 mai ou le 12 juin selon les calendriers, restent discutés ⟦1⟧. La victoire fait de Nobunaga un acteur majeur.',
      'Elle libère aussi Matsudaira Motoyasu, le futur Tokugawa Ieyasu, qui rejoint ensuite Nobunaga par alliance. En 1582, après la mort de Nobunaga, le château de Kiyosu accueille une réunion de ses vassaux pour décider de sa succession. Ce sont ces deux étapes, une victoire inattendue puis une alliance durable avec Ieyasu, qui expliquent l’importance de ce coin d’Owari dans la suite de l’unification du pays.',
    ],
    discute: [
      { s: '◇', t: 'Date et effectifs : mai ou juin 1560 selon les calendriers ; 25 000 à 45 000 hommes côté Imagawa et 2 000 à 3 000 côté Oda selon les sources.' },
    ],
    vocab: [['奇襲{きしゅう}', 'attaque surprise'], ['桶狭間{おけはざま}', 'Okehazama'], ['戦国{せんごく}', 'pays en guerre'], ['大名{だいみょう}', 'daimyō, seigneur féodal']],
    personnages: ['oda-nobunaga', 'tokugawa-ieyasu'], recits: [], chapitres: ['sengoku', 'nobunaga'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Bataille_d%27Okehazama', 'https://fr.wikipedia.org/wiki/Kiyosu'],
  },
  {
    id: 'osaka', nom: 'Ōsaka', ja: '大阪{おおさか}', lat: 34.69, lon: 135.53, type: 'chateau', region: 'préfecture d’Ōsaka',
    resume: 'Château de Toyotomi Hideyoshi bâti à partir de 1583, théâtre de la chute des Toyotomi lors des sièges de 1614 et 1615.',
    epoques: {
      sengoku: 'forteresse de Hideyoshi, bâtie sur le site du Hongan-ji, d’où il gouverne un Japon presque unifié.',
      edo: 'château où les Toyotomi sont défaits en 1615, puis ville marchande, « cuisine de la nation ».',
    },
    texte: [
      'À partir de 1583, Toyotomi Hideyoshi fait bâtir son château sur le site de l’Ishiyama Hongan-ji, forteresse du bouddhisme de la Terre pure tombée aux mains de Nobunaga. Il prend le château d’Azuchi pour modèle. Le donjon est achevé en 1585 et l’ensemble en 1598. La ville voisine devient un grand marché.',
      'Après la mort de Hideyoshi, la victoire de Sekigahara laisse son fils Hideyori à Ōsaka. En 1614 et 1615, Tokugawa Ieyasu assiège le château et détruit le clan Toyotomi. L’incendie anéantit les bâtiments ; les Tokugawa les rebâtissent, mais le donjon brûle en 1665. La ville s’est reconstruite très vite après 1615, grâce à des canaux, des entrepôts et des marchands, ce qui explique sa position économique pendant les deux siècles suivants.',
      'Le donjon actuel, en béton armé, date de 1931, et a été rénové dans les années 1990 ⟦1⟧. Sous les Tokugawa, Ōsaka est devenue un centre du commerce du riz et la ville marchande du pays. On la surnomme encore 天下{てんか}の台所{だいどころ}, « la cuisine du pays ».',
    ],
    discute: [
      { s: '◇', t: 'Le donjon actuel : reconstruit en béton à partir de 1928 et achevé vers 1931 selon les sources ; la forme est inspirée des peintures de l’original de Hideyoshi.' },
    ],
    vocab: [['大坂{おおさか}', 'Ōsaka (ancienne graphie)'], ['天守閣{てんしゅかく}', 'donjon'], ['堀{ほり}', 'douve'], ['商人{しょうにん}', 'marchand']],
    personnages: ['toyotomi-hideyoshi', 'tokugawa-ieyasu'], recits: [], chapitres: ['hideyoshi', 'ieyasu'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Château_d%27Osaka'],
  },
  {
    id: 'himeji', nom: 'Château de Himeji', ja: '姫路城{ひめじじょう}', lat: 34.84, lon: 134.69, type: 'chateau', region: 'préfecture de Hyōgo',
    resume: 'Le « château du Héron blanc », l’un des mieux conservés du Japon, achevé pour l’essentiel en 1609 et inscrit à l’UNESCO en 1993.',
    epoques: {
      sengoku: 'fortification de Hideyoshi, qui y établit un donjon à trois étages en 1580.',
      edo: 'château agrandi par Ikeda Terumasa dès 1601, avec un grand donjon de 1609, resté intact.',
    },
    texte: [
      'Le château de Himeji se dresse sur la colline de Himeyama, dans l’ouest de Honshū. Un premier fort remonte à 1346. Toyotomi Hideyoshi, qui en prend le contrôle en 1580, y fait élever un donjon à trois étages. Après Sekigahara, Tokugawa Ieyasu confie le lieu à son gendre Ikeda Terumasa, qui bâtit le grand château actuel.',
      'Le donjon principal, à quatre étages au-dessus d’un étage souterrain, est achevé en 1609, et les bâtiments occidentaux suivent vers 1618. Ses murs blancs lui ont valu le surnom de 白鷺城{しらさぎじょう}, « château du Héron blanc ». Son plan en labyrinthe, avec des chemins sinueux et des meurtrières, devait gêner un assaillant.',
      'Le château n’a pas subi de grande destruction : il a échappé aux démolitions de l’ère Meiji et aux bombardements de 1945. Classé trésor national, il est inscrit à l’UNESCO en 1993. Une longue restauration, de 2010 à 2015, lui a rendu sa blancheur éclatante. Il figure en bonne place dans les films et séries historiques, et attire des millions de visiteurs chaque année, ce qui en fait l’un des sites les plus fréquentés du pays.',
    ],
    discute: [],
    vocab: [['城{しろ}', 'château'], ['白{しろ}い', 'blanc'], ['国宝{こくほう}', 'trésor national'], ['鷺{さぎ}', 'héron']],
    personnages: ['toyotomi-hideyoshi', 'tokugawa-ieyasu'], recits: [], chapitres: ['hideyoshi', 'ieyasu', 'edo-ordre'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Château_de_Himeji'],
  },
  {
    id: 'sekigahara', nom: 'Sekigahara', ja: '関ヶ原{せきがはら}', lat: 35.37, lon: 136.47, type: 'bataille', region: 'préfecture de Gifu',
    resume: 'Plaine où, en octobre 1600, Tokugawa Ieyasu bat la coalition d’Ishida Mitsunari et ouvre la voie au shogunat des Tokugawa.',
    epoques: {
      sengoku: 'plaine de la bataille décisive de 1600, où l’armée de l’Est de Ieyasu écrase celle de l’Ouest.',
      edo: 'victoire fondatrice des Tokugawa, qui obtiennent le titre de shōgun en 1603.',
    },
    texte: [
      'Sekigahara est une plaine étroite de la province de Mino, à un carrefour entre l’est et l’ouest du pays. Après la mort de Hideyoshi, ses vassaux se divisent : l’armée de l’Est suit Tokugawa Ieyasu, celle de l’Ouest, Ishida Mitsunari, qui se dit fidèle à Toyotomi Hideyori. Les deux camps s’affrontent les 20 et 21 octobre 1600, selon les sources ⟦1⟧.',
      'Le combat est incertain jusqu’à ce que Kobayakawa Hideaki, allié officiel d’Ishida, retourne ses troupes contre lui. D’autres chefs de l’Ouest suivent, et l’armée d’Ishida s’effondre. Mitsunari est capturé puis exécuté. La bataille met fin à la période des guerres et ouvre l’époque d’Edo. On parle depuis de « Sekigahara » pour désigner un affrontement décisif, comme dans l’expression 天下{てんか}分{わ}け目{め}の戦{たたか}い, « la bataille qui sépare le pays en deux camps ».',
      'Ieyasu reçoit le titre de shōgun en 1603, après avoir consolidé son pouvoir sur les seigneurs. Les domaines sont redistribués : les vainqueurs deviennent des « daimyō de l’intérieur », les vaincus ou ralliés tardifs des « daimyō extérieurs », éloignés. Le champ de bataille est aujourd’hui un lieu de mémoire que l’on visite.',
    ],
    discute: [
      { s: '◇', t: 'Date : 21 octobre 1600 dans l’usage courant ; certaines sources parlent des 20 et 21 octobre. Les effectifs précis sont également incertains.' },
    ],
    vocab: [['天下{てんか}分{わ}け目{め}', 'moment décisif, tournant'], ['裏切{うらぎ}り', 'trahison'], ['東軍{とうぐん}', 'armée de l’Est'], ['西軍{せいぐん}', 'armée de l’Ouest']],
    personnages: ['tokugawa-ieyasu', 'toyotomi-hideyoshi'], recits: [], chapitres: ['ieyasu', 'edo-ordre'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Bataille_de_Sekigahara'],
  },
  {
    id: 'edo', nom: 'Edo / Tōkyō', ja: '江戸{えど}', lat: 35.69, lon: 139.75, type: 'capitale', region: 'Tōkyō',
    resume: 'Village de pêcheurs devenu capitale du shogunat en 1603, puis Tōkyō en 1868, ville la plus peuplée du pays.',
    epoques: {
      edo: 'capitale du shogunat des Tokugawa, l’une des plus grandes villes du monde, avec environ un million d’habitants.',
      meiji: 'rebaptisée Tōkyō en 1868, devient la capitale du pays et la ville des réformes.',
      guerres: 'ville ravagée par le séisme de 1923 puis par les bombardements américains de mars 1945.',
      contemporain: 'capitale reconstruite, hôte des Jeux olympiques de 1964, et métropole de plus de dix millions d’habitants.',
    },
    texte: [
      'En 1590, Tokugawa Ieyasu reçoit de Hideyoshi les provinces du Kantō et choisit Edo, alors petite place proche de la baie, pour s’y établir. En 1603, il devient shōgun et la ville devient le centre politique du pays. Le château d’Edo, immense, s’entoure de résidences de daimyō que le système de présence alternée y oblige à entretenir.',
      'Edo grandit vite : marchands, artisans, samouraïs et ouvriers s’y pressent. Vers 1700, elle approche un million d’habitants. Les incendies, surnommés « fleurs d’Edo », la détruisent régulièrement ; le grand incendie de Meireki, en 1657, fut l’un des pires. De cette culture urbaine naissent le théâtre kabuki, les estampes et les restaurants.',
      'En 1868, après la restauration de Meiji, la ville est rebaptisée Tōkyō, « capitale de l’Est », et l’empereur s’y installe. Elle subit le séisme du Kantō de 1923, puis les bombardements de la nuit du 9 au 10 mars 1945. Elle accueille les Jeux olympiques de 1964. Aujourd’hui, la région urbaine compte environ quarante millions d’habitants ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Population : « environ un million » à l’époque d’Edo est une estimation courante ; les chiffres varient selon qu’on compte ou non les samouraïs et leurs gens.' },
    ],
    vocab: [['江戸時代{えどじだい}', 'époque d’Edo'], ['東京{とうきょう}', 'Tōkyō'], ['参勤交代{さんきんこうたい}', 'résidence alternée'], ['火事{かじ}', 'incendie']],
    personnages: ['tokugawa-ieyasu', 'tokugawa-iemitsu', 'meiji', 'hokusai', 'matsuo-basho'], recits: ['chushingura'], chapitres: ['ieyasu', 'edo-ordre', 'edo-societe', 'meiji'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Tōkyō'],
  },
  {
    id: 'nikko', nom: 'Nikkō', ja: '日光{にっこう}', lat: 36.76, lon: 139.60, type: 'sanctuaire', region: 'préfecture de Tochigi',
    resume: 'Montagnes sacrées où repose Tokugawa Ieyasu au sanctuaire Tōshō-gū, devenu un lieu de pouvoir et de dévotion de la dynastie.',
    epoques: {
      edo: 'mausolée de Tokugawa Ieyasu, devenu kami, agrandi par Iemitsu en un décor fastueux au service de l’autorité du shogunat.',
    },
    texte: [
      'Nikkō est un site de montagne au nord de Tōkyō, vénéré depuis le VIIIe siècle : le temple Rinnō-ji et le sanctuaire Futarasan y ont été fondés par le moine Shōdō. Le lieu devint une montagne sainte, où kami et bouddhas se mêlaient. On y suit le pèlerinage vers trois sommets sacrés.',
      'Après la mort de Tokugawa Ieyasu en 1616, il est enterré à Kunōzan puis son corps est transféré à Nikkō en 1617, sous l’impulsion du moine Tenkai. Ieyasu est divinisé sous le titre de « Toshō Daigongen ». Son petit-fils Iemitsu fait agrandir le sanctuaire dans les années 1630 : un décor très orné, couvert d’or, de sculptures et de laque.',
      'Les bâtiments comprennent la porte Yōmeimon, la fameuse sculpture des trois singes et le « chat endormi ». Cet ensemble, avec ceux de Rinnō-ji et de Futarasan, est inscrit à l’UNESCO en 1999. Il manifeste le pouvoir des Tokugawa mieux que n’importe quel autre lieu de la dynastie ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Date de la reconstruction par Iemitsu : la grande campagne de travaux est généralement placée entre 1634 et 1636 ; le transfert du corps de Ieyasu à Nikkō est daté de 1617.' },
    ],
    vocab: [['東照宮{とうしょうぐう}', 'sanctuaire Tōshō'], ['権現{ごんげん}', 'avatar divin (kami-bouddha)'], ['陽明門{ようめいもん}', 'porte Yōmei'], ['猿{さる}', 'singe']],
    personnages: ['tokugawa-ieyasu', 'tokugawa-iemitsu'], recits: ['shinbutsu', 'shinto'], chapitres: ['ieyasu', 'edo-ordre'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Nikkō'],
  },
  {
    id: 'nagasaki', nom: 'Nagasaki et Dejima', ja: '長崎{ながさき}', lat: 32.74, lon: 129.87, type: 'port', region: 'préfecture de Nagasaki',
    resume: 'Port ouvert à l’Europe au XVIe siècle, seule fenêtre du Japon sur l’Occident à l’époque d’Edo, puis victime de la bombe atomique en 1945.',
    epoques: {
      sengoku: 'port ouvert aux Portugais et centre chrétien, où la ville est même cédée à l’Église par un seigneur local.',
      edo: 'seule ville où les Hollandais, à Dejima, et les Chinois commercent avec le Japon, dans le cadre du sakoku.',
      guerres: 'ville frappée par la deuxième bombe atomique, larguée le 9 août 1945.',
      contemporain: 'ville reconstruite devenue symbole de la paix, qui conserve la mémoire du bombardement et de ses chrétiens.',
    },
    texte: [
      'Nagasaki est un port naturel du Kyūshū, ouvert aux Portugais dans les années 1570. Il devient un centre du christianisme au Japon. Après l’interdiction du christianisme, la ville est le lieu de martyres ; en 1597, vingt-six chrétiens y sont crucifiés. Les chrétiens cachés de la région garderont leur foi en secret pendant plus de deux siècles.',
      'En 1634, le shogunat fait construire Dejima, île artificielle de 120 sur 75 mètres, pour y enfermer d’abord les Portugais. À partir de 1641, la Compagnie néerlandaise des Indes orientales s’y installe et reste jusqu’au milieu du XIXe siècle. Par Dejima passent des livres et des idées : c’est la base des « études hollandaises », 蘭学{らんがく}.',
      'Le 9 août 1945, une seconde bombe atomique, après celle de Hiroshima, frappe Nagasaki et fait des dizaines de milliers de morts. La ville a été reconstruite ; sa cathédrale d’Urakami, détruite, a été rebâtie. Le parc de la Paix et le musée de la bombe atomique rappellent cet événement ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Les bilans de la bombe de Nagasaki varient selon les sources et selon que l’on compte les décès immédiats ou ceux des mois suivants.' },
    ],
    vocab: [['出島{でじま}', 'Dejima'], ['鎖国{さこく}', 'fermeture du pays'], ['原爆{げんばく}', 'bombe atomique'], ['蘭学{らんがく}', 'études hollandaises']],
    personnages: ['francois-xavier', 'tokugawa-iemitsu', 'amakusa-shiro'], recits: ['kirishitan'], chapitres: ['europeens', 'edo-ordre', 'guerre'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Dejima'],
  },
  {
    id: 'shimabara', nom: 'Shimabara', ja: '島原{しまばら}', lat: 32.63, lon: 130.26, type: 'bataille', region: 'préfecture de Nagasaki',
    resume: 'Péninsule de Kyūshū, théâtre en 1637 – 1638 de la plus grande révolte de l’époque d’Edo, menée par des paysans et des chrétiens.',
    epoques: {
      edo: 'péninsule de la révolte de 1637 – 1638, où des insurgés chrétiens et paysans sont écrasés au château de Hara.',
    },
    texte: [
      'La péninsule de Shimabara, dans l’ouest de Kyūshū, subit au début des années 1630 des impôts très lourds, des famines et des persécutions contre les chrétiens. En décembre 1637, des paysans, des rōnin et des chrétiens se soulèvent avec, comme chef spirituel, un adolescent, Amakusa Shirō. Ils se retranchent dans le château en ruine de Hara.',
      'Le shogunat envoie une armée nombreuse et fait appel à un navire hollandais pour bombarder la place. Le siège dure plusieurs mois, jusqu’en avril 1638. Les insurgés, environ trente-sept mille personnes en comptant civils, sont presque tous tués, y compris des femmes et des enfants ⟦1⟧.',
      'Les suites sont lourdes : la répression du christianisme se durcit, les Portugais sont exclus et le shogunat renforce la politique de fermeture, le sakoku. La révolte est la dernière grande insurrection populaire de l’époque d’Edo. Elle laisse un souvenir durable chez les chrétiens et dans la région.',
    ],
    discute: [
      { s: '※', t: 'Nature de la révolte : soulèvement de paysans étranglés par l’impôt, ou mouvement religieux ? Les historiens insistent sur ces deux causes, mêlées, et sur le rôle des rōnin.' },
    ],
    vocab: [['一揆{いっき}', 'soulèvement paysan'], ['切支丹{きりしたん}', 'chrétien (terme de l’époque d’Edo)'], ['年貢{ねんぐ}', 'impôt en nature'], ['浪人{ろうにん}', 'rōnin, samouraï sans maître']],
    personnages: ['amakusa-shiro', 'tokugawa-iemitsu'], recits: ['kirishitan'], chapitres: ['edo-ordre', 'europeens'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Rébellion_de_Shimabara'],
  },
  {
    id: 'ako', nom: 'Akō', ja: '赤穂{あこう}', lat: 34.75, lon: 134.39, type: 'ville', region: 'préfecture de Hyōgo',
    resume: 'Petit domaine de la mer Intérieure, célèbre pour la vengeance des quarante-sept rōnin de 1702 – 1703 et pour son sel.',
    epoques: {
      edo: 'domaine du sel dont les quarante-sept anciens vassaux d’Asano vengent leur maître en 1703.',
    },
    texte: [
      'Akō est un petit domaine de bord de mer, dont la richesse venait du sel produit sur la côte. Il appartenait au seigneur Asano Naganori. En 1701, celui-ci blesse au château d’Edo un haut dignitaire, Kira Yoshinaka, après une querelle dont la cause reste discutée ⟦1⟧. Le shogunat lui ordonne aussitôt de se suicider et supprime son domaine.',
      'Les vassaux d’Asano deviennent des rōnin. Sous la conduite d’Ōishi Kuranosuke, quarante-sept d’entre eux attaquent la résidence de Kira à Edo et le tuent, dans la nuit de la fin 1702 (au début de 1703 dans le calendrier occidental). Ils se rendent ensuite aux autorités. La fidélité de ces hommes, qui ont attendu près de deux ans en cachant leur projet, est restée proverbiale dans la culture populaire.',
      'Le shogunat leur ordonne de se donner la mort. L’histoire, popularisée par le théâtre, est devenue le Chūshingura, et les quarante-sept sont enterrés au Sengaku-ji, à Edo. Elle illustre l’idéal de loyauté des guerriers. À Akō, le château et le temple Kagaku-ji gardent leur mémoire chaque année.',
    ],
    discute: [
      { s: '◇', t: 'Date de la vengeance : 14 décembre 1702 du calendrier lunaire, qui correspond à janvier 1703 dans le calendrier grégorien.' },
      { s: '※', t: 'Cause de l’attaque d’Asano contre Kira : insulte, refus de pot-de-vin ou conflit de protocole ; les sources ne tranchent pas.' },
    ],
    vocab: [['浪人{ろうにん}', 'rōnin, samouraï sans maître'], ['忠義{ちゅうぎ}', 'loyauté'], ['仇討{あだう}ち', 'vengeance'], ['塩{しお}', 'sel']],
    personnages: ['tokugawa-ieyasu'], recits: ['chushingura'], chapitres: ['edo-societe'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Akō'],
  },
  {
    id: 'kagoshima', nom: 'Kagoshima / Satsuma', ja: '鹿児島{かごしま}', lat: 31.60, lon: 130.56, type: 'ville', region: 'préfecture de Kagoshima',
    resume: 'Capitale du domaine de Satsuma des Shimazu, ville du volcan Sakurajima, point d’arrivée de François Xavier et foyer de la révolte de 1877.',
    epoques: {
      sengoku: 'ville des Shimazu, où François Xavier débarque en 1549 pour commencer sa mission au Japon.',
      edo: 'capitale du puissant domaine de Satsuma, qui domine Ryūkyū depuis 1609 et commerce avec l’étranger.',
      meiji: 'ville de Saigō Takamori, bombardée par les Britanniques en 1863, puis où naît la révolte de Satsuma de 1877.',
    },
    texte: [
      'Kagoshima, sur la baie qui porte son nom, est dominée par le volcan Sakurajima. Elle fut la capitale du domaine de Satsuma, tenu par le clan Shimazu. Le 15 août 1549, le jésuite François Xavier y débarque : c’est le début de la mission chrétienne au Japon. Les Shimazu, aussi, trafiquaient avec le continent et avec les Ryūkyū.',
      'À l’époque d’Edo, Satsuma est l’un des plus grands domaines. Il contrôle le royaume de Ryūkyū depuis son invasion de 1609. En 1863, après l’incident de Namamugi, des navires britanniques bombardent Kagoshima, ce qui convainc le domaine de la supériorité militaire occidentale. Il s’allie ensuite à Chōshū contre le shogunat.',
      'Après la restauration de Meiji, Saigō Takamori, de Kagoshima, se heurte au gouvernement. Il dirige en 1877 la révolte de Satsuma et meurt sur la colline de Shiroyama. La ville fut en grande partie détruite par un bombardement incendiaire en 1945. Le Sakurajima, lui, continue d’émettre des cendres.',
    ],
    discute: [],
    vocab: [['薩摩{さつま}', 'Satsuma'], ['火山{かざん}', 'volcan'], ['藩{はん}', 'domaine'], ['反乱{はんらん}', 'révolte']],
    personnages: ['francois-xavier', 'saigo-takamori', 'sakamoto-ryoma'], recits: ['kirishitan'], chapitres: ['europeens', 'bakumatsu', 'meiji'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Kagoshima'],
  },
  {
    id: 'hagi', nom: 'Hagi / Chōshū', ja: '萩{はぎ}', lat: 34.41, lon: 131.40, type: 'ville', region: 'préfecture de Yamaguchi',
    resume: 'Ville-château du domaine de Chōshū, des Mōri, d’où viennent plusieurs artisans de la restauration de Meiji.',
    epoques: {
      edo: 'capitale du domaine de Chōshū des Mōri depuis 1604, où l’on forme des lettrés et des réformateurs.',
      meiji: 'ville natale de nombreux dirigeants de l’ère Meiji, dont Itō Hirobumi, issus du domaine de Chōshū.',
    },
    texte: [
      'Hagi est une ville de la mer du Japon, dans la province de Nagato. Mōri Terumoto, vaincu à Sekigahara, doit s’y replier : il y bâtit un château en 1604 et y établit le domaine de Chōshū, bien plus petit que ses terres d’origine. Les Mōri y règnent jusqu’à la restauration de Meiji. La ville est aussi connue pour sa poterie, le Hagi-yaki.',
      'Au XIXe siècle, Chōshū devient un foyer d’opposition au shogunat. Yoshida Shōin enseigne dans une école privée de la ville, où étudient Takasugi Shinsaku et Itō Hirobumi, entre autres. Shōin, arrêté, est exécuté en 1859 ; ses élèves poursuivent le mouvement. Les rues de la vieille ville, avec leurs murs blancs et leurs anciennes demeures de samouraïs, permettent encore d’imaginer l’atmosphère de cette école de formation politique.',
      'Itō Hirobumi, né près de Hagi, devient le premier Premier ministre. Le château est démoli en 1874, mais le quartier des samouraïs et les rues voisines sont restés presque intacts, ce qui vaut à la ville son inscription à l’UNESCO en 2015, parmi les sites de la révolution industrielle de Meiji.',
    ],
    discute: [],
    vocab: [['長州{ちょうしゅう}', 'Chōshū'], ['松下村塾{しょうかそんじゅく}', 'école de Shōka'], ['藩士{はんし}', 'vassal d’un domaine'], ['維新{いしん}', 'restauration']],
    personnages: ['ito-hirobumi', 'sakamoto-ryoma'], recits: [], chapitres: ['bakumatsu', 'meiji'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Hagi'],
  },
  {
    id: 'uraga', nom: 'Uraga', ja: '浦賀{うらが}', lat: 35.25, lon: 139.72, type: 'port', region: 'préfecture de Kanagawa',
    resume: 'Port à l’entrée de la baie d’Edo où l’escadre américaine de Perry arrive le 8 juillet 1853, ce qui précipite l’ouverture du pays.',
    epoques: {
      edo: 'poste de contrôle des navires entrant dans la baie d’Edo, où Perry ancre ses « navires noirs » en 1853.',
      meiji: 'port reconverti en chantier naval, où l’on construit des bâtiments pour la marine moderne.',
    },
    texte: [
      'Uraga est un port à l’entrée de la baie d’Edo. Sous le shogunat, un magistrat, l’Uraga bugyō, y inspecte les bateaux qui remontent vers la capitale. C’est le point de passage où l’on guette l’arrivée des étrangers. Plusieurs navires occidentaux s’y étaient déjà présentés avant 1853, sans succès.',
      'Le 8 juillet 1853, l’escadre du commodore Matthew Perry, des navires à vapeur peints en noir, jette l’ancre au large d’Uraga. Perry apporte une lettre du président américain réclamant l’ouverture du Japon et repart en promettant de revenir. Les autorités de Uraga, impuissantes, le laissent faire ⟦1⟧.',
      'Perry revient en 1854 : la convention de Kanagawa ouvre deux ports aux Américains. Quelques années plus tard, Uraga devient un chantier naval : le Kanrin Maru, premier navire japonais à traverser le Pacifique, y est préparé en 1860. Aujourd’hui, Uraga est un quartier de Yokosuka.',
    ],
    discute: [
      { s: '◇', t: 'Le Kanrin Maru a été construit aux Pays-Bas et acheté par le shogunat ; Uraga fut sa base ou son point de départ, selon la formulation retenue.' },
    ],
    vocab: [['黒船{くろふね}', 'navires noirs'], ['開国{かいこく}', 'ouverture du pays'], ['奉行{ぶぎょう}', 'magistrat'], ['港{みなと}', 'port']],
    personnages: ['matthew-perry'], recits: [], chapitres: ['bakumatsu'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Uraga'],
  },
  {
    id: 'hakodate', nom: 'Hakodate', ja: '函館{はこだて}', lat: 41.80, lon: 140.76, type: 'port', region: 'Hokkaidō',
    resume: 'Port du sud de Hokkaidō ouvert aux Américains en 1854, théâtre de la dernière bataille de la guerre de Boshin et de la République d’Ezo.',
    epoques: {
      prehistoire: 'région aux sites jōmon de Kakinoshima et d’Ōfune, inscrits au patrimoine mondial en 2021.',
      edo: 'port ouvert aux navires américains en 1854, avec la forteresse de Goryōkaku bâtie dans le style occidental.',
      meiji: 'ville de la dernière bataille de la guerre de Boshin, en 1869, avant la prise de Hokkaidō par le nouveau gouvernement.',
    },
    texte: [
      'Hakodate est un port du sud de Hokkaidō, sur le détroit de Tsugaru. La région a des sites de l’époque Jōmon, dont Kakinoshima et Minami-Kayabe, inscrits en 2021 avec Sannai-Maruyama. Au Moyen Âge, des Japonais y fondent des fortins, au contact des Aïnous ; au XVIIIe siècle, les marchands de Matsumae l’utilisent comme port.',
      'En 1854, la convention de Kanagawa fait de Hakodate l’un des deux ports ouverts aux Américains, avec Shimoda. La ville accueille des étrangers, des consuls, et une église orthodoxe russe. Pour défendre l’île, le shogunat bâtit à la fin des années 1850 la forteresse étoilée de Goryōkaku, à la manière européenne.',
      'En 1868 – 1869, des fidèles du shogunat, menés par Enomoto Takeaki, s’emparent de Hakodate et proclament la « République d’Ezo ». Les troupes impériales les défont en mai 1869. Quelques mois plus tard, l’île est renommée Hokkaidō et administrée par le nouveau gouvernement ⟦1⟧. Les ports de Hakodate et de Yokohama font partie des premiers lieux d’échanges réguliers entre le Japon et les pays occidentaux au XIXe siècle.',
    ],
    discute: [
      { s: '※', t: 'La « République d’Ezo » a-t-elle été un État ou une autonomie provisoire de fidèles du shogunat ? Les historiens débattent de sa portée politique.' },
    ],
    vocab: [['五稜郭{ごりょうかく}', 'forteresse de Goryōkaku'], ['港{みなと}', 'port'], ['北海道{ほっかいどう}', 'Hokkaidō'], ['戊辰戦争{ぼしんせんそう}', 'guerre de Boshin']],
    personnages: ['matthew-perry'], recits: [], chapitres: ['jomon', 'bakumatsu', 'meiji'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Hakodate'],
  },
  {
    id: 'shuri', nom: 'Shuri', ja: '首里{しゅり}', lat: 26.22, lon: 127.72, type: 'chateau', region: 'préfecture d’Okinawa',
    resume: 'Capitale du royaume de Ryūkyū (1429 – 1879), au carrefour du commerce asiatique, annexée par le Japon en 1879 et reconstruite après 1945.',
    epoques: {
      prehistoire: 'archipel de culture propre, dite des amas coquilliers, distincte du Jōmon puis du Yayoi du reste du Japon.',
      muromachi: 'siège du royaume de Ryūkyū, unifié en 1429, tributaire de la Chine et marchand entre l’Asie du Sud-Est et le Japon.',
      edo: 'royaume envahi en 1609 par Satsuma, qui reste tributaire de la Chine tout en payant tribut à Satsuma.',
      meiji: 'dernière résidence du roi Shō Tai, déposé en 1879 lors de l’annexion et de la création de la préfecture d’Okinawa.',
    },
    texte: [
      'Avant d’être japonaise, Okinawa a une histoire propre. Pendant des millénaires, l’archipel des Ryūkyū connaît une culture distincte de celles du Japon. Au XVe siècle, Shō Hashi unifie l’île d’Okinawa en 1429 et fonde un royaume, avec Shuri pour capitale. Les Ryūkyū commercent avec la Chine, la Corée, le Japon et l’Asie du Sud-Est, et leur roi reçoit l’investiture de l’empereur de Chine.',
      'En 1609, le domaine japonais de Satsuma envahit le royaume. Le roi doit accepter une tutelle de Satsuma, mais continue à payer tribut à la Chine : les Ryūkyū gardent ainsi un statut double. En 1872, le Japon transforme le royaume en « domaine » ; en 1879, le roi Shō Tai est déposé et la préfecture d’Okinawa est créée, malgré les protestations de la Chine et de nombreux Ryūkyūans ⟦1⟧.',
      'Le château de Shuri est détruit en 1945 pendant la bataille d’Okinawa, qui coûte la vie à de nombreux civils. Reconstruit à partir des années 1950 et inscrit à l’UNESCO en 2000, il brûle en octobre 2019, puis est reconstruit. Les langues et les traditions ryūkyū, comme la danse, la musique et la poterie, sont aujourd’hui valorisées.',
    ],
    discute: [
      { s: '※', t: 'L’annexion de 1879 : le Japon la présente comme un rattachement légitime d’un territoire déjà soumis à Satsuma ; d’autres, dont la Chine à l’époque, y voient une annexion d’un royaume indépendant. Les historiens soulignent le statut ambigu de Ryūkyū avant 1879.' },
    ],
    vocab: [['琉球{りゅうきゅう}', 'Ryūkyū'], ['沖縄{おきなわ}', 'Okinawa'], ['王国{おうこく}', 'royaume'], ['首里城{しゅりじょう}', 'château de Shuri']],
    personnages: [], recits: [], chapitres: ['jomon', 'muromachi', 'bakumatsu', 'meiji', 'guerre'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Château_de_Shuri', 'https://fr.wikipedia.org/wiki/Royaume_de_Ryūkyū'],
  },
  {
    id: 'sapporo', nom: 'Sapporo', ja: '札幌{さっぽろ}', lat: 43.06, lon: 141.35, type: 'ville', region: 'Hokkaidō',
    resume: 'Capitale de Hokkaidō, ville créée dans les années 1870 par l’administration de Meiji sur une terre aïnoue, aujourd’hui cinquième ville du Japon.',
    epoques: {
      meiji: 'ville nouvelle tracée en 1870 – 1871 par la commission de colonisation, sur des terres que fréquentaient les Aïnous.',
      contemporain: 'ville d’environ deux millions d’habitants, qui accueille les Jeux olympiques d’hiver de 1972.',
    },
    texte: [
      'Avant le XIXe siècle, Hokkaidō, appelée Ezo, est le territoire des Aïnous, peuple de chasseurs, de pêcheurs et de commerçants qui parle sa propre langue. Des marchands japonais, installés à Matsumae au sud, échangent avec eux, parfois dans de mauvaises conditions, ce qui provoque des révoltes comme celle de Shakushain en 1669. Le nom de Sapporo vient d’un mot aïnou qui évoque une plaine avec une grande rivière.',
      'En 1869, le gouvernement de Meiji rebaptise l’île Hokkaidō et crée une commission de colonisation, la Kaitakushi, pour la peupler et la mettre en valeur. En 1870 – 1871, la ville est tracée en damier autour du parc Ōdōri avec l’aide de conseillers américains. Des colons venus de Honshū s’y installent ; une école d’agriculture est fondée en 1876, où enseigne William Clark.',
      'Les Aïnous voient leurs terres et leurs pratiques restreintes : la loi de 1899 sur les « anciens indigènes » les soumet à une politique d’assimilation. Le Japon les reconnaît comme peuple autochtone en 2019. Sapporo a accueilli les Jeux d’hiver de 1972 ; la ville est connue pour sa bière, son festival de la neige et ses habitants venus de tout le pays ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'La reconnaissance des Aïnous comme peuple autochtone : une résolution de la Diète en 2008, puis une loi en 2019 ; leur statut et leurs droits restent un sujet de débat.' },
    ],
    vocab: [['アイヌ', 'Aïnou'], ['開拓{かいたく}', 'défrichement, colonisation'], ['北海道{ほっかいどう}', 'Hokkaidō'], ['雪{ゆき}', 'neige']],
    personnages: [], recits: [], chapitres: ['jomon', 'meiji', 'heisei'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Sapporo'],
  },
  {
    id: 'yokohama', nom: 'Yokohama', ja: '横浜{よこはま}', lat: 35.45, lon: 139.64, type: 'port', region: 'préfecture de Kanagawa',
    resume: 'Petit village devenu, après l’ouverture du port en 1859, la principale porte du commerce avec l’étranger, puis deuxième ville du Japon.',
    epoques: {
      meiji: 'port ouvert en 1859, avec une concession étrangère, première gare de chemin de fer en 1872 reliée à Tōkyō.',
      guerres: 'ville détruite par le séisme du Kantō de 1923, puis ravagée par les bombardements de 1945.',
      contemporain: 'port occupé par les Américains après 1945, redevenu grande métropole industrielle, deuxième ville du pays.',
    },
    texte: [
      'Yokohama n’était qu’un village de pêcheurs quand le traité Harris de 1858 prévoit l’ouverture de ports aux étrangers. Dès 1859, le port ouvre à Kanagawa-Yokohama et une concession étrangère s’y développe. Marchands britanniques, américains et autres y exportent surtout de la soie et du thé. La ville devient la fenêtre du Japon sur le monde.',
      'Après 1868, elle accueille le premier chemin de fer du pays, entre Shinbashi et Yokohama, en 1872. Elle forme des interprètes et des ingénieurs, et possède un quartier chinois important. Le séisme du Kantō de 1923 la dévaste et fait plus de vingt mille morts. Elle est reconstruite, puis ravagée en 1945.',
      'Après la guerre, elle est placée sous contrôle américain. Elle redevient un grand port et un centre industriel. Aujourd’hui, avec environ 3,7 millions d’habitants, c’est la deuxième ville du pays après Tōkyō ⟦1⟧. Le quartier de la baie, Minato Mirai, est le symbole de cette croissance.',
    ],
    discute: [
      { s: '◇', t: 'Date du premier chemin de fer : le service Shinbashi – Yokohama est ouvert en octobre 1872 (calendrier grégorien) ; l’inauguration officielle a lieu le 14 octobre.' },
    ],
    vocab: [['生糸{きいと}', 'soie grège'], ['開港{かいこう}', 'ouverture d’un port'], ['外国人{がいこくじん}', 'étranger'], ['鉄道{てつどう}', 'chemin de fer']],
    personnages: ['matthew-perry'], recits: [], chapitres: ['bakumatsu', 'meiji', 'taisho', 'occupation'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Yokohama'],
  },
  {
    id: 'tomioka', nom: 'Filature de Tomioka', ja: '富岡製糸場{とみおかせいしじょう}', lat: 36.26, lon: 138.89, type: 'site', region: 'préfecture de Gunma',
    resume: 'Première grande filature de soie mécanique, fondée par l’État en 1872 avec l’aide d’un ingénieur français, emblème de l’industrialisation de Meiji.',
    epoques: {
      meiji: 'filature modèle de l’État, ouverte en 1872 avec des machines françaises, qui forme des ouvrières et lance l’industrie de la soie.',
    },
    texte: [
      'À l’époque de Meiji, la soie est l’une des principales exportations. Pour améliorer la qualité et moderniser la production, le gouvernement fait construire à Tomioka, dans la préfecture de Gunma, une grande filature. Elle ouvre en 1872 avec des machines importées de France, sous la direction du technicien français Paul Brunat.',
      'Les ouvrières, souvent des jeunes filles de familles de samouraïs ou de paysans, apprennent à utiliser les machines et rentrent ensuite diffuser ces techniques dans leur région. L’usine fut déficitaire en bonne partie de son histoire, puis revendue à des entreprises privées, Mitsui puis Katakura. Elle ferme en 1987 ⟦1⟧.',
      'Conservée presque intacte, avec ses bâtiments de briques et de charpente en bois, elle est inscrite à l’UNESCO en 2014. Les conditions de travail, parfois présentées de façon idéalisée, sont aujourd’hui étudiées de façon plus critique ; le site rappelle aussi le rôle des ouvrières dans l’essor économique du pays.',
    ],
    discute: [
      { s: '※', t: 'Conditions de travail des ouvrières : les récits de l’époque, qui vantent un cadre protégé, contrastent avec les enquêtes ultérieures sur d’autres filatures, plus dures.' },
    ],
    vocab: [['製糸{せいし}', 'filature de soie'], ['絹{きぬ}', 'soie'], ['工場{こうじょう}', 'usine'], ['女工{じょこう}', 'ouvrière']],
    personnages: ['meiji', 'ito-hirobumi'], recits: [], chapitres: ['meiji'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Filature_de_soie_de_Tomioka'],
  },
  {
    id: 'hiroshima', nom: 'Hiroshima', ja: '広島{ひろしま}', lat: 34.39, lon: 132.45, type: 'ville', region: 'préfecture de Hiroshima',
    resume: 'Ville fondée en 1589, première cible d’une arme atomique le 6 août 1945, devenue symbole mondial de la paix.',
    epoques: {
      guerres: 'ville frappée par la première bombe atomique de l’histoire, le 6 août 1945, faisant des dizaines de milliers de morts.',
      contemporain: 'ville reconstruite, proclamée « ville de la paix » en 1949, où le dôme de Genbaku est conservé comme mémorial.',
    },
    texte: [
      'Hiroshima est fondée en 1589 par le seigneur Mōri Terumoto, au delta de l’Ōta, sur la mer Intérieure. Elle devient une grande ville de château, puis un port et un centre militaire au XIXe siècle. Pendant la guerre contre la Chine et celle contre la Russie, elle est un point de rassemblement des troupes.',
      'Le 6 août 1945, à 8 h 15, un bombardier américain largue sur la ville la bombe atomique « Little Boy », la première utilisée en temps de guerre. Le nombre de morts est estimé à plusieurs dizaines de milliers dans les premiers instants, et à environ 140 000 à la fin de 1945 ⟦1⟧. Beaucoup de survivants, les 被爆者{ひばくしゃ}, ont souffert de séquelles de l’irradiation.',
      'En 1949, une loi fait de Hiroshima une « ville de la paix ». Le dôme de Genbaku, ruine d’un bâtiment resté debout près de l’épicentre, est conservé et inscrit à l’UNESCO en 1996. Le parc du Mémorial de la paix accueille chaque 6 août une cérémonie. La ville est aujourd’hui un centre industriel et une métropole de 1,2 million d’habitants.',
    ],
    discute: [
      { s: '◇', t: 'Nombre de victimes : les estimations vont d’environ 90 000 à 166 000 morts à la fin de 1945 selon les sources et selon que l’on compte ou non les militaires et les victimes tardives.' },
    ],
    vocab: [['原爆{げんばく}', 'bombe atomique'], ['平和{へいわ}', 'paix'], ['被爆者{ひばくしゃ}', 'survivant de la bombe'], ['記念{きねん}', 'commémoration']],
    personnages: ['hirohito', 'douglas-macarthur'], recits: [], chapitres: ['guerre', 'occupation'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Hiroshima'],
  },
  {
    id: 'kobe', nom: 'Kōbe', ja: '神戸{こうべ}', lat: 34.69, lon: 135.20, type: 'port', region: 'préfecture de Hyōgo',
    resume: 'Grand port ouvert aux étrangers en 1868, ville marquée par le séisme de 1995 qui a fait plus de 6 400 morts.',
    epoques: {
      heian: 'site du port ancien de Fukuhara, que Taira no Kiyomori aurait aménagé pour le commerce avec la Chine des Song.',
      meiji: 'port ouvert aux étrangers en 1868, avec un quartier européen qui lui vaut sa réputation cosmopolite.',
      guerres: 'ville industrielle et portuaire bombardée en 1945, qui perd une grande part de ses quartiers.',
      contemporain: 'ville touchée par le séisme de Hanshin-Awaji du 17 janvier 1995, puis reconstruite.',
    },
    texte: [
      'La côte de Kōbe est habitée depuis la préhistoire. À la fin de l’époque de Heian, Taira no Kiyomori y aménage le port d’Ōwada et fait de Fukuhara une capitale éphémère en 1180, avant de revenir à Kyōto. Le port est lié au commerce avec la Chine des Song, que Kiyomori cherchait à développer ⟦1⟧.',
      'À l’époque moderne, Kōbe ouvre aux étrangers en janvier 1868. Marchands européens, américains et chinois s’y installent ; le quartier de Kitano garde des maisons de style occidental. La ville devient l’un des premiers ports du pays, centre de construction navale et d’acier. En 1945, des bombardements incendiaires détruisent une grande partie de la ville.',
      'Le 17 janvier 1995, le séisme de Hanshin-Awaji frappe Kōbe : environ 6 400 morts, des routes surélevées effondrées, de nombreux incendies. La ville s’est reconstruite et a développé une culture de la prévention. Le nom 神戸{こうべ} vient des 神戸{かんべ}, les foyers dont les redevances entretenaient le sanctuaire d’Ikuta ; on le traduit souvent, à tort, par « porte des dieux ».',
    ],
    discute: [
      { s: '◇', t: 'Fukuhara a été capitale pendant quelques mois en 1180 ; le but de Kiyomori, qui voulait peut-être s’éloigner des monastères de Nara et de Kyōto, est interprété de plusieurs manières.' },
    ],
    vocab: [['港{みなと}', 'port'], ['地震{じしん}', 'séisme'], ['震災{しんさい}', 'catastrophe sismique'], ['外国人居留地{がいこくじんきょりゅうち}', 'concession étrangère']],
    personnages: ['taira-kiyomori'], recits: [], chapitres: ['genpei', 'meiji', 'heisei'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Kobe'],
  },
  {
    id: 'sendai', nom: 'Sendai et le Tōhoku', ja: '仙台{せんだい}', lat: 38.27, lon: 140.87, type: 'ville', region: 'préfecture de Miyagi',
    resume: 'Ville fondée par Date Masamune en 1601, capitale du Tōhoku, frappée par le séisme et le tsunami du 11 mars 2011.',
    epoques: {
      prehistoire: 'littoral de la baie de Matsushima, dont les amas coquilliers jōmon montrent une vie de pêche et de cueillette.',
      edo: 'ville fondée en 1601 par Date Masamune, seigneur d’un grand domaine du nord-est, bâtie autour du château d’Aoba.',
      contemporain: 'ville touchée par le séisme et le tsunami du 11 mars 2011, qui ont aussi causé l’accident de Fukushima.',
    },
    texte: [
      'Le littoral de la baie de Matsushima, près de Sendai, est parsemé d’amas coquilliers de l’époque Jōmon, dont le site de Satohama. Au Moyen Âge, la région du Tōhoku appartient à des seigneurs locaux. En 1601, Date Masamune fonde Sendai et construit le château d’Aoba. Il fait aussi envoyer à l’étranger une ambassade, menée par Hasekura Tsunenaga, vers l’Europe.',
      'Le domaine des Date reste puissant sous les Tokugawa. Après 1868, Sendai devient un centre militaire et universitaire, avec l’université du Tōhoku. Le mausolée de Masamune, Zuihōden, et la fête de Tanabata sont des repères culturels. La ville est nommée « cité des arbres » pour ses avenues.',
      'Le 11 mars 2011, un séisme de magnitude 9 frappe le large du Tōhoku. Le tsunami ravage la côte, de Miyagi à Fukushima, avec près de vingt mille morts ou disparus. La centrale nucléaire de Fukushima Daiichi subit une grave panne ; des dizaines de milliers d’habitants sont évacués. La reconstruction et le démantèlement se poursuivent ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Bilan humain : environ 18 000 à 20 000 morts ou disparus selon le mode de décompte (victimes directes et décès liés à la catastrophe).' },
    ],
    vocab: [['津波{つなみ}', 'tsunami'], ['震災{しんさい}', 'catastrophe sismique'], ['東北{とうほく}', 'Tōhoku'], ['復興{ふっこう}', 'reconstruction']],
    personnages: [], recits: [], chapitres: ['jomon', 'ieyasu', 'heisei'], sources: ['wfr'],
    liens: ['https://fr.wikipedia.org/wiki/Sendai'],
  },
]);
