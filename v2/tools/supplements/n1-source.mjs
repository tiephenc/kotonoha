// KOTONOHA 2.0 · source rédactionnelle du parcours N1 (produit pour KOTONOHA 2.0, 20/11/2026).
// Contenu original : points de grammaire N1 absents du corpus V1 (la V1 en traite déjà une partie dans son N2 :
// をもって, をよそに, ものを, べく, きらいがある, まみれ, ずくめ…, non repris ici). Même format que n5-source.mjs.

export const MODULES = [
  [0, 3, 'Temps, limites et oppositions', 'N1', 1],
  [4, 7, 'Exclusion, ajout, sentiment et valeur', 'N1', 1],
  [8, 11, 'Circonstance, cause, apparence et but', 'N1', 0],
];

export const NIVEAU = { lv: 'N1', title: 'Lire le japonais soutenu', goal: 'Structures du japonais écrit et soutenu, textes argumentés, nuances de registre : comprendre la presse, les essais et les discours formels.' };

export const LECONS = [
  // ——— 1 ———
  {
    t: 'À peine… que', g: '〜や否や · 〜が早いか · 〜なり',
    intro: 'Trois façons de dire qu’une action suit immédiatement une autre. Toutes relèvent du récit : la seconde proposition décrit un fait observé, jamais une intention, un ordre ou une demande. や否や est le plus écrit ; なり insiste sur une réaction inattendue de la même personne.',
    gram: [
      ['〜や否や', 'V（辞書形）＋ や否{いな}や', 'dès que, à peine … que', 'Registre écrit. La seconde proposition est un fait accompli, souvent au passé : on ne peut pas y mettre 〜たい, 〜てください ou 〜よう. On trouve aussi la forme abrégée 〜や.', [
        ['ベルが|鳴{な}るや否{いな}や、|生徒{せいと}たちは|教室{きょうしつ}を|飛{と}び出{だ}した。', 'À peine la sonnerie avait-elle retenti que les élèves se ruèrent hors de la classe.'],
        ['新製品{しんせいひん}は|発売{はつばい}されるや否{いな}や、|品切{しなぎ}れになった。', 'Le nouveau produit fut en rupture de stock dès sa mise en vente.'],
        ['彼{かれ}は|席{せき}に|着{つ}くや否{いな}や、|資料{しりょう}を|広{ひろ}げて|説明{せつめい}を|始{はじ}めた。', 'À peine assis, il étala ses documents et commença son exposé.'],
      ]],
      ['〜が早いか', 'V（辞書形／た形）＋ が早{はや}いか', 'aussitôt que (réaction quasi simultanée)', 'Souligne la rapidité, presque la précipitation, de la seconde action. Même contrainte que や否や : la suite décrit un fait, pas une volonté du locuteur.', [
        ['子{こ}どもは|家{いえ}に|帰{かえ}るが早{はや}いか、|ゲームを|始{はじ}めた。', 'Sitôt rentré, l’enfant se mit à jouer aux jeux vidéo.'],
        ['弟{おとうと}は|布団{ふとん}に|入{はい}るが早{はや}いか、|寝息{ねいき}を|立{た}て始{はじ}めた。', 'À peine sous la couette, mon petit frère se mit à respirer comme un dormeur.'],
        ['ドアが|開{ひら}くが早{はや}いか、|客{きゃく}が|売{う}り場{ば}へ|殺到{さっとう}した。', 'Les portes s’étaient à peine ouvertes que les clients se ruèrent vers les rayons.'],
      ]],
      ['〜なり', 'V（辞書形）＋ なり', 'dès que (réaction inattendue, même sujet)', 'Les deux actions ont le même sujet, à la troisième personne, et la seconde surprend l’observateur. Ne pas confondre avec 〜たなり (« resté dans cet état » : 出{で}かけたなり帰{かえ}らない) ni avec 〜なりに (« à sa manière »).', [
        ['父{ちち}は|電話{でんわ}を|切{き}るなり、|黙{だま}って|出{で}かけていった。', 'Sitôt le téléphone raccroché, mon père sortit sans un mot.'],
        ['彼女{かのじょ}は|私{わたし}の|顔{かお}を|見{み}るなり、|泣{な}き出{だ}した。', 'Dès qu’elle vit mon visage, elle fondit en larmes.'],
        ['部長{ぶちょう}は|会議室{かいぎしつ}に|入{はい}るなり、|大声{おおごえ}で|怒鳴{どな}った。', 'À peine entré dans la salle de réunion, le directeur se mit à hurler.'],
      ]],
    ],
    voc: [['殺到', 'さっとう', 'afflux, ruée'], ['品切れ', 'しなぎれ', 'rupture de stock'], ['興奮', 'こうふん', 'excitation, exaltation'], ['憤慨', 'ふんがい', 'indignation'], ['鎮める', 'しずめる', 'calmer, apaiser'], ['喚起', 'かんき', 'éveil (de l’attention), appel'], ['擁護', 'ようご', 'défense, protection (d’une cause)'], ['怒鳴る', 'どなる', 'crier, hurler (de colère)']],
    kan: [['憤', 'indignation', 'フン', 'いきどお-る', '憤慨{ふんがい}・憤{いきどお}る'], ['鎮', 'calmer, apaiser', 'チン', 'しず-める', '鎮静{ちんせい}・鎮{しず}める'], ['喚', 'appeler, crier', 'カン', 'わめ-く', '喚起{かんき}・召喚{しょうかん}'], ['奮', 'stimuler, s’enflammer', 'フン', 'ふる-う', '興奮{こうふん}・奮{ふる}って'], ['興', 'essor, intérêt', 'コウ・キョウ', 'おこ-る', '興奮{こうふん}・復興{ふっこう}'], ['擁', 'embrasser, défendre', 'ヨウ', '—', '擁護{ようご}・抱擁{ほうよう}']],
    quiz: [
      ['空港{くうこう}に着{つ}く＿＿、彼{かれ}は家族{かぞく}に電話{でんわ}をかけた。', ['や否{いな}や', 'ことなしに', 'に至{いた}っては', 'とあって'], 'Succession immédiate, fait accompli : や否や.'],
      ['正{ただ}しい文{ぶん}はどれですか。', ['彼{かれ}は手紙{てがみ}を読{よ}むなり、顔色{かおいろ}を変{か}えた。', '私{わたし}は家{いえ}に帰{かえ}るなり、すぐ寝{ね}たいと思{おも}う。', '駅{えき}に着{つ}くなり、電話{でんわ}してください。', '起{お}きるなり、散歩{さんぽ}しよう。'], 'なり décrit un fait observé chez un tiers ; ni souhait, ni demande, ni proposition.'],
      ['「が早{はや}いか」の後{あと}に来{く}ることができないのはどれですか。', ['〜てください', '〜た（過去{かこ}の事実{じじつ}）', '〜始{はじ}めた', '〜ていった'], 'Pas d’ordre ni de demande après が早いか.'],
      ['「殺到」の読{よ}み方{かた}はどれですか。', ['さっとう', 'さつとう', 'ころとう', 'せっとう'], '殺 (サツ) + 到 (トウ) : さっとう, avec assimilation.'],
      ['「憤慨{ふんがい}する」に最{もっと}も近{ちか}い意味{いみ}はどれですか。', ['ひどく腹{はら}を立{た}てる', 'ひどく悲{かな}しむ', 'ひどく驚{おどろ}く', 'ひどく喜{よろこ}ぶ'], '憤慨 = indignation, colère devant une injustice.'],
    ],
    lect: { title: '開店{かいてん}の朝{あさ}', paras: ['駅前{えきまえ}に新{あたら}しい家電量販店{かでんりょうはんてん}が開店{かいてん}した。開店{かいてん}前{まえ}から、店{みせ}の前{まえ}には数百人{すうひゃくにん}の列{れつ}ができていた。', '午前{ごぜん}十時{じゅうじ}、扉{とびら}が開{ひら}くや否{いな}や、客{きゃく}たちは目玉{めだま}商品{しょうひん}の売{う}り場{ば}へ殺到{さっとう}した。限定{げんてい}百台{ひゃくだい}のテレビは、わずか五分{ごふん}で品切{しなぎ}れになった。', '買{か}えなかった客{きゃく}の中{なか}には憤慨{ふんがい}する者{もの}もおり、店員{てんいん}が必死{ひっし}に興奮{こうふん}を鎮{しず}めようとする場面{ばめん}も見{み}られた。', '店長{てんちょう}は「ご迷惑{めいわく}をおかけしました。次回{じかい}は整理券{せいりけん}を配{くば}るほか、お客様{きゃくさま}にも安全{あんぜん}への注意{ちゅうい}を喚起{かんき}していきたい」と話{はな}した。'], qs: [
      ['テレビが品切{しなぎ}れになったのはいつですか。', ['開店{かいてん}から五分{ごふん}ほどで', '開店{かいてん}の前{まえ}に', '昼{ひる}ごろ', '翌日{よくじつ}'], '« わずか五分で品切れになった ».'],
      ['店員{てんいん}は何{なに}をしようとしましたか。', ['客{きゃく}を落{お}ち着{つ}かせること', '値段{ねだん}を下{さ}げること', '列{れつ}を作{つく}らせること', 'テレビを追加{ついか}すること'], '« 興奮を鎮めようとする » = calmer les clients.'],
      ['店長{てんちょう}は次回{じかい}どうすると言{い}っていますか。', ['整理券{せいりけん}を配{くば}るなどして安全{あんぜん}に配慮{はいりょ}する', '開店{かいてん}時間{じかん}を早{はや}める', '限定{げんてい}商品{しょうひん}をやめる', '店{みせ}を広{ひろ}くする'], '« 次回は整理券を配るほか、お客様にも安全への注意を喚起していきたい ».'],
    ] },
    ecoute: { title: '帰{かえ}ってくるなり', lines: [['F', '最近{さいきん}、お兄{にい}さん、どうかしたの？'], ['M', '仕事{しごと}が大変{たいへん}みたいでね。昨日{きのう}も帰{かえ}ってくるなり、何{なに}も食{た}べずに部屋{へや}にこもっちゃったんだ。'], ['F', 'そう…。少{すこ}し心配{しんぱい}だね。'], ['M', '週末{しゅうまつ}にでも、ゆっくり話{はなし}を聞{き}いてみるよ。']], qs: [
      ['お兄{にい}さんは昨日{きのう}、帰{かえ}ってからどうしましたか。', ['すぐ自分{じぶん}の部屋{へや}に入{はい}った', '家族{かぞく}と食事{しょくじ}をした', 'すぐまた出{で}かけた', '妹{いもうと}に相談{そうだん}した'], '« 帰ってくるなり、何も食べずに部屋にこもっちゃった ».'],
      ['男{おとこ}の人{ひと}はこれからどうするつもりですか。', ['週末{しゅうまつ}に兄{あに}の話{はなし}を聞{き}く', '兄{あに}の会社{かいしゃ}に電話{でんわ}する', '兄{あに}に仕事{しごと}を辞{や}めさせる', '何{なに}もしない'], '« 週末にでも、ゆっくり話を聞いてみるよ ».'],
    ] },
  },
  // ——— 2 ———
  {
    t: 'Point de départ et cas extrêmes', g: '〜を皮切りに · 〜に至っては · 〜そばから',
    intro: 'Trois structures qui organisent une série : を皮切りに annonce le premier élément d’une suite, に至っては met en avant le cas le plus frappant, そばから décrit un effort aussitôt réduit à néant, encore et encore.',
    gram: [
      ['〜を皮切りに（して）', 'N ＋ を皮切{かわき}りに（して／として）', 'à commencer par, en ouvrant par', 'Le nom désigne le premier événement d’une série qui se développe ensuite (tournée, expansion, prises de parole). Le reste de la phrase décrit cette extension.', [
        ['東京{とうきょう}公演{こうえん}を|皮切{かわき}りに、|全国{ぜんこく}十{じゅう}都市{とし}で|ツアーが|行{おこな}われる。', 'La tournée commencera à Tokyo et passera par dix villes du pays.'],
        ['彼{かれ}の|発言{はつげん}を|皮切{かわき}りに、|出席者{しゅっせきしゃ}が|次々{つぎつぎ}と|意見{いけん}を|述{の}べた。', 'Son intervention ouvrit le débat et les participants exprimèrent leur avis les uns après les autres.'],
        ['この|店{みせ}は|駅前{えきまえ}の|一号店{いちごうてん}を|皮切{かわき}りに、|各地{かくち}に|店舗{てんぽ}を|広{ひろ}げた。', 'Partie de son premier magasin devant la gare, l’enseigne s’est implantée un peu partout.'],
      ]],
      ['〜に至っては', 'N ＋ に至{いた}っては', 'quant à … (le cas le plus extrême)', 'Après une constatation générale (souvent négative), on cite le cas le plus marqué. Le ton est critique ou désabusé.', [
        ['社員{しゃいん}は|皆{みな}|疲{つか}れているが、|課長{かちょう}に|至{いた}っては|三日{みっか}も|家{いえ}に|帰{かえ}っていない。', 'Tous les employés sont épuisés ; quant au chef de service, il n’est pas rentré chez lui depuis trois jours.'],
        ['英語{えいご}も|苦手{にがて}だが、|数学{すうがく}に|至{いた}っては|全{まった}く|分{わ}からない。', 'Je ne suis pas fort en anglais, et en maths, alors, je ne comprends rien du tout.'],
        ['誰{だれ}も|手伝{てつだ}ってくれない。|兄{あに}に|至{いた}っては、|文句{もんく}ばかり|言{い}っている。', 'Personne ne m’aide. Mon frère, lui, ne fait que se plaindre.'],
      ]],
      ['〜そばから', 'V（辞書形／た形）＋ そばから', 'à peine … que déjà (et cela se répète)', 'Une action est aussitôt annulée par une autre, de façon répétée, ce qui exaspère. Ne s’emploie pas pour un fait unique.', [
        ['片付{かたづ}ける|そばから、|子{こ}どもが|部屋{へや}を|散{ち}らかす。', 'J’ai à peine rangé que les enfants remettent la chambre en désordre.'],
        ['聞{き}いた|そばから|忘{わす}れてしまう。', 'J’oublie aussitôt ce qu’on vient de me dire.'],
        ['雪{ゆき}かきを|する|そばから、|また|雪{ゆき}が|積{つ}もっていく。', 'À peine ai-je déblayé la neige qu’elle s’accumule à nouveau.'],
      ]],
    ],
    voc: [['皮切り', 'かわきり', 'commencement, ouverture (d’une série)'], ['披露', 'ひろう', 'présentation, dévoilement'], ['開拓', 'かいたく', 'défrichement ; conquête (d’un marché)'], ['匹敵', 'ひってき', 'égaler, rivaliser avec'], ['紛失', 'ふんしつ', 'perte (d’un objet)'], ['滞在', 'たいざい', 'séjour'], ['渋滞', 'じゅうたい', 'embouteillage'], ['散らかす', 'ちらかす', 'mettre en désordre']],
    kan: [['披', 'ouvrir, dévoiler', 'ヒ', '—', '披露{ひろう}・披露宴{ひろうえん}'], ['拓', 'défricher', 'タク', 'ひら-く', '開拓{かいたく}・干拓{かんたく}'], ['匹', 'égal ; (compteur d’animaux)', 'ヒツ', 'ひき', '匹敵{ひってき}・一匹{いっぴき}'], ['敵', 'ennemi, adversaire', 'テキ', 'かたき', '敵{てき}・匹敵{ひってき}'], ['紛', 'confus, se mêler', 'フン', 'まぎ-れる', '紛失{ふんしつ}・紛{まぎ}らわしい'], ['滞', 'stagner, séjourner', 'タイ', 'とどこお-る', '滞在{たいざい}・渋滞{じゅうたい}']],
    quiz: [
      ['大阪{おおさか}での展示会{てんじかい}＿＿、新製品{しんせいひん}は世界{せかい}各地{かくち}で紹介{しょうかい}された。', ['を皮切{かわき}りに', 'に至{いた}っては', 'そばから', 'なり'], 'Premier événement d’une série qui s’étend : を皮切りに.'],
      ['クラスの成績{せいせき}は全体{ぜんたい}に悪{わる}いが、田中君{たなかくん}＿＿、全{ぜん}科目{かもく}が赤点{あかてん}だ。', ['に至{いた}っては', 'を皮切{かわき}りに', 'にあって', 'をおいて'], 'Le cas le plus extrême d’un constat négatif : に至っては.'],
      ['「〜そばから」の使{つか}い方{かた}が正{ただ}しいのはどれですか。', ['覚{おぼ}えたそばから、新{あたら}しい単語{たんご}を忘{わす}れる。', '一度{いちど}だけ、家{いえ}を出{で}たそばから雨{あめ}が降{ふ}った。', '明日{あした}、着{つ}いたそばから連絡{れんらく}します。', '彼{かれ}は大学{だいがく}を卒業{そつぎょう}したそばから結婚{けっこん}した。'], 'そばから exprime une répétition frustrante, pas un fait unique ni une intention.'],
      ['「匹敵{ひってき}する」の意味{いみ}に最{もっと}も近{ちか}いのはどれですか。', ['同{おな}じぐらいの力{ちから}や価値{かち}がある', '激{はげ}しく争{あらそ}う', 'はるかに劣{おと}る', '協力{きょうりょく}する'], '匹敵 = égaler, être à la hauteur de.'],
      ['「渋滞」の読{よ}み方{かた}はどれですか。', ['じゅうたい', 'しぶたい', 'じゅうだい', 'しゅうたい'], '渋 (ジュウ) + 滞 (タイ).'],
    ],
    lect: { title: '地方{ちほう}発{はつ}の企業{きぎょう}', paras: ['北陸{ほくりく}の小{ちい}さな町{まち}で創業{そうぎょう}した菓子{かし}メーカーが、いま全国{ぜんこく}の注目{ちゅうもく}を集{あつ}めている。', '十年前{じゅうねんまえ}、地元{じもと}の駅{えき}に開{ひら}いた一号店{いちごうてん}を皮切{かわき}りに、同社{どうしゃ}は東京{とうきょう}や大阪{おおさか}にも販路{はんろ}を開拓{かいたく}してきた。今年{ことし}は海外{かいがい}の見本市{みほんいち}で新作{しんさく}を披露{ひろう}し、大手{おおて}に匹敵{ひってき}する評価{ひょうか}を得{え}た。', 'もっとも、成長{せいちょう}は順調{じゅんちょう}だったわけではない。人手{ひとで}不足{ぶそく}は深刻{しんこく}で、製造{せいぞう}部門{ぶもん}に至{いた}っては、一時{いちじ}、注文{ちゅうもん}の半分{はんぶん}しかこなせない状態{じょうたい}だったという。', '社長{しゃちょう}は「人{ひと}を育{そだ}てるそばから都会{とかい}へ出{で}ていく。それでも、この町{まち}で作{つく}ることに意味{いみ}がある」と語{かた}る。'], qs: [
      ['この会社{かいしゃ}はどのように成長{せいちょう}しましたか。', ['地元{じもと}の一号店{いちごうてん}から始{はじ}めて販路{はんろ}を広{ひろ}げた', '最初{さいしょ}から東京{とうきょう}に店{みせ}を出{だ}した', '海外{かいがい}の会社{かいしゃ}と合併{がっぺい}した', '大手{おおて}に買収{ばいしゅう}された'], '« 一号店を皮切りに、東京や大阪にも販路を開拓してきた ».'],
      ['製造{せいぞう}部門{ぶもん}はどんな状態{じょうたい}でしたか。', ['注文{ちゅうもん}の半分{はんぶん}しか作{つく}れないことがあった', '人{ひと}が余{あま}っていた', '新作{しんさく}を作{つく}る余裕{よゆう}があった', '海外{かいがい}に移転{いてん}した'], '« 製造部門に至っては、一時、注文の半分しかこなせない状態だった ».'],
      ['社長{しゃちょう}の言葉{ことば}から分{わ}かることはどれですか。', ['育{そだ}てた人材{じんざい}がすぐ都会{とかい}へ流出{りゅうしゅつ}してしまう', '都会{とかい}に工場{こうじょう}を移{うつ}したい', '人{ひと}を育{そだ}てる必要{ひつよう}はない', '町{まち}の人口{じんこう}が増{ふ}えている'], '« 人を育てるそばから都会へ出ていく ».'],
    ] },
    ecoute: { title: '片付{かたづ}けても片付{かたづ}けても', lines: [['F', '最近{さいきん}、机{つくえ}の上{うえ}がすごいね。'], ['M', '整理{せいり}するそばから書類{しょるい}が届{とど}くんだよ。今週{こんしゅう}は会議{かいぎ}が五つもあって。'], ['F', '大事{だいじ}な書類{しょるい}を紛失{ふんしつ}しないようにね。'], ['M', 'うん、週末{しゅうまつ}にまとめて電子化{でんしか}するつもり。']], qs: [
      ['男{おとこ}の人{ひと}の机{つくえ}が散{ち}らかっているのはどうしてですか。', ['片付{かたづ}けてもすぐ新{あたら}しい書類{しょるい}が来{く}るから', '片付{かたづ}けるのが嫌{きら}いだから', '書類{しょるい}を紛失{ふんしつ}したから', '会議{かいぎ}がなかったから'], '« 整理するそばから書類が届く ».'],
      ['男{おとこ}の人{ひと}は週末{しゅうまつ}に何{なに}をしますか。', ['書類{しょるい}を電子化{でんしか}する', '会議{かいぎ}に出{で}る', '書類{しょるい}を捨{す}てる', '新{あたら}しい机{つくえ}を買{か}う'], '« 週末にまとめて電子化するつもり ».'],
    ] },
  },
  // ——— 3 ———
  {
    t: 'Malgré et même si', g: '〜をものともせず · 〜といえども · 〜ではあるまいし',
    intro: 'Trois manières d’opposer une difficulté ou une qualité à ce qui suit. をものともせず fait l’éloge d’une personne qui surmonte un obstacle ; といえども, très écrit, rappelle qu’un statut ne dispense de rien ; ではあるまいし, oral, sert à reprocher une attitude.',
    gram: [
      ['〜をものともせず（に）', 'N ＋ をものともせず（に）', 'sans se laisser arrêter par', 'Décrit, souvent avec admiration, quelqu’un d’autre que le locuteur qui affronte un obstacle (blessure, intempéries, opposition). On ne l’emploie guère pour soi-même (ce serait se vanter).', [
        ['彼{かれ}は|足{あし}の|けがを|ものともせず、|最後{さいご}まで|走{はし}り抜{ぬ}いた。', 'Il a couru jusqu’au bout, sans se soucier de sa blessure à la jambe.'],
        ['救助隊{きゅうじょたい}は|激{はげ}しい|雨{あめ}を|ものともせずに|捜索{そうさく}を|続{つづ}けた。', 'Les secouristes ont poursuivi les recherches malgré une pluie battante.'],
        ['周囲{しゅうい}の|反対{はんたい}を|ものともせず、|彼女{かのじょ}は|起業{きぎょう}の|道{みち}を|選{えら}んだ。', 'Bravant l’opposition de son entourage, elle a choisi de créer son entreprise.'],
      ]],
      ['〜といえども', 'N／普通形 ＋ といえども', 'même si, tout … que', 'Registre écrit et formel. On admet un fait (un statut, une qualité) pour dire qu’il ne change rien à ce qui suit, souvent une règle ou une limite. Renforcé par いかに / たとえ.', [
        ['子{こ}ども|といえども、|ルールは|守{まも}らなければならない。', 'Même un enfant doit respecter les règles.'],
        ['プロの|料理人{りょうりにん}といえども、|失敗{しっぱい}することは|ある。', 'Même un cuisinier professionnel peut se tromper.'],
        ['いかに|忙{いそが}しいといえども、|連絡{れんらく}くらいは|できるはずだ。', 'Aussi occupé soit-il, il pourrait au moins donner des nouvelles.'],
      ]],
      ['〜ではあるまいし', 'N ＋ ではあるまいし（口語{こうご}：じゃあるまいし）', 'ce n’est pas comme si…', 'À l’oral, pour reprocher ou rassurer : « tu n’es pas un enfant, alors… ». La suite est un conseil, un reproche ou une affirmation du locuteur.', [
        ['子{こ}どもでは|あるまいし、|自分{じぶん}のことは|自分{じぶん}で|しなさい。', 'Tu n’es plus un enfant : occupe-toi de tes affaires toi-même.'],
        ['神様{かみさま}じゃ|あるまいし、|未来{みらい}のことなんか|分{わ}からないよ。', 'Je ne suis pas Dieu : comment veux-tu que je connaisse l’avenir ?'],
        ['一生{いっしょう}|会{あ}えないわけでは|あるまいし、|そんなに|泣{な}かないで。', 'Ce n’est pas comme si on ne devait plus jamais se revoir : ne pleure pas comme ça.'],
      ]],
    ],
    voc: [['克服', 'こくふく', 'surmonter, vaincre (une difficulté)'], ['闘病', 'とうびょう', 'lutte contre la maladie'], ['鍛錬', 'たんれん', 'entraînement rigoureux'], ['鍛える', 'きたえる', 'entraîner, forger'], ['賢明', 'けんめい', 'sage, judicieux'], ['幼稚', 'ようち', 'puéril, infantile'], ['捜索', 'そうさく', 'recherches (d’une personne disparue)'], ['起業', 'きぎょう', 'création d’entreprise']],
    kan: [['克', 'vaincre, surmonter', 'コク', '—', '克服{こくふく}・克明{こくめい}'], ['闘', 'combattre', 'トウ', 'たたか-う', '闘病{とうびょう}・格闘{かくとう}'], ['鍛', 'forger', 'タン', 'きた-える', '鍛錬{たんれん}・鍛{きた}える'], ['錬', 'affiner, polir', 'レン', '—', '鍛錬{たんれん}・錬金術{れんきんじゅつ}'], ['賢', 'sage, intelligent', 'ケン', 'かしこ-い', '賢明{けんめい}・賢{かしこ}い'], ['稚', 'jeune, immature', 'チ', '—', '幼稚{ようち}・稚拙{ちせつ}']],
    quiz: [
      ['選手{せんしゅ}たちは厳{きび}しい暑{あつ}さ＿＿、最後{さいご}まで戦{たたか}い抜{ぬ}いた。', ['をものともせず', 'ではあるまいし', 'に至{いた}っては', 'を皮切{かわき}りに'], 'Obstacle surmonté avec admiration : をものともせず.'],
      ['大臣{だいじん}＿＿、法律{ほうりつ}に違反{いはん}すれば処罰{しょばつ}される。', ['といえども', 'ではあるまいし', 'をものともせず', 'なり'], 'Statut qui ne dispense pas de la règle, registre écrit : といえども.'],
      ['「〜ではあるまいし」の使{つか}い方{かた}が正{ただ}しいのはどれですか。', ['初心者{しょしんしゃ}ではあるまいし、こんなミスをするなんて。', '私{わたし}は学生{がくせい}ではあるまいし、毎日{まいにち}勉強{べんきょう}しています。', '雨{あめ}ではあるまいし、明日{あした}は晴{は}れるでしょう。', '彼{かれ}は先生{せんせい}ではあるまいし、とても親切{しんせつ}だ。'], 'ではあるまいし introduit un reproche ou un conseil fondé sur ce que la personne n’est pas.'],
      ['「をものともせず」について正{ただ}しいのはどれですか。', ['ふつう話{はな}し手{て}自身{じしん}のことには使{つか}わない', '命令{めいれい}の文{ぶん}によく使{つか}う', '話{はな}し言葉{ことば}で軽{かる}い冗談{じょうだん}に使{つか}う', '原因{げんいん}を表{あらわ}す'], 'C’est un regard extérieur et admiratif sur l’action d’un tiers.'],
      ['「鍛錬」の読{よ}み方{かた}はどれですか。', ['たんれん', 'かれん', 'たんけん', 'きたれん'], '鍛 (タン) + 錬 (レン).'],
    ],
    lect: { title: '車{くるま}いすのランナー', paras: ['先月{せんげつ}の市民{しみん}マラソンで、車{くるま}いすの部{ぶ}に出場{しゅつじょう}した七十二{ななじゅうに}歳{さい}の男性{だんせい}が完走{かんそう}を果{は}たした。', '男性{だんせい}は五年前{ごねんまえ}に大病{たいびょう}を患{わずら}い、長{なが}い闘病{とうびょう}生活{せいかつ}を送{おく}った。医師{いし}からは「無理{むり}をしないのが賢明{けんめい}だ」と言{い}われたが、毎朝{まいあさ}の鍛錬{たんれん}を欠{か}かさなかった。', '当日{とうじつ}は冷{つめ}たい雨{あめ}が降{ふ}り続{つづ}いたが、男性{だんせい}は悪天候{あくてんこう}をものともせず、四十二{よんじゅうに}キロを走{はし}り切{き}った。', '「高齢者{こうれいしゃ}といえども、目標{もくひょう}を持{も}てば体{からだ}は応{こた}えてくれる。病気{びょうき}を克服{こくふく}できたのは、そのおかげです」と男性{だんせい}は笑顔{えがお}で語{かた}った。'], qs: [
      ['医師{いし}は男性{だんせい}に何{なに}と言{い}いましたか。', ['無理{むり}をしないほうがいい', 'マラソンに出{で}るべきだ', '毎朝{まいあさ}走{はし}りなさい', 'もう治{なお}らない'], '« 無理をしないのが賢明だ ».'],
      ['マラソンの日{ひ}の天気{てんき}はどうでしたか。', ['冷{つめ}たい雨{あめ}だった', 'よく晴{は}れていた', '雪{ゆき}が降{ふ}った', '強{つよ}い風{かぜ}が吹{ふ}いた'], '« 当日は冷たい雨が降り続いた ».'],
      ['男性{だんせい}の言葉{ことば}の内容{ないよう}に合{あ}うのはどれですか。', ['年{とし}を取{と}っても目標{もくひょう}があれば体{からだ}は応{こた}えてくれる', '高齢者{こうれいしゃ}は走{はし}らないほうがいい', '医師{いし}の言{い}うとおりにした', '病気{びょうき}はまだ治{なお}っていない'], '« 高齢者といえども、目標を持てば体は応えてくれる ».'],
    ] },
    ecoute: { title: '子{こ}どもじゃあるまいし', lines: [['F', 'ねえ、また朝{あさ}ご飯{はん}食{た}べないで出{で}かけるの？'], ['M', '時間{じかん}がないんだよ。'], ['F', '子{こ}どもじゃあるまいし、もう少{すこ}し早{はや}く起{お}きればいいでしょう。'], ['M', '分{わ}かったよ。明日{あした}から目覚{めざ}ましを三十分{さんじゅっぷん}早{はや}くする。']], qs: [
      ['女{おんな}の人{ひと}は何{なに}を言{い}いたいのですか。', ['大人{おとな}なのだから早{はや}く起{お}きるべきだ', '朝{あさ}ご飯{はん}は食{た}べなくてもいい', '子{こ}どもは早{はや}く寝{ね}るべきだ', '会社{かいしゃ}に遅{おく}れてもいい'], '« 子どもじゃあるまいし » : reproche adressé à un adulte.'],
      ['男{おとこ}の人{ひと}は明日{あした}からどうしますか。', ['三十分{さんじゅっぷん}早{はや}く起{お}きる', '朝{あさ}ご飯{はん}を会社{かいしゃ}で食{た}べる', '目覚{めざ}ましを止{と}める', '仕事{しごと}を休{やす}む'], '« 目覚ましを三十分早くする ».'],
    ] },
  },
  // ——— 4 ———
  {
    t: 'Même pas, ne serait-ce que', g: '〜すら · 〜たりとも · 〜なりとも',
    intro: 'Pour insister sur un minimum : すら (même cela), たりとも (pas même un seul, avec une négation) et なりとも (ne serait-ce qu’un peu, dans un souhait). Ces trois particules donnent au discours une tonalité soutenue et émotive.',
    gram: [
      ['〜すら', 'N（＋助詞{じょし}）＋ すら（ですら）', 'même (le minimum)', 'Équivalent soutenu de さえ : on cite le cas le plus élémentaire pour souligner l’extrême. Le plus souvent dans une phrase négative ou difficile. Après un nom sujet, on trouve ですら.', [
        ['忙{いそが}しくて、|食事{しょくじ}を|する|時間{じかん}すら|ない。', 'Je suis tellement occupé que je n’ai même pas le temps de manger.'],
        ['彼{かれ}は|自分{じぶん}の|名前{なまえ}すら|書{か}けないほど|疲{つか}れていた。', 'Il était si épuisé qu’il ne pouvait même plus écrire son nom.'],
        ['そんな|簡単{かんたん}なことは|子{こ}どもですら|知{し}っている。', 'Même un enfant sait une chose aussi simple.'],
      ]],
      ['一＋助数詞{じょすうし}＋たりとも〜ない', '一円{いちえん}たりとも 無駄{むだ}にできない', 'pas même un seul', 'Après « un + compteur », avec une négation ou une interdiction : on refuse catégoriquement la moindre exception. Ton solennel.', [
        ['一円{いちえん}|たりとも|無駄{むだ}には|できない。', 'Je ne peux pas gaspiller ne serait-ce qu’un yen.'],
        ['試験{しけん}まで|一日{いちにち}|たりとも|休{やす}む|つもりは|ない。', 'Je n’ai pas l’intention de prendre un seul jour de repos d’ici l’examen.'],
        ['この|先{さき}は、|一歩{いっぽ}|たりとも|入{はい}っては|ならない。', 'Au-delà, il est interdit de faire un seul pas.'],
      ]],
      ['〜なりとも', '少{すこ}し／多少{たしょう}／一目{ひとめ} ＋ なりとも', 'ne serait-ce que (un peu)', 'Exprime le souhait d’obtenir au moins un minimum : 少しなりとも, 一目なりとも, 多少なりとも. La suite est un souhait, un espoir ou une possibilité.', [
        ['少{すこ}し|なりとも、|お役{やく}に|立{た}てれば|うれしいです。', 'Je serais heureux de vous être utile, ne serait-ce qu’un peu.'],
        ['一目{ひとめ}|なりとも、|故郷{こきょう}の|母{はは}に|会{あ}いたい。', 'J’aimerais voir ma mère restée au pays, ne serait-ce qu’un instant.'],
        ['多少{たしょう}|なりとも|経験{けいけん}が|あれば、|採用{さいよう}される|可能性{かのうせい}は|ある。', 'Avec un minimum d’expérience, on a une chance d’être embauché.'],
      ]],
    ],
    voc: [['悲惨', 'ひさん', 'tragique, misérable'], ['惨め', 'みじめ', 'pitoyable, misérable'], ['哀愁', 'あいしゅう', 'mélancolie'], ['慈善', 'じぜん', 'charité, bienfaisance'], ['追悼', 'ついとう', 'hommage aux morts'], ['弔問', 'ちょうもん', 'visite de condoléances'], ['無駄', 'むだ', 'gaspillage, inutile'], ['故郷', 'こきょう', 'pays natal']],
    kan: [['惨', 'cruel, tragique', 'サン・ザン', 'みじ-め', '悲惨{ひさん}・惨{みじ}め'], ['哀', 'triste, pitié', 'アイ', 'あわ-れ', '哀愁{あいしゅう}・哀{あわ}れ'], ['愁', 'tristesse, inquiétude', 'シュウ', 'うれ-い', '哀愁{あいしゅう}・郷愁{きょうしゅう}'], ['慈', 'bienveillance', 'ジ', 'いつく-しむ', '慈善{じぜん}・慈悲{じひ}'], ['悼', 'déplorer (un décès)', 'トウ', 'いた-む', '追悼{ついとう}・悼{いた}む'], ['弔', 'condoléances', 'チョウ', 'とむら-う', '弔問{ちょうもん}・弔{とむら}う']],
    quiz: [
      ['手{て}が震{ふる}えて、コップ＿＿持{も}てなかった。', ['すら', 'たりとも', 'なりとも', 'に至{いた}っては'], 'Le minimum qu’on ne parvient même pas à faire : すら.'],
      ['この契約書{けいやくしょ}の内容{ないよう}は一字{いちじ}＿＿変更{へんこう}できない。', ['たりとも', 'なりとも', 'ことなしに', 'ばこそ'], '« un + compteur » + négation catégorique : たりとも.'],
      ['少{すこ}し＿＿、被災地{ひさいち}の方々{かたがた}の力{ちから}になりたい。', ['なりとも', 'たりとも', 'すら', 'をおいて'], 'Souhait d’un minimum : 少しなりとも.'],
      ['「たりとも」の後{あと}に続{つづ}くのはどれですか。', ['否定{ひてい}や禁止{きんし}の表現{ひょうげん}', '願望{がんぼう}の表現{ひょうげん}', '推量{すいりょう}の表現{ひょうげん}', '感謝{かんしゃ}の表現{ひょうげん}'], 'たりとも appelle une négation : 〜ない, 〜てはならない.'],
      ['「追悼」の読{よ}み方{かた}はどれですか。', ['ついとう', 'ついたく', 'おいとう', 'ついちょう'], '追 (ツイ) + 悼 (トウ).'],
    ],
    lect: { title: '震災{しんさい}から十年{じゅうねん}', paras: ['十年前{じゅうねんまえ}の大地震{だいじしん}で、この町{まち}は壊滅的{かいめつてき}な被害{ひがい}を受{う}けた。当時{とうじ}の様子{ようす}は悲惨{ひさん}というほかなく、水{みず}すら手{て}に入{はい}らない日{ひ}が続{つづ}いた。', '今日{きょう}、町{まち}の広場{ひろば}で追悼{ついとう}式典{しきてん}が行{おこな}われ、多{おお}くの住民{じゅうみん}が犠牲者{ぎせいしゃ}の冥福{めいふく}を祈{いの}った。', '式典{しきてん}で挨拶{あいさつ}した町長{ちょうちょう}は「あの日{ひ}のことは一日{いちにち}たりとも忘{わす}れたことはない」と述{の}べた。', '会場{かいじょう}には全国{ぜんこく}から寄{よ}せられた手紙{てがみ}も展示{てんじ}された。その一通{いっつう}には「少{すこ}しなりとも、皆{みな}さんの心{こころ}の支{ささ}えになれば」と記{しる}されていた。'], qs: [
      ['地震{じしん}の直後{ちょくご}、町{まち}はどんな状況{じょうきょう}でしたか。', ['水{みず}さえ手{て}に入{はい}らなかった', '被害{ひがい}はほとんどなかった', 'すぐに元{もと}どおりになった', '食料{しょくりょう}は十分{じゅうぶん}あった'], '« 水すら手に入らない日が続いた ».'],
      ['町長{ちょうちょう}の言葉{ことば}の意味{いみ}はどれですか。', ['あの日{ひ}のことを忘{わす}れた日{ひ}は一日{いちにち}もない', '一日{いちにち}だけ忘{わす}れたことがある', 'もう忘{わす}れたい', '忘{わす}れてもかまわない'], '一日たりとも + négation = pas un seul jour.'],
      ['手紙{てがみ}を書{か}いた人{ひと}の気持{きも}ちに合{あ}うのはどれですか。', ['わずかでも住民{じゅうみん}を支{ささ}えたい', '町{まち}に引{ひ}っ越{こ}したい', '式典{しきてん}に参加{さんか}したかった', '寄付{きふ}を求{もと}めている'], '« 少しなりとも、皆さんの心の支えになれば ».'],
    ] },
    ecoute: { title: '一分{いっぷん}たりとも', lines: [['M', '部長{ぶちょう}、来週{らいしゅう}のプレゼンの準備{じゅんび}、間{ま}に合{あ}いそうにないんですが…。'], ['F', '先方{せんぽう}は時間{じかん}に厳{きび}しい会社{かいしゃ}だから、一分{いっぷん}たりとも遅{おく}れるわけにはいかないの。'], ['M', 'では、資料{しりょう}作成{さくせい}を少{すこ}しなりとも手伝{てつだ}っていただけませんか。'], ['F', '分{わ}かった。午後{ごご}、一緒{いっしょ}に見直{みなお}しましょう。']], qs: [
      ['女{おんな}の人{ひと}によると、プレゼンについて何{なに}が大切{たいせつ}ですか。', ['少{すこ}しも遅{おく}れないこと', '資料{しりょう}を短{みじか}くすること', '先方{せんぽう}と食事{しょくじ}をすること', '日程{にってい}を変{か}えること'], '« 一分たりとも遅れるわけにはいかない ».'],
      ['男{おとこ}の人{ひと}は何{なに}を頼{たの}みましたか。', ['資料{しりょう}作成{さくせい}を少{すこ}しでも手伝{てつだ}ってほしい', 'プレゼンを延期{えんき}してほしい', '代{か}わりに発表{はっぴょう}してほしい', '先方{せんぽう}に謝{あやま}ってほしい'], '« 資料作成を少しなりとも手伝っていただけませんか ».'],
    ] },
  },
  // ——— 5 ———
  {
    t: 'Nul autre que, sans quoi rien', g: '〜をおいて · 〜なくして（は） · 〜ことなしに',
    intro: 'Pour désigner ce qui est indispensable : をおいて（ほかに）〜ない (nul autre que), なくして(は) (sans cela, impossible) et ことなしに (sans faire cela). Ces formes, fréquentes dans les discours et les remerciements, appartiennent au registre soutenu.',
    gram: [
      ['〜をおいて（ほかに）〜ない', 'N ＋ をおいて（ほかに）〜ない', 'nul autre que, rien d’autre que', 'Désigne la seule personne, le seul moment ou le seul choix possible, avec une valeur d’éloge. Toujours suivi d’une négation (いない, ない, 考えられない).', [
        ['この|役{やく}を|演{えん}じられるのは、|彼{かれ}を|おいて|ほかに|いない。', 'Personne d’autre que lui ne peut jouer ce rôle.'],
        ['留学{りゅうがく}するなら|今{いま}を|おいて|ほかに|ない。', 'Si je dois partir étudier à l’étranger, c’est maintenant ou jamais.'],
        ['会長{かいちょう}の|後継者{こうけいしゃ}は、|山本{やまもと}さんを|おいて|考{かんが}えられない。', 'On ne voit personne d’autre que M. Yamamoto pour succéder au président.'],
      ]],
      ['〜なくして（は）', 'N ＋ なくして（は）〜ない', 'sans …, impossible de …', 'Le nom est une condition indispensable ; la suite est une négation ou une impossibilité. Très fréquent dans les remerciements officiels (ご協力なくして…).', [
        ['皆様{みなさま}の|ご協力{きょうりょく}|なくして、|この|成功{せいこう}は|ありませんでした。', 'Sans votre concours, ce succès n’aurait pas été possible.'],
        ['努力{どりょく}|なくしては、|夢{ゆめ}の|実現{じつげん}は|あり得{え}ない。', 'Sans effort, un rêve ne se réalise pas.'],
        ['信頼{しんらい}|なくして、|良{よ}い|人間{にんげん}関係{かんけい}は|築{きず}けない。', 'Sans confiance, on ne bâtit pas de bonnes relations humaines.'],
      ]],
      ['〜ことなしに', 'V（辞書形）＋ ことなしに', 'sans faire … (condition nécessaire)', 'Équivalent écrit de 〜ないで / 〜ずに. Dans « 〜ことなしに〜ない », il exprime qu’une action est indispensable pour obtenir le résultat.', [
        ['失敗{しっぱい}を|経験{けいけん}する|ことなしに、|本当{ほんとう}の|成長{せいちょう}は|ない。', 'On ne progresse pas vraiment sans faire l’expérience de l’échec.'],
        ['誰{だれ}にも|頼{たよ}る|ことなしに、|一人{ひとり}で|問題{もんだい}を|解決{かいけつ}した。', 'Il a résolu le problème seul, sans compter sur personne.'],
        ['相手{あいて}の|話{はなし}を|聞{き}く|ことなしに、|判断{はんだん}を|下{くだ}すべきではない。', 'On ne devrait pas juger sans avoir écouté l’autre.'],
      ]],
    ],
    voc: [['卓越', 'たくえつ', 'excellence, supériorité'], ['顕著', 'けんちょ', 'remarquable, notable'], ['特殊', 'とくしゅ', 'spécial, particulier'], ['巨匠', 'きょしょう', 'grand maître'], ['巧妙', 'こうみょう', 'habile, ingénieux'], ['崇高', 'すうこう', 'sublime, noble'], ['後継者', 'こうけいしゃ', 'successeur'], ['築く', 'きずく', 'bâtir, construire']],
    kan: [['卓', 'table ; éminent', 'タク', '—', '卓越{たくえつ}・食卓{しょくたく}'], ['顕', 'manifeste, visible', 'ケン', '—', '顕著{けんちょ}・顕微鏡{けんびきょう}'], ['殊', 'particulier', 'シュ', 'こと', '特殊{とくしゅ}・殊{こと}に'], ['匠', 'artisan, maître', 'ショウ', 'たくみ', '巨匠{きょしょう}・師匠{ししょう}'], ['妙', 'étrange ; habile', 'ミョウ', '—', '巧妙{こうみょう}・微妙{びみょう}'], ['崇', 'vénérer, noble', 'スウ', 'あが-める', '崇拝{すうはい}・崇高{すうこう}']],
    quiz: [
      ['この難{むずか}しい手術{しゅじゅつ}ができる医師{いし}は、田中{たなか}先生{せんせい}＿＿ほかにいない。', ['をおいて', 'なくして', 'ことなしに', 'たりとも'], 'Seule personne capable : をおいてほかにいない.'],
      ['地域{ちいき}住民{じゅうみん}の理解{りかい}＿＿、この計画{けいかく}は進{すす}められない。', ['なくして', 'をおいて', 'すら', 'をものともせず'], 'Condition indispensable + impossibilité : なくして.'],
      ['「〜ことなしに〜ない」の形{かたち}で正{ただ}しい文{ぶん}はどれですか。', ['練習{れんしゅう}を重{かさ}ねることなしに、上達{じょうたつ}はない。', '練習{れんしゅう}をおいて、上達{じょうたつ}する。', '練習{れんしゅう}なくして、毎日{まいにち}上達{じょうたつ}する。', '練習{れんしゅう}することなしに、上手{じょうず}になりたい。'], 'ことなしに〜ない : l’action est indispensable au résultat.'],
      ['「〜をおいてほかにない」の意味{いみ}に最{もっと}も近{ちか}いのはどれですか。', ['ほかに適任{てきにん}の人{ひと}や機会{きかい}はない', 'ほかの人{ひと}にも頼{たの}める', '後{あと}でもかまわない', '理由{りゆう}は分{わ}からない'], 'Le sens : il n’y a pas d’autre choix possible.'],
      ['「顕著」の読{よ}み方{かた}はどれですか。', ['けんちょ', 'けんしょ', 'げんちょ', 'けんちゃく'], '顕 (ケン) + 著 (チョ).'],
    ],
    lect: { title: '伝統{でんとう}工芸{こうげい}の継承{けいしょう}', paras: ['漆器{しっき}の産地{さんち}として知{し}られるこの町{まち}で、ある巨匠{きょしょう}が八十年{はちじゅうねん}の生涯{しょうがい}を閉{と}じた。その卓越{たくえつ}した技術{ぎじゅつ}は、海外{かいがい}でも高{たか}く評価{ひょうか}されていた。', '漆器{しっき}作{づく}りには特殊{とくしゅ}な技法{ぎほう}が多{おお}く、長年{ながねん}の修業{しゅぎょう}を積{つ}むことなしに一人前{いちにんまえ}になることはできない。', '近年{きんねん}、後継者{こうけいしゃ}不足{ぶそく}が顕著{けんちょ}になる中{なか}、巨匠{きょしょう}は晩年{ばんねん}まで若{わか}い弟子{でし}の指導{しどう}を続{つづ}けた。「技{わざ}を伝{つた}えられるのは、今{いま}をおいてほかにない」というのが口癖{くちぐせ}だったという。', '弟子{でし}の一人{ひとり}は「師匠{ししょう}の厳{きび}しい指導{しどう}なくして、今{いま}の私{わたし}はありません」と語{かた}った。'], qs: [
      ['漆器{しっき}作{づく}りについて正{ただ}しいのはどれですか。', ['長{なが}い修業{しゅぎょう}をしないと一人前{いちにんまえ}になれない', '誰{だれ}でもすぐ作{つく}れる', '機械{きかい}で作{つく}るのが普通{ふつう}だ', '海外{かいがい}では知{し}られていない'], '« 長年の修業を積むことなしに一人前になることはできない ».'],
      ['巨匠{きょしょう}の口癖{くちぐせ}が表{あらわ}している考{かんが}えはどれですか。', ['技術{ぎじゅつ}を伝{つた}えるなら今{いま}しかない', '技術{ぎじゅつ}はいつか自然{しぜん}に伝{つた}わる', '弟子{でし}は必要{ひつよう}ない', '後継者{こうけいしゃ}はもう十分{じゅうぶん}いる'], '« 今をおいてほかにない » = c’est maintenant ou jamais.'],
      ['弟子{でし}の言葉{ことば}の意味{いみ}はどれですか。', ['師匠{ししょう}の指導{しどう}がなければ今{いま}の自分{じぶん}はない', '師匠{ししょう}の指導{しどう}は厳{きび}しすぎた', '師匠{ししょう}がいなくても成功{せいこう}できた', '師匠{ししょう}と意見{いけん}が合{あ}わなかった'], '« 師匠の厳しい指導なくして、今の私はありません ».'],
    ] },
    ecoute: { title: '新{あたら}しいリーダー', lines: [['M', '新{あたら}しいプロジェクトのリーダー、誰{だれ}がいいと思{おも}う？'], ['F', '経験{けいけん}と人望{じんぼう}を考{かんが}えたら、佐藤{さとう}さんをおいてほかにいないんじゃない？'], ['M', 'でも、本人{ほんにん}に聞{き}くことなしに決{き}めるわけにはいかないよね。'], ['F', 'そうだね。まず佐藤{さとう}さんの意向{いこう}を確{たし}かめよう。']], qs: [
      ['女{おんな}の人{ひと}は佐藤{さとう}さんについてどう考{かんが}えていますか。', ['リーダーに最{もっと}もふさわしい', '経験{けいけん}が足{た}りない', 'ほかの人{ひと}のほうがいい', 'リーダーに向{む}いていない'], '« 佐藤さんをおいてほかにいない ».'],
      ['二人{ふたり}はまず何{なに}をしますか。', ['佐藤{さとう}さんの意向{いこう}を確{たし}かめる', 'リーダーを決定{けってい}する', '会議{かいぎ}を開{ひら}く', '部長{ぶちょう}に報告{ほうこく}する'], '« まず佐藤さんの意向を確かめよう ».'],
    ] },
  },
  // ——— 6 ———
  {
    t: 'Sans parler de, plus encore', g: '〜はおろか · 〜もさることながら · 〜にもまして',
    intro: 'Pour graduer : はおろか écarte d’emblée le cas évident (« sans même parler de »), もさることながら reconnaît un premier atout pour en souligner un second, にもまして compare à ce qui servait déjà de référence.',
    gram: [
      ['〜はおろか', 'N ＋ はおろか、〜も／さえ〜ない', 'sans parler de, encore moins', 'On cite d’abord ce qui va de soi, puis un cas encore plus élémentaire introduit par も / さえ / すら. Le plus souvent négatif et chargé de déception. Ne s’emploie pas pour un ordre ou un souhait.', [
        ['彼{かれ}は|漢字{かんじ}は|おろか、|ひらがなも|読{よ}めない。', 'Il ne sait même pas lire les hiragana, alors les kanji…'],
        ['旅行{りょこう}は|おろか、|近所{きんじょ}に|出{で}かける|余裕{よゆう}も|ない。', 'Je n’ai même pas le temps de sortir dans le quartier, alors partir en voyage…'],
        ['貯金{ちょきん}は|おろか、|来月{らいげつ}の|家賃{やちん}も|払{はら}えそうに|ない。', 'Je ne pourrai sans doute même pas payer le loyer du mois prochain, alors épargner…'],
      ]],
      ['〜もさることながら', 'N ＋ もさることながら', 'non seulement …, mais surtout', 'On reconnaît la valeur du premier élément, puis on met l’accent sur le second, jugé plus important. Ton positif et soutenu.', [
        ['この|店{みせ}は|味{あじ}も|さることながら、|サービスの|良{よ}さで|評判{ひょうばん}だ。', 'Ce restaurant est réputé pour sa cuisine, certes, mais surtout pour la qualité de son service.'],
        ['彼女{かのじょ}は|才能{さいのう}も|さることながら、|努力{どりょく}を|惜{お}しまない|姿勢{しせい}が|素晴{すば}らしい。', 'Elle a du talent, mais c’est surtout son ardeur au travail qui est admirable.'],
        ['価格{かかく}も|さることながら、|デザインの|美{うつく}しさが|人気{にんき}の|理由{りゆう}だ。', 'Le prix compte, mais c’est surtout la beauté du design qui explique son succès.'],
      ]],
      ['〜にもまして', 'N ＋ にもまして', 'plus encore que', 'Compare à une référence déjà élevée : 例年にもまして (plus encore que les autres années), 以前にもまして. 何にもまして = avant tout, plus que tout.', [
        ['今年{ことし}の|夏{なつ}は|例年{れいねん}にも|まして|暑{あつ}い。', 'Cet été est encore plus chaud que d’habitude.'],
        ['彼{かれ}は|以前{いぜん}にも|まして|仕事{しごと}に|熱心{ねっしん}に|なった。', 'Il s’est montré plus zélé encore qu’avant dans son travail.'],
        ['何{なに}にも|まして|健康{けんこう}が|大切{たいせつ}だ。', 'La santé importe plus que tout.'],
      ]],
    ],
    voc: [['余裕', 'よゆう', 'marge, temps ou moyens disponibles'], ['裕福', 'ゆうふく', 'aisé, riche'], ['寛容', 'かんよう', 'tolérant, indulgent'], ['純粋', 'じゅんすい', 'pur'], ['淡白', 'たんぱく', 'léger (goût) ; détaché'], ['宿泊', 'しゅくはく', 'hébergement, nuitée'], ['柔軟', 'じゅうなん', 'souple, flexible'], ['例年', 'れいねん', 'les années habituelles']],
    kan: [['裕', 'abondance', 'ユウ', '—', '余裕{よゆう}・裕福{ゆうふく}'], ['寛', 'large, indulgent', 'カン', 'くつろ-ぐ', '寛容{かんよう}・寛大{かんだい}'], ['粋', 'pur ; élégant', 'スイ', 'いき', '純粋{じゅんすい}・粋{いき}'], ['淡', 'pâle, léger', 'タン', 'あわ-い', '淡白{たんぱく}・淡{あわ}い'], ['泊', 'passer la nuit', 'ハク', 'と-まる', '宿泊{しゅくはく}・泊{と}まる'], ['軟', 'mou, souple', 'ナン', 'やわ-らかい', '柔軟{じゅうなん}・軟{やわ}らかい']],
    quiz: [
      ['けがで、走{はし}ること＿＿、歩{ある}くこともできなかった。', ['はおろか', 'もさることながら', 'にもまして', 'をおいて'], 'Cas évident écarté, puis un cas plus élémentaire avec も + négation : はおろか.'],
      ['この旅館{りょかん}は料理{りょうり}＿＿、露天風呂{ろてんぶろ}からの眺{なが}めが素晴{すば}らしい。', ['もさることながら', 'はおろか', 'すら', 'に至{いた}っては'], 'Premier atout reconnu, second mis en avant : もさることながら.'],
      ['今年{ことし}の受験{じゅけん}は去年{きょねん}＿＿厳{きび}しくなりそうだ。', ['にもまして', 'はおろか', 'なくして', 'たりとも'], 'Plus encore que la référence : にもまして.'],
      ['「〜はおろか」の使{つか}い方{かた}が正{ただ}しくないのはどれですか。', ['勉強{べんきょう}はおろか、遊{あそ}びにも行{い}ってください。', '彼{かれ}は海外{かいがい}はおろか、隣{となり}の県{けん}にも行{い}ったことがない。', '日曜日{にちようび}はおろか、平日{へいじつ}も休{やす}めない。', '肉{にく}はおろか、魚{さかな}も食{た}べられない。'], 'はおろか ne s’emploie pas avec un ordre ou une demande.'],
      ['「柔軟」の読{よ}み方{かた}はどれですか。', ['じゅうなん', 'にゅうなん', 'じゅうない', 'やわなん'], '柔 (ジュウ) + 軟 (ナン).'],
    ],
    lect: { title: '観光地{かんこうち}の変化{へんか}', paras: ['ある温泉地{おんせんち}が、ここ数年{すうねん}、例年{れいねん}にもまして多{おお}くの外国人{がいこくじん}観光客{かんこうきゃく}を集{あつ}めている。', '人気{にんき}の理由{りゆう}は、温泉{おんせん}の質{しつ}もさることながら、旅館{りょかん}の柔軟{じゅうなん}な対応{たいおう}にあるという。宗教上{しゅうきょうじょう}の理由{りゆう}で食事{しょくじ}に制限{せいげん}がある客{きゃく}にも、個別{こべつ}の献立{こんだて}を用意{ようい}している。', '一方{いっぽう}で、地元{じもと}には戸惑{とまど}いの声{こえ}もある。十年前{じゅうねんまえ}は外国語{がいこくご}の表示{ひょうじ}はおろか、案内{あんない}の看板{かんばん}さえほとんどなかったからだ。', '観光{かんこう}協会{きょうかい}の担当者{たんとうしゃ}は「宿泊{しゅくはく}客{きゃく}の増加{ぞうか}は町{まち}にとって経済的{けいざいてき}な余裕{よゆう}を生{う}む。違{ちが}う文化{ぶんか}に寛容{かんよう}な町{まち}でありたい」と話{はな}す。'], qs: [
      ['旅館{りょかん}が人気{にんき}を集{あつ}めている一番{いちばん}の理由{りゆう}として、文章{ぶんしょう}が強調{きょうちょう}しているのはどれですか。', ['客{きゃく}に合{あ}わせた柔軟{じゅうなん}な対応{たいおう}', '料金{りょうきん}の安{やす}さ', '駅{えき}からの近{ちか}さ', '部屋{へや}の広{ひろ}さ'], '« 温泉の質もさることながら、旅館の柔軟な対応にある ».'],
      ['十年前{じゅうねんまえ}のこの町{まち}について正{ただ}しいのはどれですか。', ['外国語{がいこくご}の案内{あんない}看板{かんばん}もほとんどなかった', '外国人{がいこくじん}客{きゃく}が今{いま}より多{おお}かった', '外国語{がいこくご}を話{はな}す人{ひと}が多{おお}かった', '看板{かんばん}は多{おお}かったが通訳{つうやく}がいなかった'], '« 外国語の表示はおろか、案内の看板さえほとんどなかった ».'],
      ['担当者{たんとうしゃ}はどんな町{まち}を目指{めざ}していますか。', ['異{こと}なる文化{ぶんか}を受{う}け入{い}れる町{まち}', '外国人{がいこくじん}客{きゃく}を減{へ}らす町{まち}', '伝統{でんとう}だけを守{まも}る町{まち}', '温泉{おんせん}をやめる町{まち}'], '« 違う文化に寛容な町でありたい ».'],
    ] },
    ecoute: { title: '新{あたら}しいスマートフォン', lines: [['F', '新{あたら}しいスマホ、どう？'], ['M', '性能{せいのう}もさることながら、とにかく軽{かる}いのがいいね。前{まえ}の半分{はんぶん}ぐらいだよ。'], ['F', 'いいなあ。私{わたし}は今月{こんげつ}、新{あたら}しい靴{くつ}はおろか、服{ふく}一枚{いちまい}買{か}う余裕{よゆう}もないよ。'], ['M', '引{ひ}っ越{こ}したばかりだもんね。']], qs: [
      ['男{おとこ}の人{ひと}が新{あたら}しいスマホで一番{いちばん}気{き}に入{い}っているのは何{なに}ですか。', ['軽{かる}さ', '性能{せいのう}', '値段{ねだん}', '色{いろ}'], '« 性能もさることながら、とにかく軽いのがいい ».'],
      ['女{おんな}の人{ひと}について正{ただ}しいのはどれですか。', ['今月{こんげつ}は服{ふく}を買{か}う余裕{よゆう}もない', '新{あたら}しい靴{くつ}を買{か}った', '新{あたら}しいスマホを買{か}った', '来月{らいげつ}引{ひ}っ越{こ}す'], '« 新しい靴はおろか、服一枚買う余裕もない ».'],
    ] },
  },
  // ——— 7 ———
  {
    t: 'Sentiments irrépressibles', g: '〜を禁じ得ない · 〜てやまない · 〜ずにはおかない',
    intro: 'Le japonais soutenu dispose de formes figées pour exprimer une émotion qu’on ne peut contenir (を禁じ得ない), un vœu ou un attachement constant (てやまない), ou un effet que quelque chose produit immanquablement (ずにはおかない). On les rencontre dans les discours, les éditoriaux et la critique.',
    gram: [
      ['〜を禁じ得ない', 'N（感情{かんじょう}）＋ を禁{きん}じ得{え}ない', 'ne pouvoir s’empêcher de ressentir', 'Après un nom d’émotion (同情, 怒り, 驚き, 涙) : le locuteur ne peut retenir ce sentiment face à une situation. Registre écrit.', [
        ['被害者{ひがいしゃ}の|話{はなし}を|聞{き}き、|同情{どうじょう}を|禁{きん}じ得{え}なかった。', 'En écoutant le récit des victimes, je n’ai pu retenir ma compassion.'],
        ['突然{とつぜん}の|決定{けってい}には、|驚{おどろ}きを|禁{きん}じ得{え}ない。', 'On ne peut qu’être surpris par une décision aussi soudaine.'],
        ['不正{ふせい}の|実態{じったい}を|知{し}り、|怒{いか}りを|禁{きん}じ得{え}ない。', 'En découvrant l’ampleur des fraudes, je ne peux contenir ma colère.'],
      ]],
      ['〜てやまない', 'V（て形）＋ やまない', 'ne cesser de (souhaiter, aimer…)', 'Avec des verbes de sentiment (願う, 祈る, 愛する, 期待する) : un sentiment profond et durable, celui du locuteur ou d’une personne dont on fait le portrait. Courant dans les vœux formels.', [
        ['皆様{みなさま}の|ご健康{けんこう}と|ご活躍{かつやく}を|願{ねが}って|やみません。', 'Je forme les vœux les plus sincères pour votre santé et votre réussite.'],
        ['彼{かれ}は|生涯{しょうがい}、|故郷{こきょう}を|愛{あい}して|やまなかった。', 'Toute sa vie, il n’a cessé d’aimer son pays natal.'],
        ['子{こ}どもたちの|幸{しあわ}せを|祈{いの}って|やまない。', 'Je ne cesse de prier pour le bonheur des enfants.'],
      ]],
      ['〜ずにはおかない', 'V（ない形の「ない」を除{のぞ}く）＋ ずにはおかない（する→せずにはおかない）', 'ne pas manquer de provoquer', 'Le sujet est une chose (œuvre, événement, discours) qui provoque immanquablement une réaction : 感動させずにはおかない. Peut aussi exprimer une forte détermination : 謝らせずにはおかない.', [
        ['彼{かれ}の|演説{えんぜつ}は|聴衆{ちょうしゅう}を|感動{かんどう}させずには|おかなかった。', 'Son discours ne pouvait manquer d’émouvoir l’auditoire.'],
        ['この|映画{えいが}は|見{み}る|人{ひと}の|心{こころ}を|揺{ゆ}さぶらずには|おかない。', 'Ce film bouleverse immanquablement ceux qui le voient.'],
        ['今回{こんかい}の|不祥事{ふしょうじ}は、|会社{かいしゃ}の|信用{しんよう}に|影響{えいきょう}せずには|おかないだろう。', 'Ce scandale ne manquera pas d’affecter la réputation de l’entreprise.'],
      ]],
    ],
    voc: [['憧れ', 'あこがれ', 'aspiration, admiration'], ['魂', 'たましい', 'âme'], ['畏敬', 'いけい', 'révérence, crainte respectueuse'], ['提唱', 'ていしょう', 'proposition, plaidoyer (pour une idée)'], ['詠む', 'よむ', 'composer (un poème)'], ['楽譜', 'がくふ', 'partition'], ['同情', 'どうじょう', 'compassion'], ['不祥事', 'ふしょうじ', 'scandale']],
    kan: [['憧', 'aspirer à', 'ショウ・ドウ', 'あこが-れる', '憧{あこが}れ・憧憬{しょうけい}'], ['魂', 'âme', 'コン', 'たましい', '魂{たましい}・霊魂{れいこん}'], ['畏', 'crainte respectueuse', 'イ', 'おそ-れる', '畏敬{いけい}・畏{おそ}れ多{おお}い'], ['唱', 'chanter, prôner', 'ショウ', 'とな-える', '提唱{ていしょう}・唱{とな}える'], ['詠', 'composer (un poème)', 'エイ', 'よ-む', '詠嘆{えいたん}・詠{よ}む'], ['譜', 'partition, généalogie', 'フ', '—', '楽譜{がくふ}・系譜{けいふ}']],
    quiz: [
      ['戦争{せんそう}で家族{かぞく}を失{うしな}った人々{ひとびと}の手記{しゅき}を読{よ}み、涙{なみだ}＿＿。', ['を禁{きん}じ得{え}なかった', 'てやまなかった', 'ずにはおかなかった', 'に足{た}りなかった'], 'Émotion impossible à retenir : を禁じ得ない.'],
      ['卒業生{そつぎょうせい}の皆{みな}さんの今後{こんご}のご活躍{かつやく}を期待{きたい}して＿＿。', ['やみません', '禁{きん}じ得{え}ません', 'おきません', 'たまりません'], 'Vœu formel et constant : 〜てやみません.'],
      ['彼{かれ}の新作{しんさく}は、読者{どくしゃ}を夢中{むちゅう}に＿＿だろう。', ['させずにはおかない', 'させるに堪{た}えない', 'するのを禁{きん}じ得{え}ない', 'するに足{た}る'], 'Une œuvre qui provoque immanquablement un effet : 〜ずにはおかない (する → せずに).'],
      ['「する」を「ずにはおかない」の形{かたち}にするとどれですか。', ['せずにはおかない', 'しずにはおかない', 'さずにはおかない', 'すずにはおかない'], 'する → せず.'],
      ['「畏敬」の読{よ}み方{かた}はどれですか。', ['いけい', 'いきょう', 'おそけい', 'いぎょう'], '畏 (イ) + 敬 (ケイ).'],
    ],
    lect: { title: 'ある作曲家{さっきょくか}の手紙{てがみ}', paras: ['昨年{さくねん}、ある作曲家{さっきょくか}の未発表{みはっぴょう}の楽譜{がくふ}と手紙{てがみ}が発見{はっけん}された。', '手紙{てがみ}には、若{わか}いころ憧{あこが}れた師{し}への畏敬{いけい}の念{ねん}と、「音楽{おんがく}は魂{たましい}の言葉{ことば}である」という信念{しんねん}がつづられていた。晩年{ばんねん}の作曲家{さっきょくか}が、平和{へいわ}を願{ねが}ってやまなかったことも読{よ}み取{と}れる。', '戦時中{せんじちゅう}、作品{さくひん}の発表{はっぴょう}を禁{きん}じられた時期{じき}の苦悩{くのう}を記{しる}した部分{ぶぶん}には、研究者{けんきゅうしゃ}も同情{どうじょう}を禁{きん}じ得{え}なかったという。', '来月{らいげつ}、発見{はっけん}された曲{きょく}が初{はじ}めて演奏{えんそう}される。その旋律{せんりつ}は、聴{き}く者{もの}の心{こころ}を揺{ゆ}さぶらずにはおかないだろう。'], qs: [
      ['手紙{てがみ}に書{か}かれていなかったことはどれですか。', ['作曲家{さっきょくか}の家族{かぞく}の住所{じゅうしょ}', '師{し}への深{ふか}い尊敬{そんけい}', '音楽{おんがく}についての信念{しんねん}', '平和{へいわ}への願{ねが}い'], 'Le texte cite le respect du maître, la conviction sur la musique et le vœu de paix.'],
      ['研究者{けんきゅうしゃ}はどの部分{ぶぶん}に同情{どうじょう}しましたか。', ['作品{さくひん}を発表{はっぴょう}できなかった時期{じき}の苦{くる}しみ', '若{わか}いころの恋愛{れんあい}', '晩年{ばんねん}の病気{びょうき}', '師{し}との対立{たいりつ}'], '« 作品の発表を禁じられた時期の苦悩を記した部分 ».'],
      ['最後{さいご}の文{ぶん}の意味{いみ}に最{もっと}も近{ちか}いのはどれですか。', ['曲{きょく}を聴{き}けば、きっと心{こころ}を動{うご}かされる', '曲{きょく}は聴{き}かないほうがいい', '曲{きょく}は理解{りかい}しにくい', '演奏{えんそう}は中止{ちゅうし}になる'], '〜ずにはおかない = provoquera immanquablement.'],
    ] },
    ecoute: { title: '受賞{じゅしょう}スピーチ', lines: [['M', 'このたびは素晴{すば}らしい賞{しょう}をいただき、誠{まこと}にありがとうございます。'], ['M', '支{ささ}えてくれた家族{かぞく}と仲間{なかま}に、感謝{かんしゃ}の気持{きも}ちでいっぱいです。'], ['M', 'この作品{さくひん}が、一人{ひとり}でも多{おお}くの方{かた}の心{こころ}に届{とど}くことを願{ねが}ってやみません。']], qs: [
      ['この人{ひと}は今{いま}、どんな場面{ばめん}で話{はな}していますか。', ['賞{しょう}を受{う}けたときの挨拶{あいさつ}', '新製品{しんせいひん}の発表{はっぴょう}', '結婚式{けっこんしき}のスピーチ', '謝罪{しゃざい}の会見{かいけん}'], '« 素晴らしい賞をいただき… ».'],
      ['この人{ひと}が最後{さいご}に述{の}べた願{ねが}いはどれですか。', ['作品{さくひん}が多{おお}くの人{ひと}の心{こころ}に届{とど}くこと', '次{つぎ}の賞{しょう}を取{と}ること', '家族{かぞく}と旅行{りょこう}すること', '仲間{なかま}と新{あたら}しい作品{さくひん}を作{つく}ること'], '« 一人でも多くの方の心に届くことを願ってやみません ».'],
    ] },
  },
  // ——— 8 ———
  {
    t: 'Digne de, indigne de', g: '〜に足る · 〜に堪えない · 〜に値する',
    intro: 'Trois structures pour évaluer : に足る (suffisant pour, digne de), に堪えない (insupportable à voir ou à entendre ; ou, avec un nom de sentiment, émotion intense) et に値する (qui mérite). Elles servent dans la critique, l’argumentation et les formules de politesse.',
    gram: [
      ['〜に足る', 'V（辞書形）／N ＋ に足{た}る', 'digne de, suffisant pour', 'Évalue si quelque chose atteint le niveau requis : 信頼するに足る人物. La négation figée 取るに足らない veut dire « insignifiant ».', [
        ['彼{かれ}は|信頼{しんらい}するに|足{た}る|人物{じんぶつ}だ。', 'C’est une personne digne de confiance.'],
        ['取{と}るに|足{た}らない|問題{もんだい}で|悩{なや}む|必要{ひつよう}は|ない。', 'Inutile de se tourmenter pour un problème insignifiant.'],
        ['論文{ろんぶん}に|するに|足{た}る|データが|まだ|集{あつ}まっていない。', 'Nous n’avons pas encore assez de données pour en faire un article.'],
      ]],
      ['〜に堪えない', 'V（辞書形）＋ に堪{た}えない ／ N（感謝{かんしゃ}・喜{よろこ}び）＋ に堪えない', 'insupportable à ; (sentiment) au plus haut point', 'Avec 見る, 聞く, 読む : la chose est trop mauvaise ou trop pénible pour être supportée. Avec un nom de sentiment (感謝, 喜び, 遺憾), formule soutenue : « je ne saurais assez … ».', [
        ['最近{さいきん}の|番組{ばんぐみ}は|見{み}るに|堪{た}えない|ものが|多{おお}い。', 'Beaucoup d’émissions récentes sont tout simplement insupportables à regarder.'],
        ['彼{かれ}の|悪口{わるくち}は|聞{き}くに|堪{た}えない。', 'Ses médisances sont insupportables à entendre.'],
        ['皆様{みなさま}の|温{あたた}かい|ご支援{しえん}に、|感謝{かんしゃ}に|堪{た}えません。', 'Je ne saurais assez vous remercier de votre chaleureux soutien.'],
      ]],
      ['〜に値する', 'V（辞書形）／N ＋ に値{あたい}する', 'mériter, valoir la peine de', 'Exprime un jugement de valeur positif : 一読に値する (mérite d’être lu), 称賛に値する. La négation 〜に値しない est fréquente aussi.', [
        ['この|作品{さくひん}は|一読{いちどく}に|値{あたい}する。', 'Cette œuvre mérite d’être lue.'],
        ['彼{かれ}の|勇気{ゆうき}ある|行動{こうどう}は|称賛{しょうさん}に|値{あたい}する。', 'Son geste courageux mérite des éloges.'],
        ['その|提案{ていあん}は|検討{けんとう}するに|値{あたい}する。', 'Cette proposition mérite d’être étudiée.'],
      ]],
    ],
    voc: [['稚拙', 'ちせつ', 'maladroit, puéril (style)'], ['模擬', 'もぎ', 'simulation, blanc (examen)'], ['詐欺', 'さぎ', 'escroquerie'], ['欺く', 'あざむく', 'tromper, duper'], ['犯罪', 'はんざい', 'crime, délit'], ['容赦', 'ようしゃ', 'indulgence, pardon'], ['称賛', 'しょうさん', 'éloge, louange'], ['一読', 'いちどく', 'une lecture']],
    kan: [['拙', 'maladroit', 'セツ', 'つたな-い', '稚拙{ちせつ}・拙{つたな}い'], ['擬', 'imiter', 'ギ', '—', '模擬{もぎ}・擬音{ぎおん}'], ['詐', 'mentir, tromper', 'サ', '—', '詐欺{さぎ}・詐称{さしょう}'], ['欺', 'duper', 'ギ', 'あざむ-く', '詐欺{さぎ}・欺{あざむ}く'], ['罪', 'faute, crime', 'ザイ', 'つみ', '犯罪{はんざい}・罪{つみ}'], ['赦', 'pardonner', 'シャ', '—', '容赦{ようしゃ}・恩赦{おんしゃ}']],
    quiz: [
      ['この報告書{ほうこくしょ}は、信頼{しんらい}する＿＿データに基{もと}づいているので、安心{あんしん}だ。', ['に足{た}る', 'に堪{た}えない', 'を禁{きん}じ得{え}ない', 'てやまない'], 'Suffisant, digne de : に足る.'],
      ['事故{じこ}の映像{えいぞう}はあまりにひどく、見{み}る＿＿ものだった。', ['に堪{た}えない', 'に値{あたい}する', 'に足{た}る', 'ずにはおかない'], 'Trop pénible à regarder : 見るに堪えない.'],
      ['多{おお}くの批評家{ひひょうか}が絶賛{ぜっさん}するこの小説{しょうせつ}は、じっくり読{よ}む＿＿。', ['に値{あたい}する', 'に堪{た}えない', 'を禁{きん}じ得{え}ない', 'たりともない'], 'Mérite d’être lu : に値する.'],
      ['「取{と}るに足{た}らない」の意味{いみ}はどれですか。', ['重要{じゅうよう}ではない、ささいな', '手{て}に入{い}れにくい', '時間{じかん}が足{た}りない', '十分{じゅうぶん}に価値{かち}がある'], '取るに足らない = insignifiant.'],
      ['「詐欺」の読{よ}み方{かた}はどれですか。', ['さぎ', 'さき', 'さくぎ', 'ざぎ'], '詐 (サ) + 欺 (ギ).'],
    ],
    lect: { title: '特殊{とくしゅ}詐欺{さぎ}への注意{ちゅうい}', paras: ['高齢者{こうれいしゃ}を狙{ねら}った詐欺{さぎ}の被害{ひがい}が、依然{いぜん}として後{あと}を絶{た}たない。家族{かぞく}や警察官{けいさつかん}を装{よそお}い、電話{でんわ}で現金{げんきん}をだまし取{と}る手口{てぐち}が多{おお}い。', '犯人{はんにん}の話{はなし}は一見{いっけん}すると稚拙{ちせつ}だが、相手{あいて}の不安{ふあん}を巧{たく}みにあおり、判断力{はんだんりょく}を奪{うば}う。人{ひと}の善意{ぜんい}を欺{あざむ}く卑劣{ひれつ}な犯罪{はんざい}であり、被害者{ひがいしゃ}の話{はなし}は聞{き}くに堪{た}えない。', '警察{けいさつ}は、犯人{はんにん}には容赦{ようしゃ}しない姿勢{しせい}を示{しめ}す一方{いっぽう}、地域{ちいき}での模擬{もぎ}訓練{くんれん}を進{すす}めている。', 'ある銀行員{ぎんこういん}は、多額{たがく}の現金{げんきん}を引{ひ}き出{だ}そうとした客{きゃく}に声{こえ}をかけ、被害{ひがい}を防{ふせ}いだ。その冷静{れいせい}な対応{たいおう}は称賛{しょうさん}に値{あたい}する。'], qs: [
      ['犯人{はんにん}はどのようにして判断力{はんだんりょく}を奪{うば}いますか。', ['相手{あいて}の不安{ふあん}をあおって', '難{むずか}しい言葉{ことば}を使{つか}って', 'お金{かね}を先{さき}に渡{わた}して', '長{なが}い時間{じかん}話{はな}して'], '« 相手の不安を巧みにあおり、判断力を奪う ».'],
      ['警察{けいさつ}が行{おこな}っていることはどれですか。', ['地域{ちいき}で模擬{もぎ}訓練{くんれん}を行{おこな}う', '高齢者{こうれいしゃ}に電話{でんわ}を禁止{きんし}する', '銀行{ぎんこう}を閉{し}める', '犯人{はんにん}を許{ゆる}す'], '« 地域での模擬訓練を進めている ».'],
      ['筆者{ひっしゃ}は銀行員{ぎんこういん}の行動{こうどう}をどう評価{ひょうか}していますか。', ['ほめられるべきものだ', '余計{よけい}なことだった', '規則{きそく}に反{はん}していた', '効果{こうか}がなかった'], '« その冷静な対応は称賛に値する ».'],
    ] },
    ecoute: { title: '映画{えいが}の感想{かんそう}', lines: [['F', '話題{わだい}の映画{えいが}、昨日{きのう}見{み}てきたんでしょう？どうだった？'], ['M', '期待{きたい}してたんだけどね。脚本{きゃくほん}が稚拙{ちせつ}で、正直{しょうじき}、最後{さいご}のほうは見{み}るに堪{た}えなかったよ。'], ['F', 'そうなんだ。原作{げんさく}の小説{しょうせつ}は？'], ['M', 'あっちは一読{いちどく}に値{あたい}するよ。映画{えいが}より小説{しょうせつ}をおすすめする。']], qs: [
      ['男{おとこ}の人{ひと}は映画{えいが}をどう思{おも}いましたか。', ['脚本{きゃくほん}がひどくて最後{さいご}は見{み}ていられなかった', 'とても感動{かんどう}した', '小説{しょうせつ}よりよかった', 'まだ見{み}ていない'], '« 脚本が稚拙で…見るに堪えなかった ».'],
      ['男{おとこ}の人{ひと}が勧{すす}めているのは何{なに}ですか。', ['原作{げんさく}の小説{しょうせつ}', '同{おな}じ監督{かんとく}の別{べつ}の映画{えいが}', '映画{えいが}をもう一度{いちど}見{み}ること', '映画{えいが}の音楽{おんがく}'], '« 映画より小説をおすすめする ».'],
    ] },
  },
  // ——— 9 ———
  {
    t: 'Dans une telle situation', g: '〜にあって · 〜ともなると · 〜とあって',
    intro: 'Trois façons de poser un contexte particulier. にあって situe dans une situation ou un statut (registre écrit) ; ともなると souligne ce qu’implique un niveau élevé ; とあって explique un phénomène par une circonstance exceptionnelle.',
    gram: [
      ['〜にあって', 'N ＋ にあって（は／も）', 'dans (une situation, un statut)', 'Équivalent soutenu de 〜で / 〜において, qui insiste sur le caractère particulier de la situation. 〜にあっても = même dans.', [
        ['厳{きび}しい|経済{けいざい}状況{じょうきょう}に|あって、|売{う}り上{あ}げを|伸{の}ばしている|企業{きぎょう}も|ある。', 'Même dans une conjoncture difficile, certaines entreprises augmentent leur chiffre d’affaires.'],
        ['彼{かれ}は|異国{いこく}の|地{ち}に|あって、|常{つね}に|家族{かぞく}の|ことを|思{おも}っていた。', 'Loin de chez lui, en terre étrangère, il pensait sans cesse à sa famille.'],
        ['非常時{ひじょうじ}に|あっては、|冷静{れいせい}な|判断{はんだん}が|求{もと}められる。', 'En situation d’urgence, on attend un jugement serein.'],
      ]],
      ['〜ともなると／〜ともなれば', 'N／V（辞書形）＋ ともなると', 'quand on en arrive à (un certain niveau)', 'Arrivé à un stade, un rang ou un moment particulier, on constate ou attend quelque chose de différent de l’ordinaire.', [
        ['大学生{だいがくせい}とも|なると、|自分{じぶん}の|ことは|自分{じぶん}で|決{き}めなければならない。', 'Une fois étudiant, on doit décider par soi-même.'],
        ['年末{ねんまつ}とも|なると、|どの|店{みせ}も|混雑{こんざつ}する。', 'À l’approche de la fin d’année, tous les magasins sont bondés.'],
        ['社長{しゃちょう}とも|なれば、|責任{せきにん}の|重{おも}さも|違{ちが}う。', 'Quand on est président, le poids des responsabilités n’est plus le même.'],
      ]],
      ['〜とあって', 'N／普通形 ＋ とあって', 'étant donné que (circonstance spéciale)', 'Une circonstance particulière explique un phénomène observé (affluence, enthousiasme, tension). La suite décrit un fait, pas une intention du locuteur.', [
        ['連休{れんきゅう}とあって、|観光地{かんこうち}は|どこも|人{ひと}で|あふれていた。', 'Comme c’étaient des jours fériés, tous les sites touristiques étaient noirs de monde.'],
        ['人気{にんき}歌手{かしゅ}が|来{く}るとあって、|会場{かいじょう}には|朝{あさ}から|長{なが}い|列{れつ}が|できた。', 'Comme un chanteur populaire était annoncé, une longue file s’est formée dès le matin.'],
        ['初{はじ}めての|海外{かいがい}旅行{りょこう}とあって、|彼女{かのじょ}は|とても|緊張{きんちょう}していた。', 'Comme c’était son premier voyage à l’étranger, elle était très tendue.'],
      ]],
    ],
    voc: [['秩序', 'ちつじょ', 'ordre (public)'], ['弊害', 'へいがい', 'effet néfaste'], ['措置', 'そち', 'mesure, disposition'], ['提携', 'ていけい', 'partenariat'], ['赴任', 'ふにん', 'prise de poste (mutation)'], ['奨学金', 'しょうがくきん', 'bourse d’études'], ['異国', 'いこく', 'pays étranger'], ['混雑', 'こんざつ', 'cohue, affluence']],
    kan: [['秩', 'ordre, rang', 'チツ', '—', '秩序{ちつじょ}'], ['弊', 'mal, abus ; (humble) notre', 'ヘイ', '—', '弊害{へいがい}・弊社{へいしゃ}'], ['措', 'disposer, mettre en place', 'ソ', '—', '措置{そち}'], ['携', 'porter ; coopérer', 'ケイ', 'たずさ-わる', '提携{ていけい}・携{たずさ}わる'], ['赴', 'se rendre à', 'フ', 'おもむ-く', '赴任{ふにん}・赴{おもむ}く'], ['奨', 'encourager', 'ショウ', '—', '奨学金{しょうがくきん}・推奨{すいしょう}']],
    quiz: [
      ['物価{ぶっか}が上{あ}がり続{つづ}ける状況{じょうきょう}＿＿、節約{せつやく}を心{こころ}がける家庭{かてい}が増{ふ}えている。', ['にあって', 'ともなると', 'とあって', 'をおいて'], 'Situation particulière, registre écrit : にあって.'],
      ['プロの選手{せんしゅ}＿＿、毎日{まいにち}の練習量{れんしゅうりょう}も桁違{けたちが}いだ。', ['ともなると', 'たりとも', 'にあって', 'をものともせず'], 'Arrivé à un certain niveau, on attend autre chose : ともなると.'],
      ['入場{にゅうじょう}無料{むりょう}＿＿、博物館{はくぶつかん}は家族{かぞく}連{づ}れでにぎわった。', ['とあって', 'ともなると', 'にあって', 'なくして'], 'Circonstance spéciale qui explique l’affluence : とあって.'],
      ['「〜とあって」の後{あと}に来{く}るのにふさわしくないのはどれですか。', ['私{わたし}は早{はや}く行{い}くつもりだ', '店{みせ}は大変{たいへん}混雑{こんざつ}した', '多{おお}くの人{ひと}が集{あつ}まった', '会場{かいじょう}は熱気{ねっき}に包{つつ}まれた'], 'とあって est suivi d’un fait observé, pas d’une intention du locuteur.'],
      ['「赴任」の読{よ}み方{かた}はどれですか。', ['ふにん', 'ぶにん', 'おもにん', 'ふじん'], '赴 (フ) + 任 (ニン).'],
    ],
    lect: { title: '単身{たんしん}赴任{ふにん}', paras: ['海外{かいがい}企業{きぎょう}との提携{ていけい}が決{き}まり、中村{なかむら}さんは三年間{さんねんかん}、シンガポールに赴任{ふにん}することになった。家族{かぞく}は子{こ}どもの学校{がっこう}の都合{つごう}で日本{にほん}に残{のこ}る。', '異国{いこく}の地{ち}にあって、中村{なかむら}さんを支{ささ}えたのは毎晩{まいばん}のビデオ通話{つうわ}だった。現地{げんち}の部下{ぶか}を率{ひき}いる立場{たちば}ともなると、弱音{よわね}を吐{は}ける相手{あいて}は家族{かぞく}しかいなかったのだ。', '会社{かいしゃ}は単身{たんしん}赴任{ふにん}の弊害{へいがい}を減{へ}らすため、年{ねん}二回{にかい}の帰国{きこく}費用{ひよう}を負担{ふたん}する措置{そち}をとっている。', '先月{せんげつ}、三年間{さんねんかん}の任期{にんき}を終{お}えての帰国{きこく}とあって、空港{くうこう}には家族{かぞく}全員{ぜんいん}が迎{むか}えに来{き}ていた。'], qs: [
      ['家族{かぞく}が日本{にほん}に残{のこ}ったのはなぜですか。', ['子{こ}どもの学校{がっこう}の事情{じじょう}で', '仕事{しごと}が忙{いそが}しいから', 'シンガポールが遠{とお}いから', '会社{かいしゃ}が許{ゆる}さなかったから'], '« 子どもの学校の都合で日本に残る ».'],
      ['中村{なかむら}さんが家族{かぞく}にしか弱音{よわね}を言{い}えなかったのはなぜですか。', ['部下{ぶか}を率{ひき}いる立場{たちば}だったから', '現地{げんち}の言葉{ことば}が話{はな}せなかったから', '友人{ゆうじん}がいなかったから', 'ビデオ通話{つうわ}が好{す}きだったから'], '« 部下を率いる立場ともなると…家族しかいなかった ».'],
      ['会社{かいしゃ}がとっている措置{そち}はどれですか。', ['年{ねん}二回{にかい}の帰国{きこく}費用{ひよう}を出{だ}す', '家族{かぞく}の引{ひ}っ越{こ}し費用{ひよう}を出{だ}す', '赴任{ふにん}期間{きかん}を短{みじか}くする', '毎晩{まいばん}の通話{つうわ}料{りょう}を払{はら}う'], '« 年二回の帰国費用を負担する措置 ».'],
    ] },
    ecoute: { title: '年末{ねんまつ}の駅{えき}', lines: [['F', 'すごい人{ひと}だね。'], ['M', '帰省{きせい}ラッシュの初日{しょにち}とあって、新幹線{しんかんせん}はどれも満席{まんせき}らしいよ。'], ['F', '年末{ねんまつ}ともなると、毎年{まいとし}こうだよね。'], ['M', 'うん。来年{らいねん}は一日{いちにち}ずらして帰{かえ}ろうか。']], qs: [
      ['駅{えき}が混{こ}んでいるのはなぜですか。', ['帰省{きせい}ラッシュの初日{しょにち}だから', '事故{じこ}があったから', '新幹線{しんかんせん}が止{と}まったから', 'お祭{まつ}りがあるから'], '« 帰省ラッシュの初日とあって ».'],
      ['男{おとこ}の人{ひと}は来年{らいねん}どうしようと言{い}っていますか。', ['一日{いちにち}ずらして帰{かえ}る', '飛行機{ひこうき}で帰{かえ}る', '帰省{きせい}しない', '車{くるま}で帰{かえ}る'], '« 来年は一日ずらして帰ろうか ».'],
    ] },
  },
  // ——— 10 ———
  {
    t: 'Cause et justification', g: '〜ばこそ · 〜ゆえ（に） · 〜手前',
    intro: 'Trois façons d’exprimer une raison : ばこそ insiste sur la vraie raison, souvent bienveillante ; ゆえ(に) est la cause dans la langue écrite et formelle ; 手前 explique qu’on agit pour ne pas perdre la face devant quelqu’un.',
    gram: [
      ['〜ばこそ', '仮定形{かていけい} ＋ ばこそ（〜のだ）', 'c’est justement parce que', 'Met en relief la vraie raison, souvent positive, d’une action qui pourrait sembler négative. La phrase se termine souvent par 〜のだ / 〜のです.', [
        ['君{きみ}の|ことを|思{おも}えばこそ、|厳{きび}しい|ことを|言{い}うのだ。', 'C’est justement parce que je pense à toi que je suis sévère.'],
        ['健康{けんこう}で|あればこそ、|好{す}きな|仕事{しごと}も|続{つづ}けられる。', 'C’est parce qu’on est en bonne santé qu’on peut continuer le travail qu’on aime.'],
        ['信頼{しんらい}していれば|こそ、|大切{たいせつ}な|仕事{しごと}を|任{まか}せたのだ。', 'C’est justement parce que j’avais confiance en toi que je t’ai confié ce travail important.'],
      ]],
      ['〜ゆえ（に）', 'N（の）／普通形 ＋ ゆえ（に）／がゆえに／ゆえの N', 'en raison de, à cause de (écrit)', 'Cause dans un registre écrit, littéraire ou juridique. Après un nom, avec ou sans の : 若さゆえ. Devant un nom : ゆえの + N.', [
        ['若{わか}さ|ゆえの|過{あやま}ちは、|誰{だれ}にでも|ある。', 'Tout le monde commet des erreurs de jeunesse.'],
        ['情報{じょうほう}が|不足{ふそく}していた|がゆえに、|判断{はんだん}を|誤{あやま}った。', 'C’est faute d’informations suffisantes que nous nous sommes trompés.'],
        ['貧{まず}しさ|ゆえに、|学校{がっこう}に|通{かよ}えない|子{こ}どもたちが|いる。', 'À cause de la pauvreté, certains enfants ne peuvent pas aller à l’école.'],
      ]],
      ['〜手前', 'V（普通形）／N の ＋ 手前{てまえ}', 'vis-à-vis de, pour garder la face', 'Parce qu’on a dit ou fait quelque chose, ou parce que quelqu’un nous regarde, on ne peut pas agir autrement sans perdre la face. La suite est souvent 〜わけにはいかない, 〜ないといけない.', [
        ['「必{かなら}ず|行{い}く」と|言{い}った|手前{てまえ}、|今{いま}さら|断{ことわ}れない。', 'Comme j’ai dit que je viendrais sans faute, je ne peux plus refuser maintenant.'],
        ['子{こ}どもの|手前{てまえ}、|親{おや}が|約束{やくそく}を|破{やぶ}るわけには|いかない。', 'Devant les enfants, les parents ne peuvent pas manquer à leur parole.'],
        ['自分{じぶん}から|言{い}い出{だ}した|手前{てまえ}、|途中{とちゅう}で|やめることは|できない。', 'Comme c’est moi qui l’ai proposé, je ne peux pas abandonner en cours de route.'],
      ]],
    ],
    voc: [['曖昧', 'あいまい', 'vague, ambigu'], ['矛盾', 'むじゅん', 'contradiction'], ['甚大', 'じんだい', 'considérable (dégâts)'], ['漠然', 'ばくぜん', 'vague, flou'], ['砂漠', 'さばく', 'désert'], ['過ち', 'あやまち', 'faute, erreur'], ['任せる', 'まかせる', 'confier'], ['今さら', 'いまさら', 'maintenant (trop tard)']],
    kan: [['曖', 'obscur', 'アイ', '—', '曖昧{あいまい}'], ['昧', 'obscur, ignorant', 'マイ', '—', '曖昧{あいまい}・三昧{ざんまい}'], ['矛', 'hallebarde', 'ム', 'ほこ', '矛盾{むじゅん}・矛{ほこ}'], ['盾', 'bouclier', 'ジュン', 'たて', '矛盾{むじゅん}・盾{たて}'], ['甚', 'extrême', 'ジン', 'はなは-だ', '甚大{じんだい}・甚{はなは}だしい'], ['漠', 'vaste, flou', 'バク', '—', '漠然{ばくぜん}・砂漠{さばく}']],
    quiz: [
      ['親{おや}は子{こ}どもを愛{あい}していれ＿＿、時{とき}には厳{きび}しく叱{しか}るのだ。', ['ばこそ', 'ゆえに', '手前{てまえ}', 'とあって'], 'Vraie raison, bienveillante : 〜ばこそ.'],
      ['この地域{ちいき}は交通{こうつう}が不便{ふべん}である＿＿、若者{わかもの}の流出{りゅうしゅつ}が続{つづ}いている。', ['がゆえに', 'ばこそ', '手前{てまえ}', 'にあって'], 'Cause au registre écrit : 〜がゆえに.'],
      ['みんなの前{まえ}で「絶対{ぜったい}に合格{ごうかく}する」と宣言{せんげん}した＿＿、勉強{べんきょう}をさぼるわけにはいかない。', ['手前{てまえ}', 'ばこそ', 'ゆえ', 'ともなると'], 'Pour ne pas perdre la face : 手前.'],
      ['「矛盾{むじゅん}」の意味{いみ}はどれですか。', ['話{はなし}のつじつまが合{あ}わないこと', 'はっきりしないこと', '非常{ひじょう}に大{おお}きいこと', '強{つよ}く守{まも}ること'], '矛盾 = contradiction (la lance et le bouclier).'],
      ['「曖昧」の読{よ}み方{かた}はどれですか。', ['あいまい', 'あいみ', 'えいまい', 'あいばい'], '曖 (アイ) + 昧 (マイ).'],
    ],
    lect: { title: '記者{きしゃ}会見{かいけん}', paras: ['台風{たいふう}による被害{ひがい}が甚大{じんだい}だった地域{ちいき}で、避難{ひなん}指示{しじ}の遅{おく}れが問題{もんだい}になっている。', '昨日{きのう}の記者{きしゃ}会見{かいけん}で、市長{しちょう}の説明{せつめい}は曖昧{あいまい}で、前日{ぜんじつ}の発言{はつげん}と矛盾{むじゅん}する点{てん}もあった。情報{じょうほう}が不足{ふそく}していたがゆえに判断{はんだん}が遅{おく}れた、というのが市{し}の主張{しゅちょう}だ。', '一方{いっぽう}、ある市{し}議会{ぎかい}議員{ぎいん}は「市民{しみん}の命{いのち}を守{まも}る立場{たちば}であればこそ、早{はや}めの判断{はんだん}が必要{ひつよう}だった」と批判{ひはん}した。', '会見{かいけん}の最後{さいご}に、市長{しちょう}は「検証{けんしょう}すると約束{やくそく}した手前{てまえ}、第三者{だいさんしゃ}委員会{いいんかい}を必{かなら}ず設置{せっち}する」と述{の}べた。'], qs: [
      ['市長{しちょう}の説明{せつめい}について正{ただ}しいのはどれですか。', ['はっきりせず、以前{いぜん}の発言{はつげん}と合{あ}わない点{てん}があった', '分{わ}かりやすく、評判{ひょうばん}がよかった', '議員{ぎいん}と同{おな}じ意見{いけん}だった', '会見{かいけん}は行{おこな}われなかった'], '« 説明は曖昧で、前日の発言と矛盾する点もあった ».'],
      ['市{し}は判断{はんだん}が遅{おく}れた理由{りゆう}を何{なん}だと言{い}っていますか。', ['情報{じょうほう}が足{た}りなかったこと', '職員{しょくいん}が少{すく}なかったこと', '台風{たいふう}が予想{よそう}より早{はや}かったこと', '市民{しみん}が反対{はんたい}したこと'], '« 情報が不足していたがゆえに判断が遅れた ».'],
      ['市長{しちょう}が第三者{だいさんしゃ}委員会{いいんかい}を設置{せっち}するのはなぜですか。', ['検証{けんしょう}すると約束{やくそく}したから', '議員{ぎいん}に命令{めいれい}されたから', '法律{ほうりつ}で決{き}まっているから', '被害{ひがい}が小{ちい}さかったから'], '« 検証すると約束した手前、第三者委員会を必ず設置する ».'],
    ] },
    ecoute: { title: '後輩{こうはい}への助言{じょげん}', lines: [['M', '先輩{せんぱい}、私{わたし}の企画書{きかくしょ}、厳{きび}しいコメントばかりでしたね…。'], ['F', 'いい企画{きかく}だと思{おも}えばこそ、細{こま}かく指摘{してき}したのよ。'], ['M', 'そうだったんですか。'], ['F', '目的{もくてき}が少{すこ}し漠然{ばくぜん}としているから、そこを直{なお}せばきっと通{とお}るわ。']], qs: [
      ['女{おんな}の人{ひと}が厳{きび}しいコメントをしたのはなぜですか。', ['企画{きかく}がいいと思{おも}ったから', '企画{きかく}が気{き}に入{い}らなかったから', '時間{じかん}がなかったから', '部長{ぶちょう}に頼{たの}まれたから'], '« いい企画だと思えばこそ、細かく指摘した ».'],
      ['企画書{きかくしょ}のどこを直{なお}せばいいですか。', ['はっきりしない目的{もくてき}', '予算{よさん}', '題名{だいめい}', 'グラフ'], '« 目的が少し漠然としているから ».'],
    ] },
  },
  // ——— 11 ———
  {
    t: 'Comme si, comme pour dire', g: '〜めく · 〜んばかり · 〜とばかりに',
    intro: 'Pour décrire une apparence ou une attitude : めく (prendre un air de), んばかり (comme sur le point de), とばかりに (comme pour dire). Ces formes donnent de la vivacité aux récits et aux descriptions.',
    gram: [
      ['〜めく', 'N ＋ めく／めいた N', 'prendre un air de, ressembler à', 'Avec un nombre limité de noms : 春めく (le printemps s’annonce), 皮肉めいた (ironique), 冗談めいた, 謎めいた. Se conjugue comme un verbe du groupe 1.', [
        ['三月{さんがつ}に|入{はい}り、|日差{ひざ}しが|春{はる}めいてきた。', 'Avec le mois de mars, le soleil prend des airs de printemps.'],
        ['彼{かれ}は|皮肉{ひにく}めいた|笑{わら}いを|浮{う}かべた。', 'Il eut un sourire ironique.'],
        ['冗談{じょうだん}めいた|口調{くちょう}だったが、|目{め}は|真剣{しんけん}だった。', 'Il parlait sur le ton de la plaisanterie, mais son regard était sérieux.'],
      ]],
      ['〜んばかり（に／の）', 'V（ない形の「ない」を除{のぞ}く）＋ んばかり（泣{な}き出{だ}さない→泣{な}き出{だ}さん、する→せん）', 'comme sur le point de', 'Décrit un état extrême, au bord de se produire : 泣き出さんばかり, 割れんばかりの拍手. 言わんばかり = comme pour dire.', [
        ['彼女{かのじょ}は|今{いま}にも|泣{な}き出{だ}さんばかりの|顔{かお}を|していた。', 'Elle avait l’air sur le point d’éclater en sanglots.'],
        ['優勝{ゆうしょう}が|決{き}まると、|観客{かんきゃく}は|割{わ}れんばかりの|拍手{はくしゅ}を|送{おく}った。', 'Quand la victoire fut acquise, le public applaudit à tout rompre.'],
        ['店員{てんいん}は|「早{はや}く|帰{かえ}れ」と|言{い}わんばかりに|片付{かたづ}けを|始{はじ}めた。', 'Le serveur commença à ranger, comme pour nous dire de partir.'],
      ]],
      ['〜とばかり（に）', '引用{いんよう}（文{ぶん}）＋ とばかりに', 'comme pour dire, en se disant que', 'L’attitude de quelqu’un exprime clairement une pensée, sans qu’il la dise. Formules fréquentes : 待ってましたとばかりに, ここぞとばかりに.', [
        ['待{ま}っていましたとばかりに、|彼{かれ}は|意見{いけん}を|述{の}べ始{はじ}めた。', 'Comme s’il n’attendait que cela, il se mit à donner son avis.'],
        ['犬{いぬ}は|「散歩{さんぽ}に|行{い}こう」とばかりに|玄関{げんかん}で|ほえた。', 'Le chien aboyait dans l’entrée comme pour dire « allons nous promener ».'],
        ['相手{あいて}の|ミスを|見{み}て、|ここぞとばかりに|攻撃{こうげき}した。', 'Voyant l’erreur de l’adversaire, il saisit l’occasion pour attaquer.'],
      ]],
    ],
    voc: [['抑揚', 'よくよう', 'intonation'], ['凝視', 'ぎょうし', 'regard fixe'], ['縮小', 'しゅくしょう', 'réduction'], ['旋律', 'せんりつ', 'mélodie'], ['扇子', 'せんす', 'éventail pliant'], ['癒やす', 'いやす', 'guérir, apaiser'], ['皮肉', 'ひにく', 'ironie, sarcasme'], ['拍手', 'はくしゅ', 'applaudissements']],
    kan: [['揚', 'élever, frire', 'ヨウ', 'あ-げる', '抑揚{よくよう}・揚{あ}げる'], ['凝', 'se figer, s’absorber', 'ギョウ', 'こ-る', '凝視{ぎょうし}・凝{こ}る'], ['縮', 'rétrécir', 'シュク', 'ちぢ-む', '縮小{しゅくしょう}・縮{ちぢ}む'], ['旋', 'tourner', 'セン', '—', '旋律{せんりつ}・旋回{せんかい}'], ['扇', 'éventail', 'セン', 'おうぎ', '扇子{せんす}・扇{おうぎ}'], ['癒', 'guérir', 'ユ', 'い-やす', '癒{い}やす・治癒{ちゆ}']],
    quiz: [
      ['木々{きぎ}の葉{は}が色{いろ}づき、すっかり秋{あき}＿＿きた。', ['めいて', 'ばかりに', 'んばかりに', 'ゆえに'], 'Prendre un air de saison : 秋めいてきた.'],
      ['子{こ}どもは今{いま}にも泣{な}き出{だ}さ＿＿顔{かお}で母親{ははおや}を見{み}た。', ['んばかりの', 'めいた', 'とばかりの', 'ゆえの'], 'Sur le point de : 泣き出さんばかりの.'],
      ['ライバルの失敗{しっぱい}に、彼{かれ}はここぞ＿＿新{あたら}しい提案{ていあん}を出{だ}した。', ['とばかりに', 'んばかりに', 'めいて', 'をおいて'], 'Formule figée : ここぞとばかりに.'],
      ['「する」を「んばかり」の形{かたち}にするとどれですか。', ['せんばかり', 'しんばかり', 'さんばかり', 'すんばかり'], 'する → せん.'],
      ['「旋律」の読{よ}み方{かた}はどれですか。', ['せんりつ', 'せんりち', 'ぜんりつ', 'せんれつ'], '旋 (セン) + 律 (リツ).'],
    ],
    lect: { title: '春{はる}の演奏会{えんそうかい}', paras: ['三月{さんがつ}の終{お}わり、ようやく春{はる}めいてきた日曜日{にちようび}の午後{ごご}、市民{しみん}ホールで小{ちい}さな演奏会{えんそうかい}が開{ひら}かれた。', '演奏者{えんそうしゃ}は、病気{びょうき}から復帰{ふっき}したばかりのピアニストだった。最初{さいしょ}の旋律{せんりつ}が流{なが}れると、観客{かんきゃく}は息{いき}をのんで舞台{ぶたい}を凝視{ぎょうし}した。', '演奏{えんそう}が終{お}わると、会場{かいじょう}は割{わ}れんばかりの拍手{はくしゅ}に包{つつ}まれた。最前列{さいぜんれつ}の老婦人{ろうふじん}は、待{ま}っていましたとばかりに立{た}ち上{あ}がり、花束{はなたば}を差{さ}し出{だ}した。', 'ピアニストは「音楽{おんがく}に心{こころ}を癒{い}やされたのは、私{わたし}のほうです」と、少{すこ}し照{て}れたように語{かた}った。'], qs: [
      ['演奏会{えんそうかい}が開{ひら}かれたのはどんな日{ひ}でしたか。', ['春{はる}らしくなってきた日曜日{にちようび}', '雪{ゆき}の降{ふ}る日曜日{にちようび}', '真夏{まなつ}の土曜日{どようび}', '秋{あき}の平日{へいじつ}'], '« ようやく春めいてきた日曜日 ».'],
      ['演奏{えんそう}の後{あと}の会場{かいじょう}の様子{ようす}はどれですか。', ['非常{ひじょう}に大{おお}きな拍手{はくしゅ}が起{お}こった', '観客{かんきゃく}はすぐに帰{かえ}った', '静{しず}まり返{かえ}っていた', '演奏者{えんそうしゃ}が謝{あやま}った'], '« 割れんばかりの拍手に包まれた ».'],
      ['ピアニストの最後{さいご}の言葉{ことば}の意味{いみ}はどれですか。', ['音楽{おんがく}によって自分{じぶん}自身{じしん}が癒{い}やされた', '観客{かんきゃく}を癒{い}やすことができなかった', 'もう演奏{えんそう}はしない', '病気{びょうき}がまだ治{なお}っていない'], '« 音楽に心を癒やされたのは、私のほうです ».'],
    ] },
    ecoute: { title: '会議{かいぎ}のあとで', lines: [['F', '今日{きょう}の会議{かいぎ}、部長{ぶちょう}の顔{かお}、見{み}た？'], ['M', '見{み}たよ。「もう聞{き}きたくない」と言{い}わんばかりの顔{かお}だったね。'], ['F', '予算{よさん}の縮小{しゅくしょう}の話{はなし}になったら、急{きゅう}に黙{だま}っちゃって。'], ['M', '来週{らいしゅう}、もう一度{いちど}資料{しりょう}を整理{せいり}して説明{せつめい}しよう。']], qs: [
      ['部長{ぶちょう}はどんな様子{ようす}でしたか。', ['もう聞{き}きたくないという顔{かお}をしていた', 'とても喜{よろこ}んでいた', '大声{おおごえ}で怒{おこ}った', '居眠{いねむ}りをしていた'], '« 「もう聞きたくない」と言わんばかりの顔 ».'],
      ['部長{ぶちょう}が黙{だま}ったのは何{なん}の話{はなし}のときですか。', ['予算{よさん}の縮小{しゅくしょう}', '新{あたら}しい社員{しゃいん}', '来週{らいしゅう}の出張{しゅっちょう}', '会議{かいぎ}の時間{じかん}'], '« 予算の縮小の話になったら、急に黙っちゃって ».'],
    ] },
  },
  // ——— 12 ———
  {
    t: 'But, évidence et dépendance', g: '〜んがため · 〜までもない · 〜いかん',
    intro: 'Pour finir : んがため exprime un but poursuivi avec détermination (écrit), までもない qu’une action est superflue tant la chose est évidente, いかん que tout dépend d’un facteur (いかんで, いかんによっては) ou au contraire n’en dépend pas (いかんによらず, いかんを問わず).',
    gram: [
      ['〜んがため（に）', 'V（ない形の「ない」を除{のぞ}く）＋ んがため（に）（生{い}きない→生{い}きん、する→せん）', 'dans le but de, afin de (résolu)', 'But affirmé avec force, registre écrit ou solennel. La suite décrit l’effort accompli. On ne l’emploie pas pour un but banal du quotidien.', [
        ['夢{ゆめ}を|実現{じつげん}せんがため、|彼{かれ}は|日夜{にちや}|努力{どりょく}を|続{つづ}けた。', 'Pour réaliser son rêve, il ne cessa de travailler jour et nuit.'],
        ['生{い}きんがために、|必死{ひっし}で|働{はたら}いた。', 'Il travailla d’arrache-pied pour survivre.'],
        ['真実{しんじつ}を|明{あき}らかに|せんがため、|記者{きしゃ}は|取材{しゅざい}を|重{かさ}ねた。', 'Pour faire éclater la vérité, le journaliste multiplia les enquêtes.'],
      ]],
      ['〜までもない', 'V（辞書形）＋ までもない ／ 言{い}うまでもなく', 'il n’est pas nécessaire de', 'La chose est si évidente ou si simple qu’une action est superflue. 言うまでもない = cela va sans dire ; 言うまでもなく s’emploie en tête de phrase.', [
        ['そんな|簡単{かんたん}な|ことは、|説明{せつめい}する|までもない。', 'Une chose aussi simple n’a pas besoin d’être expliquée.'],
        ['言{い}うまでも|なく、|健康{けんこう}は|何{なに}より|大切{たいせつ}だ。', 'Il va sans dire que la santé est ce qui compte le plus.'],
        ['わざわざ|行{い}く|までもない。|電話{でんわ}で|十分{じゅうぶん}だ。', 'Inutile de se déplacer : un coup de téléphone suffit.'],
      ]],
      ['〜いかん', 'N（の）＋ いかんで／いかんによっては／いかんによらず／いかんを問{と}わず', 'selon ; quel que soit', 'いかん (« la façon dont, l’état de ») : 〜いかんで / いかんによっては = selon, tout dépend de ; 〜いかんによらず / いかんを問わず = quel que soit, indépendamment de. Registre écrit et administratif.', [
        ['結果{けっか}の|いかんに|よらず、|全力{ぜんりょく}を|尽{つ}くしたことに|意味{いみ}が|ある。', 'Quel que soit le résultat, avoir tout donné a un sens.'],
        ['今後{こんご}の|交渉{こうしょう}|いかんで、|計画{けいかく}は|中止{ちゅうし}になるかもしれない。', 'Selon l’issue des négociations, le projet pourrait être annulé.'],
        ['理由{りゆう}の|いかんを|問{と}わず、|遅刻{ちこく}は|認{みと}めない。', 'Quelle qu’en soit la raison, aucun retard ne sera accepté.'],
      ]],
    ],
    voc: [['阻止', 'そし', 'empêcher, faire obstacle'], ['濫用', 'らんよう', 'abus, usage abusif'], ['紛糾', 'ふんきゅう', 'confusion, débat houleux'], ['把握', 'はあく', 'saisir, maîtriser (une situation)'], ['緩和', 'かんわ', 'assouplissement, atténuation'], ['交渉', 'こうしょう', 'négociation'], ['取材', 'しゅざい', 'enquête, reportage'], ['尽くす', 'つくす', 'faire tout son possible']],
    kan: [['阻', 'entraver', 'ソ', 'はば-む', '阻止{そし}・阻{はば}む'], ['濫', 'abuser, déborder', 'ラン', '—', '濫用{らんよう}・氾濫{はんらん}'], ['糾', 'démêler, accuser', 'キュウ', '—', '紛糾{ふんきゅう}・糾弾{きゅうだん}'], ['把', 'saisir', 'ハ', '—', '把握{はあく}・一把{いちわ}'], ['握', 'serrer, saisir', 'アク', 'にぎ-る', '把握{はあく}・握{にぎ}る'], ['緩', 'lâche, détendu', 'カン', 'ゆる-い', '緩和{かんわ}・緩{ゆる}やか']],
    quiz: [
      ['彼{かれ}は家族{かぞく}を守{まも}ら＿＿、危険{きけん}な仕事{しごと}を引{ひ}き受{う}けた。', ['んがため', 'んばかりに', 'までもなく', 'いかんで'], 'But résolu, registre écrit : 〜んがため.'],
      ['この程度{ていど}のけがなら、病院{びょういん}に行{い}く＿＿。', ['までもない', 'んがためだ', 'に堪{た}えない', 'を禁{きん}じ得{え}ない'], 'Action superflue : 〜までもない.'],
      ['試験{しけん}の成績{せいせき}＿＿、奨学金{しょうがくきん}が打{う}ち切{き}られることもある。', ['いかんによっては', 'いかんによらず', 'までもなく', 'んがために'], 'Tout dépend du résultat : いかんによっては.'],
      ['「年齢{ねんれい}のいかんを問{と}わず」の意味{いみ}はどれですか。', ['年齢{ねんれい}に関係{かんけい}なく', '年齢{ねんれい}によって', '年齢{ねんれい}を聞{き}かずに', '若{わか}い人{ひと}だけ'], 'いかんを問わず = quel que soit, indépendamment de.'],
      ['「把握」の読{よ}み方{かた}はどれですか。', ['はあく', 'はにぎ', 'ばあく', 'はおく'], '把 (ハ) + 握 (アク).'],
    ],
    lect: { title: '規制{きせい}緩和{かんわ}をめぐって', paras: ['政府{せいふ}が提出{ていしゅつ}した規制{きせい}緩和{かんわ}の法案{ほうあん}をめぐり、国会{こっかい}の審議{しんぎ}が紛糾{ふんきゅう}している。', '政府{せいふ}は「経済{けいざい}を活性化{かっせいか}せんがため、思{おも}い切{き}った改革{かいかく}が必要{ひつよう}だ」と主張{しゅちょう}する。言{い}うまでもなく、景気{けいき}の回復{かいふく}は国民{こくみん}の願{ねが}いである。', 'しかし野党{やとう}は、制度{せいど}が濫用{らんよう}されるおそれがあるとして、法案{ほうあん}の成立{せいりつ}を阻止{そし}する構{かま}えだ。現場{げんば}の実態{じったい}を十分{じゅうぶん}に把握{はあく}していない、という批判{ひはん}も根強{ねづよ}い。', '今後{こんご}の修正{しゅうせい}協議{きょうぎ}のいかんによっては、採決{さいけつ}が来年{らいねん}に持{も}ち越{こ}される可能性{かのうせい}もある。'], qs: [
      ['政府{せいふ}が法案{ほうあん}を出{だ}した目的{もくてき}はどれですか。', ['経済{けいざい}を活性化{かっせいか}すること', '税金{ぜいきん}を上{あ}げること', '野党{やとう}と協力{きょうりょく}すること', '規制{きせい}を強{つよ}めること'], '« 経済を活性化せんがため ».'],
      ['野党{やとう}が法案{ほうあん}に反対{はんたい}している理由{りゆう}の一{ひと}つはどれですか。', ['制度{せいど}が濫用{らんよう}されるおそれがある', '景気{けいき}がすでに回復{かいふく}している', '国民{こくみん}が改革{かいかく}を望{のぞ}んでいない', '法案{ほうあん}が短{みじか}すぎる'], '« 制度が濫用されるおそれがあるとして ».'],
      ['採決{さいけつ}の時期{じき}について、文章{ぶんしょう}は何{なに}と言{い}っていますか。', ['協議{きょうぎ}の結果{けっか}によっては来年{らいねん}になるかもしれない', '必{かなら}ず今年{ことし}中{じゅう}に行{おこな}われる', 'すでに終{お}わった', '中止{ちゅうし}が決{き}まった'], '« 修正協議のいかんによっては、採決が来年に持ち越される可能性もある ».'],
    ] },
    ecoute: { title: '面接{めんせつ}の結果{けっか}', lines: [['M', '面接{めんせつ}、どうだった？'], ['F', 'うーん、結果{けっか}のいかんによらず、言{い}いたいことは全部{ぜんぶ}言{い}えたから満足{まんぞく}してる。'], ['M', 'それなら、もう心配{しんぱい}するまでもないね。'], ['F', 'うん。連絡{れんらく}は来週{らいしゅう}だって。']], qs: [
      ['女{おんな}の人{ひと}が満足{まんぞく}しているのはなぜですか。', ['言{い}いたいことを全部{ぜんぶ}言{い}えたから', '合格{ごうかく}が決{き}まったから', '面接{めんせつ}が短{みじか}かったから', '友達{ともだち}が励{はげ}ましてくれたから'], '« 言いたいことは全部言えたから満足してる ».'],
      ['結果{けっか}はいつ分{わ}かりますか。', ['来週{らいしゅう}', '今日{きょう}', '明日{あした}', '来月{らいげつ}'], '« 連絡は来週だって ».'],
    ] },
  },
];

