// KOTONOHA 2.0 · production écrite et nuances du parcours N1 (rédigées pour la V2, 28/11/2026).
// PRODUCTIONS : une consigne par point de grammaire (phrase française, forme visée, modèle de réponse).
// NUANCES : ce qui distingue les trois expressions de la leçon, souvent confondues. Index alignés sur LECONS de n1-source.mjs.

export const PRODUCTIONS = [
  // 1 · À peine… que
  [
    ['À peine la porte s’ouvrit-elle que les clients se précipitèrent à l’intérieur. (〜や否や)', 'ドアが開{ひら}くや否{いな}や、客{きゃく}が店内{てんない}に駆{か}け込{こ}んだ。'],
    ['Aussitôt la cloche entendue, les enfants coururent dehors. (〜が早いか)', 'ベルが鳴{な}るが早{はや}いか、子{こ}どもたちは外{そと}へ走{はし}り出{だ}した。'],
    ['À peine rentré, il s’est enfermé dans sa chambre sans un mot. (〜なり)', '彼{かれ}は帰{かえ}ってくるなり、何{なに}も言{い}わずに部屋{へや}にこもった。'],
  ],
  // 2 · Point de départ et cas extrêmes
  [
    ['La tournée commencera à Osaka, puis passera par tout le pays. (〜を皮切りに)', '大阪{おおさか}を皮切{かわき}りに、全国{ぜんこく}でツアーが行{おこな}われる。'],
    ['Tout le monde était en retard ; quant à Tanaka, il n’est pas venu du tout. (〜に至っては)', 'みんな遅刻{ちこく}したが、田中{たなか}に至{いた}っては、そもそも来{こ}なかった。'],
    ['À peine ai-je rangé que les enfants remettent sans cesse du désordre. (〜そばから)', '片付{かたづ}けるそばから、子{こ}どもたちが散{ち}らかす。'],
  ],
  // 3 · Malgré et même si
  [
    ['Bravant la tempête, les secouristes ont poursuivi les recherches. (〜をものともせず)', '救助隊{きゅうじょたい}は嵐{あらし}をものともせず、捜索{そうさく}を続{つづ}けた。'],
    ['Tout ministre qu’il est, il doit respecter la loi. (〜といえども)', '大臣{だいじん}といえども、法律{ほうりつ}は守{まも}らなければならない。'],
    ['Tu n’es pas un enfant : range ta chambre toi-même. (〜ではあるまいし)', '子{こ}どもではあるまいし、自分{じぶん}の部屋{へや}くらい自分{じぶん}で片付{かたづ}けなさい。'],
  ],
  // 4 · Même pas, ne serait-ce que
  [
    ['Il était si fatigué qu’il n’avait même pas la force de parler. (〜すら)', '疲{つか}れ果{は}てて、話{はな}す力{ちから}すら残{のこ}っていなかった。'],
    ['On ne peut pas relâcher son attention, ne serait-ce qu’une seconde. (一＋助数詞＋たりとも〜ない)', '一秒{いちびょう}たりとも気{き}を抜{ぬ}くことはできない。'],
    ['J’aimerais vous aider, ne serait-ce qu’un peu. (〜なりとも)', '少{すこ}しなりとも、お役{やく}に立{た}てればと思{おも}います。'],
  ],
  // 5 · Nul autre que, sans quoi rien
  [
    ['Pour ce rôle, il n’y a personne d’autre qu’elle. (〜をおいて（ほかに）〜ない)', 'この役{やく}を任{まか}せられるのは、彼女{かのじょ}をおいてほかにいない。'],
    ['Sans la confiance des habitants, ce projet ne peut pas réussir. (〜なくして（は）)', '住民{じゅうみん}の信頼{しんらい}なくして、この計画{けいかく}の成功{せいこう}はない。'],
    ['On ne peut pas comprendre la culture d’un lieu sans y vivre. (〜ことなしに〜ない)', 'その土地{とち}で暮{く}らすことなしに、文化{ぶんか}を理解{りかい}することはできない。'],
  ],
  // 6 · Sans parler de, plus encore
  [
    ['Il ne sait même pas écrire les hiragana, sans parler des kanji. (〜はおろか)', '彼{かれ}は漢字{かんじ}はおろか、ひらがなも書{か}けない。'],
    ['Le goût, bien sûr, mais c’est surtout le service de ce restaurant qui est excellent. (〜もさることながら)', 'この店{みせ}は味{あじ}もさることながら、サービスがすばらしい。'],
    ['Cette année, les touristes sont venus encore plus nombreux que l’an dernier. (〜にもまして)', '今年{ことし}は去年{きょねん}にもまして、多{おお}くの観光客{かんこうきゃく}が訪{おとず}れた。'],
  ],
  // 7 · Sentiments irrépressibles
  [
    ['On ne peut s’empêcher d’éprouver de la colère devant une telle injustice. (〜を禁じ得ない)', 'このような不正{ふせい}には、怒{いか}りを禁{きん}じ得{え}ない。'],
    ['Je ne cesse de souhaiter votre bonheur. (〜てやまない)', 'お二人{ふたり}の幸{しあわ}せを願{ねが}ってやまない。'],
    ['Ce film ne manquera pas d’émouvoir les spectateurs. (〜ずにはおかない)', 'この映画{えいが}は観客{かんきゃく}を感動{かんどう}させずにはおかない。'],
  ],
  // 8 · Digne de, indigne de
  [
    ['C’est une personne digne de confiance. (〜に足る)', '彼{かれ}は信頼{しんらい}するに足{た}る人物{じんぶつ}だ。'],
    ['Les insultes sur ce site sont insupportables à lire. (〜に堪えない)', 'このサイトの悪口{わるぐち}は、読{よ}むに堪{た}えない。'],
    ['Son courage mérite d’être salué. (〜に値する)', '彼女{かのじょ}の勇気{ゆうき}は称賛{しょうさん}に値{あたい}する。'],
  ],
  // 9 · Dans une telle situation
  [
    ['En cette période de crise, chacun doit garder son calme. (〜にあって)', 'この非常時{ひじょうじ}にあって、一人一人{ひとりひとり}が冷静{れいせい}に行動{こうどう}しなければならない。'],
    ['Quand on devient président, on n’a plus beaucoup de temps libre. (〜ともなると)', '社長{しゃちょう}ともなると、自由{じゆう}な時間{じかん}はほとんどない。'],
    ['Comme c’était le dernier jour des soldes, le magasin était bondé. (〜とあって)', 'セール最終日{さいしゅうび}とあって、店{みせ}は大勢{おおぜい}の客{きゃく}で混{こ}み合{あ}っていた。'],
  ],
  // 10 · Cause et justification
  [
    ['C’est justement parce que je pense à ton avenir que je suis sévère. (〜ばこそ)', 'あなたの将来{しょうらい}を思{おも}えばこそ、厳{きび}しく言{い}うのだ。'],
    ['En raison de sa jeunesse, son erreur lui a été pardonnée. (〜ゆえ（に）)', '若{わか}さゆえに、彼{かれ}の失敗{しっぱい}は許{ゆる}された。'],
    ['Comme je l’ai promis devant tout le monde, je ne peux plus renoncer. (〜手前)', 'みんなの前{まえ}で約束{やくそく}した手前{てまえ}、今{いま}さらやめるわけにはいかない。'],
  ],
  // 11 · Comme si, comme pour dire
  [
    ['Le vent a pris un air de printemps. (〜めく)', '風{かぜ}がすっかり春{はる}めいてきた。'],
    ['Elle avait l’air sur le point de fondre en larmes. (〜んばかり)', '彼女{かのじょ}は今{いま}にも泣{な}き出{だ}さんばかりの顔{かお}をしていた。'],
    ['Comme pour dire « enfin ! », le chien s’est précipité vers moi. (〜とばかり（に）)', '犬{いぬ}は待{ま}ってましたとばかりに、わたしに駆{か}け寄{よ}ってきた。'],
  ],
  // 12 · But, évidence et dépendance
  [
    ['Pour gagner, l’équipe s’est entraînée jour et nuit. (〜んがため（に）)', '勝{か}たんがため、チームは昼{ひる}も夜{よる}も練習{れんしゅう}を重{かさ}ねた。'],
    ['Il va sans dire que la santé passe avant tout. (〜までもない)', '健康{けんこう}が何{なに}より大切{たいせつ}なのは、言{い}うまでもない。'],
    ['Selon les résultats de l’examen, il pourra ou non passer à l’année suivante. (〜いかんで)', '試験{しけん}の結果{けっか}いかんで、進級{しんきゅう}できるかどうかが決{き}まる。'],
  ],
];

