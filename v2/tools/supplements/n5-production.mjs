// KOTONOHA 2.0 · production écrite du parcours N5 (rédigée pour la V2, 28/11/2026).
// Une consigne par point de grammaire : phrase française à dire en japonais, forme visée entre parenthèses, modèle de réponse.
// Index aligné sur LECONS de n5-source.mjs. Vocabulaire et kanji repris des leçons N5 (ou de la V1 N4 pour quelques mots courants).

export const PRODUCTIONS = [
  // 1 · Se présenter
  [
    ['Je suis Marie. Je suis étudiante. (A は B です)', 'わたしはマリーです。学生{がくせい}です。'],
    ['M. Tanaka n’est pas employé de bureau. (〜じゃありません)', '田中{たなか}さんは会社員{かいしゃいん}じゃありません。'],
    ['Est-ce que Ken est un ami de Lin ? (A の B ・ 〜か)', 'ケンさんはリンさんの友達{ともだち}ですか。'],
  ],
  // 2 · Montrer et situer
  [
    ['Qu’est-ce que c’est, ça (près de vous) ? (それ ・ 何)', 'それは何{なん}ですか。'],
    ['Ce parapluie-ci est à moi. (この + nom)', 'この傘{かさ}はわたしのです。'],
    ['Où sont les toilettes ? — C’est là-bas. (どこ ・ あそこ)', 'トイレはどこですか。——あそこです。'],
  ],
  // 3 · Agir au quotidien
  [
    ['Je bois du café tous les matins. (〜ます ・ を)', '毎朝{まいあさ}、コーヒーを飲{の}みます。'],
    ['Hier, je n’ai pas lu de livre. (〜ませんでした)', '昨日{きのう}、本{ほん}を読{よ}みませんでした。'],
    ['J’ai acheté une montre. (を ・ 〜ました)', '時計{とけい}を買{か}いました。'],
  ],
  // 4 · Aller, venir, se déplacer
  [
    ['Demain, je vais à l’université. (に ・ 行きます)', '明日{あした}、大学{だいがく}に行{い}きます。'],
    ['Je rentre chez moi en train. (moyen + で)', '電車{でんしゃ}で家{いえ}に帰{かえ}ります。'],
    ['Je suis allé de la gare à l’école avec un ami. (から・まで ・ と)', '友達{ともだち}と駅{えき}から学校{がっこう}まで行{い}きました。'],
  ],
  // 5 · Dire l’heure et le moment
  [
    ['Il est maintenant 7 h 30. (〜時 ・ 半)', '今{いま}、七時{しちじ}半{はん}です。'],
    ['Je me lève à 6 heures tous les jours. (moment précis + に)', '毎日{まいにち}、六時{ろくじ}に起{お}きます。'],
    ['Je lis un livre avant le dîner. (〜の前に)', '晩{ばん}ご飯{はん}の前{まえ}に、本{ほん}を読{よ}みます。'],
  ],
  // 6 · Il y a, se trouver
  [
    ['Il y a un livre sur le bureau. (lieu に chose が あります)', '机{つくえ}の上{うえ}に本{ほん}があります。'],
    ['Où est le chat ? — Il est dans la chambre. (N は lieu に います)', '猫{ねこ}はどこにいますか。——部屋{へや}にいます。'],
    ['Il y a une gare à droite de l’école. (A の 右)', '学校{がっこう}の右{みぎ}に駅{えき}があります。'],
  ],
  // 7 · Décrire avec les adjectifs en い
  [
    ['C’est une montre neuve. (adj. い + nom)', 'これは新{あたら}しい時計{とけい}です。'],
    ['Ce magasin n’est pas cher. (〜くないです)', 'この店{みせ}は高{たか}くないです。'],
    ['Le film d’hier était très long. (とても ・ 〜かったです)', '昨日{きのう}の映画{えいが}はとても長{なが}かったです。'],
  ],
  // 8 · Décrire avec les adjectifs en な
  [
    ['C’est une ville calme. (adj. な + な + nom)', '静{しず}かな町{まち}です。'],
    ['Hier, le parc n’était pas calme. (〜じゃありませんでした)', '昨日{きのう}、公園{こうえん}は静{しず}かじゃありませんでした。'],
    ['Cette montagne est belle et célèbre. (そして ・ adj. な)', 'この山{やま}はきれいです。そして、有名{ゆうめい}です。'],
  ],
  // 9 · Goûts, envies et souhaits
  [
    ['Mon père est bon en cuisine. (N が 上手です)', '父{ちち}は料理{りょうり}が上手{じょうず}です。'],
    ['Je voudrais un nouveau parapluie. (N が 欲しいです)', '新{あたら}しい傘{かさ}が欲{ほ}しいです。'],
    ['Je veux aller au Japon. (V-たいです)', '日本{にほん}に行{い}きたいです。'],
  ],
  // 10 · Proposer et inviter
  [
    ['Vous ne voudriez pas voir un film samedi ? (V-ませんか)', '土曜日{どようび}に映画{えいが}を見{み}ませんか。'],
    ['Oui, allons-y ensemble. (V-ましょう)', 'ええ、いっしょに行{い}きましょう。'],
    ['Voulez-vous que je porte votre sac ? (V-ましょうか)', 'かばんを持{も}ちましょうか。'],
  ],
  // 11 · Compter et payer
  [
    ['Ce sac coûte 3 000 yens. (千 ・ 円)', 'このかばんは三千円{さんぜんえん}です。'],
    ['Donnez-moi deux pommes, s’il vous plaît. (〜つ)', 'りんごを二{ふた}つください。'],
    ['J’ai acheté trois livres. (〜冊)', '本{ほん}を三冊{さんさつ}買{か}いました。'],
  ],
  // 12 · Demander et décrire une action en cours
  [
    ['Hier, je suis allé à la gare et j’ai acheté un livre. (forme て pour enchaîner)', '昨日{きのう}、駅{えき}に行{い}って、本{ほん}を買{か}いました。'],
    ['Attendez un peu, s’il vous plaît. (V-てください)', 'ちょっと待{ま}ってください。'],
    ['J’habite à Tokyo. (V-ています : état)', '東京{とうきょう}に住{す}んでいます。'],
  ],
];