// Bilans de module (un par module, après sa dernière leçon) : synthèse des oppositions à maîtriser, puis test de module
// tiré des exercices des leçons du module. Rien n'y est enseigné de nouveau.
export const BILANS = [
  {
    module: 0,
    intro: 'Ce bilan reprend le module « Temps, limites et oppositions » (leçons N1-1 à N1-4). Ces expressions se ressemblent trois par trois : relisez les oppositions ci-dessous, puis passez le test de module. Les questions manquées sont regroupées par leçon.',
    tips: [
      ['や否や, が早いか, なり', 'Les trois disent « à peine… que ». や否{いな}や et が早{はや}いか sont surtout écrits. が早いか souligne la rapidité de la seconde action. なり enchaîne, au passé et à la troisième personne, deux actions du même sujet, la seconde soudaine et surprenante (部屋{へや}に入{はい}るなり泣{な}き出{だ}した). Aucun des trois n’est suivi d’une volonté ou d’un ordre.'],
      ['を皮切りに, に至っては, そばから', 'を皮切{かわき}りに : premier élément d’une série (東京{とうきょう}を皮切りに全国{ぜんこく}で公演{こうえん}する). に至{いた}っては : le cas le plus extrême d’une énumération, souvent négatif. そばから : une action aussitôt annulée, de façon répétée (覚{おぼ}えるそばから忘{わす}れる).'],
      ['をものともせず, といえども, ではあるまいし', 'をものともせず : braver un obstacle ; se dit d’autrui, avec admiration. といえども : « tout… que », « même » (子{こ}どもといえども). ではあるまいし : « ce n’est pas comme si… », suivi d’un reproche ou d’un conseil.'],
      ['すら, たりとも, なりとも', 'すら équivaut à さえ, en plus écrit. 一＋compteur＋たりとも＋négation : « pas un seul » (一日{いちにち}たりとも休{やす}まない). なりとも : « ne serait-ce que », avec un souhait ou une demande (少{すこ}しなりとも).'],
    ],
  },
  {
    module: 1,
    intro: 'Ce bilan reprend le module « Exclusion, ajout, sentiment et valeur » (leçons N1-5 à N1-8). Relisez les oppositions ci-dessous, puis passez le test de module. Les questions manquées sont regroupées par leçon.',
    tips: [
      ['をおいて, なくして, ことなしに', 'N をおいて（ほかに）〜ない : « nul autre que N » (彼{かれ}をおいてほかにいない). N なくして（は）〜ない : sans N, impossible (努力{どりょく}なくして成功{せいこう}はない). V ことなしに : sans faire V (équivalent écrit de 〜ないで) ; dans « 〜ことなしに〜ない », V est indispensable au résultat.'],
      ['はおろか, もさることながら, にもまして', 'N はおろか… も／さえ〜ない : « sans parler de N, même… ne… pas » ; le second élément est plus élémentaire que N (漢字{かんじ}はおろか、ひらがなも読{よ}めない). もさることながら : « A, certes, mais B plus encore », sur un ton plutôt positif. にもまして : « plus encore que » (以前{いぜん}にもまして).'],
      ['を禁じ得ない, てやまない, ずにはおかない', 'を禁{きん}じ得{え}ない : ne pas pouvoir retenir une émotion (同情{どうじょう}を禁じ得ない). てやまない : un souhait ou un sentiment profond et durable, celui du locuteur ou d’une personne dont on parle (願{ねが}ってやまない, 愛{あい}してやまなかった). ずにはおかない : une chose provoque inévitablement un effet.'],
      ['に足る, に堪えない, に値する', 'に足{た}る : qui mérite, suffisant pour (信頼{しんらい}するに足る). に堪{た}えない : « insupportable à » (見{み}るに堪えない) ou, en formule, un sentiment intense (感謝{かんしゃ}に堪えない). に値{あたい}する : qui vaut la peine (一読{いちどく}に値する).'],
    ],
  },
  {
    module: 2,
    intro: 'Ce bilan reprend le module « Circonstance, cause, apparence et but » (leçons N1-9 à N1-12). Relisez les oppositions ci-dessous, puis passez le test de module. Les questions manquées sont regroupées par leçon.',
    tips: [
      ['にあって, ともなると, とあって', 'にあって : dans une situation particulière (非常時{ひじょうじ}にあって). ともなると : arrivé à tel statut ou tel moment, on attend autre chose. とあって : une circonstance spéciale explique ce que l’on observe (連休{れんきゅう}とあって、どこも混{こ}んでいる).'],
      ['ばこそ, ゆえ（に）, 手前', 'ばこそ : « c’est justement parce que » (愛{あい}すればこそ). ゆえ（に） : cause, écrit et soutenu. 手前{てまえ} : parce qu’on a dit ou fait quelque chose, ou parce que d’autres nous regardent, on ne peut agir autrement sans perdre la face (約束{やくそく}した手前).'],
      ['めく, んばかり, とばかりに', 'めく : prendre l’air de ; peu de noms s’y prêtent (春{はる}めく, 謎{なぞ}めいた). んばかり : « comme sur le point de… » ; ない devient ん (泣{な}き出{だ}さない → 泣き出さんばかり, する → せんばかり). とばかりに : « comme pour dire… », par l’attitude (待{ま}ってましたとばかりに).'],
      ['んがため, までもない, いかん', 'んがため（に） : but poursuivi avec détermination, très écrit (勝{か}たんがため ; する → せんがため). までもない : « inutile de » (言{い}うまでもない). N いかんで, N いかんによっては : « selon N, tout dépend de N » (結果{けっか}いかんで) ; N いかんによらず, N いかんを問{と}わず : « quel que soit N ».'],
    ],
  },
];