export const NUANCES = [
  // 1
  '「や否{いな}や」 et 「が早{はや}いか」 relient deux actions presque simultanées et appartiennent à l’écrit ; 「が早いか」 insiste sur la rapidité de la seconde. 「なり」 (verbe au dictionnaire, phrase au passé) s’emploie pour un même sujet à la troisième personne, et la seconde action surprend (帰{かえ}るなり泣{な}き出{だ}した). Aucun des trois n’est suivi d’une volonté, d’un ordre ou d’une invitation.',
  // 2
  '「を皮切{かわき}りに」 ouvre une série qui va s’étendre (le premier d’une suite). 「に至{いた}っては」 isole, dans une énumération, le cas le plus extrême, souvent négatif. 「そばから」 décrit une action aussitôt annulée par une autre, de façon répétée, avec une nuance d’agacement (覚{おぼ}えるそばから忘{わす}れる).',
  // 3
  '「をものともせず」 : braver un obstacle, dit d’autrui avec admiration, guère de soi. 「といえども」 : « tout… que » ; un statut ou une qualité admis ne change rien à la suite (専門家{せんもんか}といえども間違{まちが}える). 「ではあるまいし」 : « tu n’es pas… », à l’oral, suivi d’un reproche, d’un conseil ou d’une affirmation.',
  // 4
  '「すら」 équivaut à 「さえ」 dans un registre plus écrit : même le minimum. 「たりとも」 suit toujours « un + compteur » et une négation ou une interdiction (一歩{いっぽ}たりとも入{はい}ってはならない). 「なりとも」 accompagne un souhait, une demande ou une condition favorable (多少{たしょう}なりとも経験{けいけん}があれば) : il ne s’emploie pas dans une phrase négative.',
  // 5
  '「をおいて」 désigne la seule personne ou chose possible (彼{かれ}をおいてほかにいない). 「なくして（は）」 suit un nom et pose une condition indispensable, suivie d’une négation. 「ことなしに」 suit un verbe : « sans faire » ; avec une négation, l’action est indispensable au résultat.',
  // 6
  '「はおろか」 : « sans parler de N », suivi de も ou さえ et le plus souvent d’une négation ; le second terme est plus élémentaire que N. 「もさることながら」 : « A, certes, mais B plus encore », sur un ton plutôt positif. 「にもまして」 compare avec une situation précédente ou une autre chose : « plus encore que ».',
  // 7
  '「を禁{きん}じ得{え}ない」 suit un nom d’émotion (同情{どうじょう}, 怒{いか}り, 涙{なみだ}) : l’émotion s’impose devant une situation. 「てやまない」 exprime un sentiment profond et durable (願{ねが}う, 愛{あい}する, 期待{きたい}する). 「ずにはおかない」 a pour sujet une chose ou un fait qui provoque inévitablement un effet chez quelqu’un ; plus rarement, il marque la résolution du locuteur (謝{あやま}らせずにはおかない).',
  // 8
  '「に足{た}る」 : qui mérite, qui est suffisant pour (信頼{しんらい}するに足る). 「に値{あたい}する」 : qui vaut la peine, souvent avec un nom (一読{いちどく}に値する). 「に堪{た}えない」 a deux emplois : « insupportable à » (見{み}るに堪えない) et, avec 感謝{かんしゃ} ou 喜{よろこ}び, un sentiment au plus haut point.',
  // 9
  '「にあって」 : dans une situation ou un statut particulier, registre écrit. 「ともなると」 : arrivé à tel statut, tel âge ou tel moment, ce qu’on attend change (大学生{だいがくせい}ともなると). 「とあって」 : une circonstance spéciale explique ce que l’on observe ; la suite décrit un fait, jamais une intention, un ordre ou une demande.',
  // 10
  '「ばこそ」 : « c’est justement parce que », souvent suivi de のだ ; la raison surprend ou se justifie. 「ゆえ（に）」 : cause, à l’écrit soutenu. 「手前{てまえ}」 : parce qu’on a dit ou fait quelque chose, ou parce que d’autres regardent, on ne peut agir autrement sans perdre la face.',
  // 11
  '「めく」 se joint à peu de noms (春{はる}めく, 謎{なぞ}めいた) : prendre l’air de. 「んばかり」 : « comme sur le point de », pour décrire un état extrême (泣{な}き出{だ}さんばかり). 「とばかりに」 : une attitude qui semble dire quelque chose, le plus souvent pour autrui (待{ま}ってましたとばかりに).',
  // 12
  '「んがため（に）」 : but poursuivi avec détermination, très écrit (勝{か}たんがため ; する → せんがため). 「までもない」 : inutile de, tant c’est évident (言{い}うまでもない). 「いかん」 : « selon N » (結果{けっか}いかんで), ou « quel que soit N » avec によらず ou を問{と}わず.',
];
