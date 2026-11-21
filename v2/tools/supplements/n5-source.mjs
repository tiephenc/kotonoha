// KOTONOHA 2.0 · source rédactionnelle du parcours N5 (produit pour KOTONOHA 2.0, 20/11/2026).
// Contenu original, rédigé pour la V2 (absent de la V1). Compilé par tools/supplements/construire.mjs en donnees/catalogue-n5/n5.json,
// aux formats du catalogue V1. Furigana : 漢字{かな}. Dans les exemples, « | » sépare les éléments de la phrase à
// remettre dans l'ordre (il disparaît du texte affiché). Quiz : la bonne réponse est toujours la première option
// (l'affichage les mélange, comme pour la V1).

export const MODULES = [
  [0, 3, 'Premiers pas', 'N5', 1],
  [4, 7, 'Lieux, temps et choses', 'N5', 1],
  [8, 11, 'Dire ce qu’on veut et ce qu’on fait', 'N5', 0],
];

export const NIVEAU = { lv: 'N5', title: 'Poser les bases', goal: 'Phrases simples au style poli, premiers kanji, lire et comprendre des messages courts du quotidien.' };

export const LECONS = [
  // ——— 1 ———
  {
    t: 'Se présenter', g: 'です · じゃありません · は · の · か',
    intro: 'Première leçon : dire qui l’on est, d’où l’on vient et ce que l’on fait. Vous apprenez la phrase de base « A は B です » (A est B), sa forme négative et la question avec か. Le style est poli (です・ます), celui qu’on emploie avec quelqu’un qu’on ne connaît pas encore.',
    gram: [
      ['A は B です', 'わたしは 学生{がくせい}です。', 'A est B (style poli)', 'は (prononcé « wa ») présente le thème de la phrase : ce dont on parle. です termine la phrase et la rend polie. Le japonais n’a ni article ni pluriel obligatoire : 学生 veut dire « étudiant », « un étudiant » ou « des étudiants » selon le contexte.', [
        ['わたしは|学生{がくせい}です。', 'Je suis étudiant.'],
        ['田中{たなか}さんは|先生{せんせい}です。', 'M. Tanaka est professeur.'],
        ['マリーさんは|フランス人{じん}です。', 'Marie est française.'],
      ]],
      ['A は B じゃありません', 'わたしは 先生{せんせい}じゃありません。', 'A n’est pas B', 'C’est la négation de です. じゃありません est la forme courante à l’oral ; ではありません est un peu plus soignée, à l’écrit notamment. On entend aussi じゃないです, plus familier.', [
        ['わたしは|先生{せんせい}じゃありません。', 'Je ne suis pas professeur.'],
        ['ケンさんは|日本人{にほんじん}じゃありません。', 'Ken n’est pas japonais.'],
        ['これは|わたしの|本{ほん}ではありません。', 'Ce n’est pas mon livre.'],
      ]],
      ['A の B ・ 〜か', '日本語{にほんご}の 先生{せんせい}ですか。', 'le B de A ; question', 'の relie deux noms : le premier précise le second (appartenance, origine, domaine). 日本語の先生 = professeur de japonais. Pour poser une question, on ajoute か à la fin de la phrase, sans changer l’ordre des mots ; à l’écrit japonais, le point reste « 。 ». On répond はい (oui) ou いいえ (non).', [
        ['リンさんは|中国{ちゅうごく}の|学生{がくせい}ですか。', 'Lin est-elle une étudiante chinoise ?'],
        ['はい、|大学{だいがく}の|学生{がくせい}です。', 'Oui, je suis étudiant à l’université.'],
        ['あの人{ひと}は|だれですか。', 'Qui est cette personne-là ?'],
      ]],
    ],
    voc: [['学生', 'がくせい', 'étudiant, élève'], ['先生', 'せんせい', 'professeur ; (titre) maître, docteur'], ['日本人', 'にほんじん', 'Japonais (personne)'], ['名前', 'なまえ', 'nom, prénom'], ['国', 'くに', 'pays'], ['大学', 'だいがく', 'université'], ['会社員', 'かいしゃいん', 'employé de bureau'], ['友達', 'ともだち', 'ami']],
    kan: [['人', 'personne', 'ジン・ニン', 'ひと', '日本人{にほんじん}・人{ひと}'], ['名', 'nom', 'メイ・ミョウ', 'な', '名前{なまえ}・有名{ゆうめい}'], ['学', 'étudier, science', 'ガク', 'まな-ぶ', '学生{がくせい}・大学{だいがく}'], ['生', 'vie, naître', 'セイ・ショウ', 'い-きる・う-まれる', '先生{せんせい}・生{う}まれる'], ['先', 'avant, précédent', 'セン', 'さき', '先生{せんせい}・先{さき}に'], ['国', 'pays', 'コク', 'くに', '国{くに}・外国{がいこく}']],
    quiz: [
      ['「わたし＿＿学生{がくせい}です。」に入{はい}るのはどれですか。', ['は', 'の', 'か', 'を'], 'は présente le thème : « moi, je suis étudiant ».'],
      ['「先生{せんせい}です」の否定{ひてい}はどれですか。', ['先生{せんせい}じゃありません', '先生{せんせい}ありません', '先生{せんせい}じゃです', '先生{せんせい}ませんです'], 'です → じゃありません (ou ではありません).'],
      ['「日本語{にほんご}＿＿先生{せんせい}」に入{はい}るのはどれですか。', ['の', 'は', 'か', 'に'], 'の relie deux noms : « professeur de japonais ».'],
      ['「学生{がくせい}ですか。」の答{こた}えとして正{ただ}しいのはどれですか。', ['はい、学生{がくせい}です。', 'はい、学生{がくせい}じゃありません。', 'いいえ、学生{がくせい}です。', 'はい、学生{がくせい}ですか。'], 'はい va avec l’affirmation, いいえ avec la négation.'],
      ['「名前{なまえ}」の読{よ}み方{かた}はどれですか。', ['なまえ', 'めいぜん', 'なぜん', 'みょうまえ'], '名 se lit な dans 名前 (lecture kun) ; 前 se lit まえ.'],
    ],
    lect: { title: 'はじめまして', paras: ['はじめまして。わたしはマリー・デュボワです。フランス人{じん}です。', 'パリの大学{だいがく}の学生{がくせい}です。専門{せんもん}は日本語{にほんご}です。', 'わたしの友達{ともだち}はケンさんです。ケンさんは日本人{にほんじん}じゃありません。カナダ人{じん}です。会社員{かいしゃいん}です。', 'どうぞよろしくお願{ねが}いします。'], qs: [
      ['マリーさんはどこの国{くに}の人{ひと}ですか。', ['フランス', '日本{にほん}', 'カナダ', '中国{ちゅうごく}'], '« フランス人です ».'],
      ['マリーさんの仕事{しごと}は何{なん}ですか。', ['大学{だいがく}の学生{がくせい}', '日本語{にほんご}の先生{せんせい}', '会社員{かいしゃいん}', '医者{いしゃ}'], '« パリの大学の学生です ».'],
      ['ケンさんについて正{ただ}しいのはどれですか。', ['カナダ人{じん}の会社員{かいしゃいん}です', '日本人{にほんじん}の学生{がくせい}です', 'マリーさんの先生{せんせい}です', 'フランス人{じん}です'], '« ケンさんは日本人じゃありません。カナダ人です。会社員です ».'],
    ] },
    ecoute: { title: 'お名前{なまえ}は？', lines: [['M', 'はじめまして。山田{やまだ}です。'], ['F', 'はじめまして。リンです。中国{ちゅうごく}から来{き}ました。'], ['M', 'リンさんは学生{がくせい}ですか。'], ['F', 'いいえ、学生{がくせい}じゃありません。会社員{かいしゃいん}です。']], qs: [
      ['リンさんはどこから来{き}ましたか。', ['中国{ちゅうごく}', '日本{にほん}', 'フランス', 'アメリカ'], '« 中国から来ました ».'],
      ['リンさんは学生{がくせい}ですか。', ['いいえ、会社員{かいしゃいん}です', 'はい、学生{がくせい}です', 'いいえ、先生{せんせい}です', 'はい、大学{だいがく}の学生{がくせい}です'], '« いいえ、学生じゃありません。会社員です ».'],
    ] },
  },
  // ——— 2 ———
  {
    t: 'Montrer et situer', g: 'これ・それ・あれ · この・その・あの · ここ・そこ・あそこ',
    intro: 'Le japonais distingue trois distances : こ (près de moi), そ (près de vous) et あ (loin de nous deux). La même logique donne これ (ceci), この本 (ce livre-ci) et ここ (ici). Vous apprenez aussi à demander le prix et à situer un lieu.',
    gram: [
      ['これ・それ・あれ・どれ', 'これは 何{なん}ですか。', 'ceci, cela, cela là-bas, lequel', 'Ces mots remplacent un nom et s’emploient seuls : これは本です. これ : l’objet est près de celui qui parle. それ : près de celui qui écoute. あれ : loin des deux. どれ demande « lequel ? » parmi trois choses ou plus.', [
        ['これは|何{なん}ですか。', 'Qu’est-ce que c’est ?'],
        ['それは|日本語{にほんご}の|本{ほん}です。', 'Ça, c’est un livre de japonais.'],
        ['あなたの|かばんは|どれですか。', 'Lequel est votre sac ?'],
      ]],
      ['この・その・あの・どの + nom', 'この 本{ほん}は いくらですか。', 'ce … -ci, ce … -là, quel …', 'この, その, あの, どの ne s’emploient jamais seuls : ils sont toujours suivis d’un nom. On dit この本 (ce livre-ci), mais pas この seul. Pour demander le prix : いくらですか.', [
        ['この|本{ほん}は|いくらですか。', 'Combien coûte ce livre-ci ?'],
        ['その|かさは|わたしのです。', 'Ce parapluie-là est à moi.'],
        ['あの|人{ひと}は|先生{せんせい}です。', 'Cette personne là-bas est professeur.'],
      ]],
      ['ここ・そこ・あそこ・どこ', 'トイレは どこですか。', 'ici, là, là-bas, où', 'Même logique pour les lieux. 「Aはどこですか」 demande où se trouve A ; on répond 「Aはあそこです」. Un nom de lieu peut aussi être relié par の à un autre nom : 学校の食堂 (la cantine de l’école).', [
        ['トイレは|どこですか。', 'Où sont les toilettes ?'],
        ['ここは|学校{がっこう}の|食堂{しょくどう}です。', 'Ici, c’est la cantine de l’école.'],
        ['受付{うけつけ}は|あそこです。', 'L’accueil est là-bas.'],
      ]],
    ],
    voc: [['本', 'ほん', 'livre'], ['何', 'なに', 'quoi, que (なん devant です, の, et les compteurs)'], ['日本語', 'にほんご', 'langue japonaise'], ['学校', 'がっこう', 'école'], ['店', 'みせ', 'magasin, boutique'], ['会社', 'かいしゃ', 'entreprise, bureau'], ['傘', 'かさ', 'parapluie'], ['時計', 'とけい', 'montre, horloge']],
    kan: [['本', 'livre ; origine', 'ホン', 'もと', '本{ほん}・日本{にほん}'], ['何', 'quoi', 'カ', 'なに・なん', '何{なに}・何時{なんじ}'], ['語', 'langue, mot', 'ゴ', 'かた-る', '日本語{にほんご}・英語{えいご}'], ['校', 'école', 'コウ', '—', '学校{がっこう}・高校{こうこう}'], ['店', 'magasin', 'テン', 'みせ', '店{みせ}・書店{しょてん}'], ['会', 'rencontrer, réunion', 'カイ', 'あ-う', '会社{かいしゃ}・会{あ}う']],
    quiz: [
      ['相手{あいて}が持{も}っている物{もの}について聞{き}きます。「＿＿は何{なん}ですか。」', ['それ', 'これ', 'あれ', 'どれ'], 'L’objet est près de l’interlocuteur : それ.'],
      ['「＿＿本{ほん}はいくらですか。」に入{はい}るのはどれですか。', ['この', 'これ', 'ここ', 'こちら'], 'Devant un nom : この. これ s’emploie seul.'],
      ['「トイレは＿＿ですか。」に入{はい}るのはどれですか。', ['どこ', 'どれ', 'どの', 'だれ'], 'どこ demande un lieu.'],
      ['「その傘{かさ}はわたし＿＿です。」に入{はい}るのはどれですか。', ['の', 'は', 'か', 'が'], 'わたしの = « le mien » : le nom (傘) est sous-entendu.'],
      ['「学校{がっこう}」の読{よ}み方{かた}はどれですか。', ['がっこう', 'がくこう', 'がっこ', 'まなこう'], '学 + 校 : がく + こう → がっこう (le く devient un petit っ devant こ).'],
    ],
    lect: { title: '学校{がっこう}の案内{あんない}', paras: ['ここは日本語{にほんご}学校{がっこう}です。', '一階{いっかい}に受付{うけつけ}と店{みせ}があります。この店{みせ}は本{ほん}とノートの店{みせ}です。', '食堂{しょくどう}はあそこです。あの白{しろ}い建物{たてもの}です。', '図書室{としょしつ}は二階{にかい}です。日本語{にほんご}の本{ほん}がたくさんあります。'], qs: [
      ['一階{いっかい}に何{なに}がありますか。', ['受付{うけつけ}と店{みせ}', '食堂{しょくどう}', '図書室{としょしつ}', '教室{きょうしつ}'], '« 一階に受付と店があります ».'],
      ['食堂{しょくどう}はどれですか。', ['白{しろ}い建物{たてもの}', '二階{にかい}の部屋{へや}', '本{ほん}の店{みせ}', '受付{うけつけ}の前{まえ}'], '« 食堂はあそこです。あの白い建物です ».'],
      ['日本語{にほんご}の本{ほん}がたくさんあるのはどこですか。', ['図書室{としょしつ}', '店{みせ}', '受付{うけつけ}', '食堂{しょくどう}'], '« 図書室は二階です。日本語の本がたくさんあります ».'],
    ] },
    ecoute: { title: 'いくらですか', lines: [['F', 'すみません、この時計{とけい}はいくらですか。'], ['M', 'それは三千円{さんぜんえん}です。'], ['F', 'じゃあ、あの時計{とけい}は？'], ['M', 'あれは五千円{ごせんえん}です。'], ['F', 'じゃあ、あれをください。']], qs: [
      ['女{おんな}の人{ひと}はどの時計{とけい}を買{か}いますか。', ['五千円{ごせんえん}の時計{とけい}', '三千円{さんぜんえん}の時計{とけい}', '両方{りょうほう}', '何{なに}も買{か}いません'], 'あれ reprend あの時計, la montre là-bas, à 5 000 yens.'],
      ['あの時計{とけい}はいくらですか。', ['五千円{ごせんえん}', '三千円{さんぜんえん}', '八千円{はっせんえん}', '千円{せんえん}'], '« あれは五千円です ».'],
    ] },
  },
  // ——— 3 ———
  {
    t: 'Agir au quotidien', g: '〜ます · 〜ません · 〜ました · を',
    intro: 'Les verbes japonais se placent à la fin de la phrase. Au style poli, ils se terminent par ます. En changeant seulement la fin, on obtient le négatif (ません), le passé (ました) et le passé négatif (ませんでした). La particule を marque l’objet de l’action : ce qu’on mange, ce qu’on lit.',
    gram: [
      ['〜ます ・ 〜ません', '毎朝{まいあさ} パンを 食{た}べます。', 'présent / futur, affirmatif et négatif', 'La forme en ます exprime une habitude ou une action à venir : 食べます = « je mange » ou « je mangerai ». Le négatif remplace ます par ません. Le sujet est souvent omis quand il est évident.', [
        ['毎朝{まいあさ}|パンを|食{た}べます。', 'Je mange du pain tous les matins.'],
        ['わたしは|お酒{さけ}を|飲{の}みません。', 'Je ne bois pas d’alcool.'],
        ['明日{あした}|映画{えいが}を|見{み}ます。', 'Demain, je verrai un film.'],
      ]],
      ['〜ました ・ 〜ませんでした', '昨日{きのう} 本{ほん}を 読{よ}みました。', 'passé, affirmatif et négatif', 'Pour le passé : ます → ました ; ません → ませんでした. La conjugaison est régulière pour tous les verbes au style poli.', [
        ['昨日{きのう}|本{ほん}を|読{よ}みました。', 'Hier, j’ai lu un livre.'],
        ['けさは|何{なに}も|食{た}べませんでした。', 'Ce matin, je n’ai rien mangé.'],
        ['先週{せんしゅう}|友達{ともだち}に|手紙{てがみ}を|書{か}きました。', 'La semaine dernière, j’ai écrit une lettre à un ami.'],
      ]],
      ['objet + を + verbe', '音楽{おんがく}を 聞{き}きます。', 'complément d’objet', 'を (prononcé « o ») se place après ce que l’action vise directement. L’ordre de base est : thème は ・ objet を ・ verbe. 何を…か demande « que … ? ».', [
        ['毎晩{まいばん}|音楽{おんがく}を|聞{き}きます。', 'J’écoute de la musique tous les soirs.'],
        ['何{なに}を|飲{の}みますか。', 'Que buvez-vous ?'],
        ['デパートで|かばんを|買{か}いました。', 'J’ai acheté un sac au grand magasin.'],
      ]],
    ],
    voc: [['食べる', 'たべる', 'manger'], ['飲む', 'のむ', 'boire'], ['見る', 'みる', 'regarder, voir'], ['聞く', 'きく', 'écouter ; demander'], ['読む', 'よむ', 'lire'], ['書く', 'かく', 'écrire'], ['買う', 'かう', 'acheter'], ['昨日', 'きのう', 'hier']],
    kan: [['食', 'manger, nourriture', 'ショク', 'た-べる', '食{た}べる・食堂{しょくどう}'], ['飲', 'boire', 'イン', 'の-む', '飲{の}む・飲{の}み物{もの}'], ['見', 'voir', 'ケン', 'み-る', '見{み}る・見物{けんぶつ}'], ['聞', 'entendre, demander', 'ブン', 'き-く', '聞{き}く・新聞{しんぶん}'], ['読', 'lire', 'ドク', 'よ-む', '読{よ}む・読書{どくしょ}'], ['書', 'écrire', 'ショ', 'か-く', '書{か}く・辞書{じしょ}'], ['買', 'acheter', 'バイ', 'か-う', '買{か}う・買{か}い物{もの}']],
    quiz: [
      ['「飲{の}みます」の過去{かこ}の形{かたち}はどれですか。', ['飲{の}みました', '飲{の}みません', '飲{の}みませんでした', '飲{の}みでした'], 'ます → ました.'],
      ['「食{た}べませんでした」の意味{いみ}はどれですか。', ['Je n’ai pas mangé.', 'Je ne mange pas.', 'J’ai mangé.', 'Je mangerai.'], 'ませんでした = passé négatif.'],
      ['「コーヒー＿＿飲{の}みます。」に入{はい}るのはどれですか。', ['を', 'に', 'で', 'の'], 'L’objet de « boire » prend を.'],
      ['「明日{あした}テレビを見{み}ます。」の「見{み}ます」は何{なに}を表{あらわ}しますか。', ['futur', 'passé', 'négation', 'question'], 'La forme en ます sert aussi au futur ; 明日 l’indique.'],
      ['「新聞{しんぶん}」の読{よ}み方{かた}はどれですか。', ['しんぶん', 'しんもん', 'あたらきく', 'しんぶ'], '聞 a la lecture on ブン dans 新聞 (journal).'],
    ],
    lect: { title: 'わたしの一日{いちにち}', paras: ['わたしは毎朝{まいあさ}コーヒーを飲{の}みます。朝{あさ}ご飯{はん}はパンを食{た}べます。', '電車{でんしゃ}で新聞{しんぶん}を読{よ}みます。', '昨日{きのう}は日曜日{にちようび}でした。わたしは本屋{ほんや}で本{ほん}を二冊{にさつ}買{か}いました。', '夜{よる}、その本{ほん}を読{よ}みました。でも、テレビは見{み}ませんでした。'], qs: [
      ['この人{ひと}は電車{でんしゃ}で何{なに}をしますか。', ['新聞{しんぶん}を読{よ}みます', 'コーヒーを飲{の}みます', 'パンを食{た}べます', 'テレビを見{み}ます'], '« 電車で新聞を読みます ».'],
      ['昨日{きのう}、この人{ひと}は何{なに}を買{か}いましたか。', ['本{ほん}', 'パン', '新聞{しんぶん}', 'コーヒー'], '« 本屋で本を二冊買いました ».'],
      ['昨日{きのう}の夜{よる}について正{ただ}しいのはどれですか。', ['本{ほん}を読{よ}んで、テレビは見{み}なかった', 'テレビを見{み}た', '何{なに}もしなかった', '新聞{しんぶん}を書{か}いた'], '« その本を読みました。でも、テレビは見ませんでした ».'],
    ] },
    ecoute: { title: '週末{しゅうまつ}に何{なに}をしましたか', lines: [['M', '週末{しゅうまつ}は何{なに}をしましたか。'], ['F', '土曜日{どようび}に映画{えいが}を見{み}ました。'], ['M', 'いいですね。日曜日{にちようび}は？'], ['F', '日曜日{にちようび}は何{なに}もしませんでした。家{いえ}で音楽{おんがく}を聞{き}きました。']], qs: [
      ['女{おんな}の人{ひと}は土曜日{どようび}に何{なに}をしましたか。', ['映画{えいが}を見{み}ました', '音楽{おんがく}を聞{き}きました', '何{なに}もしませんでした', '本{ほん}を読{よ}みました'], '« 土曜日に映画を見ました ».'],
      ['日曜日{にちようび}、女{おんな}の人{ひと}はどこにいましたか。', ['家{いえ}', '映画館{えいがかん}', '学校{がっこう}', '店{みせ}'], '« 家で音楽を聞きました ».'],
    ] },
  },
  // ——— 4 ———
  {
    t: 'Aller, venir, se déplacer', g: 'に・へ · で · から・まで · と',
    intro: 'Les particules indiquent le rôle de chaque mot. Avec les verbes de déplacement (行きます, 来ます, 帰ります), に ou へ marquent la destination. で indique le lieu d’une action ou le moyen. から et まで donnent le point de départ et le point d’arrivée.',
    gram: [
      ['lieu + に/へ + 行きます・来ます・帰ります', '明日{あした} 東京{とうきょう}へ 行{い}きます。', 'aller / venir / rentrer à', 'に et へ (prononcé « e ») marquent la destination. Avec ces verbes, les deux conviennent ; へ insiste un peu plus sur la direction. 帰ります = rentrer chez soi ou dans son pays.', [
        ['明日{あした}|東京{とうきょう}へ|行{い}きます。', 'Demain, je vais à Tokyo.'],
        ['友達{ともだち}が|うちに|来{き}ました。', 'Un ami est venu chez moi.'],
        ['七時{しちじ}に|うちへ|帰{かえ}ります。', 'Je rentre à la maison à 7 heures.'],
      ]],
      ['lieu / moyen + で', '電車{でんしゃ}で 会社{かいしゃ}へ 行{い}きます。', 'lieu de l’action ; moyen', 'で indique où se déroule une action (図書館で勉強します : j’étudie à la bibliothèque) ou par quel moyen (バスで : en bus). À pied se dit 歩いて, sans で.', [
        ['電車{でんしゃ}で|会社{かいしゃ}へ|行{い}きます。', 'Je vais au bureau en train.'],
        ['駅{えき}の|前{まえ}で|友達{ともだち}に|会{あ}いました。', 'J’ai retrouvé un ami devant la gare.'],
        ['図書館{としょかん}で|勉強{べんきょう}します。', 'J’étudie à la bibliothèque.'],
      ]],
      ['A から B まで ・ personne + と', 'うちから 駅{えき}まで 歩{ある}きます。', 'de A à B ; avec quelqu’un', 'から marque le départ, まで la limite, dans l’espace comme dans le temps. と après une personne veut dire « avec » : 友達と行きます. Seul (sans personne) se dit 一人で.', [
        ['うちから|駅{えき}まで|歩{ある}きます。', 'Je marche de chez moi jusqu’à la gare.'],
        ['大阪{おおさか}から|新幹線{しんかんせん}で|来{き}ました。', 'Je suis venu d’Osaka en shinkansen.'],
        ['週末{しゅうまつ}|友達{ともだち}と|京都{きょうと}へ|行{い}きました。', 'Ce week-end, je suis allé à Kyoto avec un ami.'],
      ]],
    ],
    voc: [['行く', 'いく', 'aller'], ['来る', 'くる', 'venir'], ['帰る', 'かえる', 'rentrer (chez soi)'], ['駅', 'えき', 'gare'], ['電車', 'でんしゃ', 'train'], ['車', 'くるま', 'voiture'], ['道', 'みち', 'chemin, rue'], ['出口', 'でぐち', 'sortie']],
    kan: [['行', 'aller', 'コウ・ギョウ', 'い-く', '行{い}く・旅行{りょこう}'], ['来', 'venir', 'ライ', 'く-る', '来{く}る・来週{らいしゅう}'], ['出', 'sortir', 'シュツ', 'で-る・だ-す', '出口{でぐち}・出{で}る'], ['入', 'entrer', 'ニュウ', 'はい-る・い-れる', '入口{いりぐち}・入{はい}る'], ['駅', 'gare', 'エキ', '—', '駅{えき}・駅員{えきいん}'], ['電', 'électricité', 'デン', '—', '電車{でんしゃ}・電話{でんわ}'], ['車', 'véhicule', 'シャ', 'くるま', '車{くるま}・電車{でんしゃ}'], ['道', 'chemin', 'ドウ', 'みち', '道{みち}・水道{すいどう}']],
    quiz: [
      ['「バス＿＿学校{がっこう}へ行{い}きます。」に入{はい}るのはどれですか。', ['で', 'に', 'を', 'から'], 'Le moyen de transport prend で.'],
      ['「九時{くじ}＿＿五時{ごじ}まで働{はたら}きます。」に入{はい}るのはどれですか。', ['から', 'まで', 'へ', 'と'], 'から … まで : de 9 h à 17 h.'],
      ['「図書館{としょかん}＿＿本{ほん}を読{よ}みます。」に入{はい}るのはどれですか。', ['で', 'に', 'へ', 'を'], 'Lieu où se fait l’action : で.'],
      ['「友達{ともだち}＿＿映画{えいが}を見{み}ました。」(avec un ami) に入{はい}るのはどれですか。', ['と', 'で', 'を', 'へ'], 'と après une personne = « avec ».'],
      ['「入口{いりぐち}」の意味{いみ}はどれですか。', ['entrée', 'sortie', 'gare', 'chemin'], '入 (entrer) + 口 (ouverture) = entrée ; la sortie est 出口.'],
    ],
    lect: { title: '会社{かいしゃ}までの道{みち}', paras: ['わたしは毎朝{まいあさ}七時{しちじ}半{はん}にうちを出{で}ます。', 'うちから駅{えき}まで歩{ある}きます。十分{じっぷん}ぐらいです。', '駅{えき}から電車{でんしゃ}で会社{かいしゃ}へ行{い}きます。電車{でんしゃ}は二十分{にじゅっぷん}です。', '金曜日{きんようび}は同僚{どうりょう}と駅{えき}の前{まえ}の店{みせ}で晩{ばん}ご飯{はん}を食{た}べます。それから、うちへ帰{かえ}ります。'], qs: [
      ['この人{ひと}はうちから駅{えき}まで何{なに}で行{い}きますか。', ['歩{ある}いて', '電車{でんしゃ}で', 'バスで', '車{くるま}で'], '« うちから駅まで歩きます ».'],
      ['会社{かいしゃ}まで電車{でんしゃ}で何分{なんぷん}ですか。', ['二十分{にじゅっぷん}', '十分{じっぷん}', '三十分{さんじゅっぷん}', '七分{ななふん}'], '« 電車は二十分です ».'],
      ['金曜日{きんようび}、この人{ひと}はだれと晩{ばん}ご飯{はん}を食{た}べますか。', ['同僚{どうりょう}', '家族{かぞく}', '一人{ひとり}で', '先生{せんせい}'], '« 同僚と駅の前の店で晩ご飯を食べます ».'],
    ] },
    ecoute: { title: 'どうやって来{き}ましたか', lines: [['F', '今日{きょう}は何{なん}で来{き}ましたか。'], ['M', 'いつもは自転車{じてんしゃ}ですが、今日{きょう}は雨{あめ}ですから、バスで来{き}ました。'], ['F', 'うちからここまでどのぐらいですか。'], ['M', 'バスで十五分{じゅうごふん}ぐらいです。']], qs: [
      ['男{おとこ}の人{ひと}は今日{きょう}何{なに}で来{き}ましたか。', ['バス', '自転車{じてんしゃ}', '電車{でんしゃ}', '歩{ある}いて'], '« 今日は雨ですから、バスで来ました ».'],
      ['うちからここまでどのぐらいかかりますか。', ['十五分{じゅうごふん}ぐらい', '五分{ごふん}ぐらい', '五十分{ごじゅっぷん}ぐらい', '一時間{いちじかん}ぐらい'], '« バスで十五分ぐらいです ».'],
    ] },
  },
  // ——— 5 ———
  {
    t: 'Dire l’heure et le moment', g: '〜時〜分 · 時間 + に · 毎〜 · 前・後',
    intro: 'Pour situer une action dans le temps, on ajoute に après une heure ou une date précise : 七時に起きます. Les mots relatifs comme 今日, 明日, 毎朝 se passent de に. Vous apprenez aussi à lire l’heure, avec quelques lectures particulières (四時 = よじ, 九時 = くじ).',
    gram: [
      ['〜時〜分 ・ 半', '今{いま} 三時{さんじ}半{はん}です。', 'l’heure', '時 (じ) = heure, 分 (ふん / ぷん) = minute, 半 (はん) = et demie. Lectures à retenir : 四時 (よじ), 七時 (しちじ), 九時 (くじ) ; 一分 (いっぷん), 三分 (さんぷん), 十分 (じっぷん / じゅっぷん). 午前 = le matin (avant midi), 午後 = l’après-midi.', [
        ['今{いま}|三時{さんじ}半{はん}です。', 'Il est 3 heures et demie.'],
        ['すみません、|今{いま}|何時{なんじ}ですか。', 'Excusez-moi, quelle heure est-il ?'],
        ['授業{じゅぎょう}は|午後{ごご}|四時{よじ}十分{じっぷん}に|終{お}わります。', 'Le cours finit à 16 h 10.'],
      ]],
      ['moment précis + に', '毎朝{まいあさ} 六時{ろくじ}に 起{お}きます。', 'à (heure, date)', 'に suit les heures, les dates et les jours de la semaine (日曜日に). Il ne s’emploie pas avec les mots relatifs au moment où l’on parle : 今日, 明日, 昨日, 毎日, 来週… Avec 何時に…か, on demande « à quelle heure ? ».', [
        ['毎朝{まいあさ}|六時{ろくじ}に|起{お}きます。', 'Je me lève à 6 heures tous les matins.'],
        ['日曜日{にちようび}に|買{か}い物{もの}を|します。', 'Je fais les courses le dimanche.'],
        ['昨日{きのう}は|何時{なんじ}に|寝{ね}ましたか。', 'À quelle heure vous êtes-vous couché hier ?'],
      ]],
      ['〜の前に ・ 〜の後で', '晩{ばん}ご飯{はん}の 後{あと}で 勉強{べんきょう}します。', 'avant …, après …', 'Après un nom d’action : 食事の前に (avant le repas), 授業の後で (après le cours). 前 et 後 viennent après le nom relié par の. 〜ごろ ajouté à une heure veut dire « vers » : 七時ごろ.', [
        ['晩{ばん}ご飯{はん}の|後{あと}で|勉強{べんきょう}します。', 'J’étudie après le dîner.'],
        ['授業{じゅぎょう}の|前{まえ}に|コーヒーを|飲{の}みます。', 'Je bois un café avant le cours.'],
        ['夜{よる}|十一時{じゅういちじ}ごろ|寝{ね}ます。', 'Je me couche vers 23 heures.'],
      ]],
    ],
    voc: [['今', 'いま', 'maintenant'], ['午前', 'ごぜん', 'matin (avant midi), a.m.'], ['午後', 'ごご', 'après-midi, p.m.'], ['毎日', 'まいにち', 'tous les jours'], ['毎朝', 'まいあさ', 'tous les matins'], ['起きる', 'おきる', 'se lever, se réveiller'], ['寝る', 'ねる', 'se coucher, dormir'], ['休み', 'やすみ', 'repos, congé']],
    kan: [['時', 'heure, temps', 'ジ', 'とき', '三時{さんじ}・時{とき}'], ['分', 'minute ; partager', 'フン・ブン', 'わ-かる・わ-ける', '五分{ごふん}・分{わ}かる'], ['半', 'moitié', 'ハン', 'なか-ば', '半分{はんぶん}・三時{さんじ}半{はん}'], ['午', 'midi', 'ゴ', '—', '午前{ごぜん}・午後{ごご}'], ['前', 'avant, devant', 'ゼン', 'まえ', '午前{ごぜん}・前{まえ}'], ['後', 'après, derrière', 'ゴ・コウ', 'あと・うし-ろ', '午後{ごご}・後{うし}ろ'], ['今', 'maintenant', 'コン', 'いま', '今{いま}・今週{こんしゅう}'], ['毎', 'chaque', 'マイ', '—', '毎日{まいにち}・毎朝{まいあさ}']],
    quiz: [
      ['「四時{よじ}」の読{よ}み方{かた}はどれですか。', ['よじ', 'しじ', 'よんじ', 'よっじ'], 'Lecture particulière : 四時 = よじ.'],
      ['「明日{あした}＿＿東京{とうきょう}へ行{い}きます。」に入{はい}るのはどれですか。', ['何{なに}も入{い}れない', 'に', 'で', 'を'], 'Les mots relatifs (明日, 今日, 毎日…) ne prennent pas に.'],
      ['「七時{しちじ}＿＿起{お}きます。」に入{はい}るのはどれですか。', ['に', 'で', 'を', 'は'], 'Heure précise + に.'],
      ['「授業{じゅぎょう}の＿＿に宿題{しゅくだい}をします。」(avant le cours)', ['前{まえ}', '後{あと}', '中{なか}', '時{じ}'], '〜の前に = avant ….'],
      ['「十分{じっぷん}」の意味{いみ}はどれですか。', ['10 minutes', '10 heures', 'la moitié', 'une minute'], '分 = minute ; 十分 se lit じっぷん (ou じゅっぷん).'],
    ],
    lect: { title: '日曜日{にちようび}の予定{よてい}', paras: ['今度{こんど}の日曜日{にちようび}、わたしは午前{ごぜん}九時{くじ}に起{お}きます。', '十時{じゅうじ}半{はん}に駅{えき}で友達{ともだち}に会{あ}います。昼{ひる}ご飯{はん}の前{まえ}に、いっしょに美術館{びじゅつかん}へ行{い}きます。', '昼{ひる}ご飯{はん}の後{あと}で、公園{こうえん}を散歩{さんぽ}します。', '午後{ごご}五時{ごじ}ごろうちへ帰{かえ}ります。'], qs: [
      ['何時{なんじ}に友達{ともだち}に会{あ}いますか。', ['十時{じゅうじ}半{はん}', '九時{くじ}', '五時{ごじ}', '十二時{じゅうにじ}'], '« 十時半に駅で友達に会います ».'],
      ['昼{ひる}ご飯{はん}の前{まえ}に何{なに}をしますか。', ['美術館{びじゅつかん}へ行{い}きます', '公園{こうえん}を散歩{さんぽ}します', 'うちへ帰{かえ}ります', '寝{ね}ます'], '« 昼ご飯の前に、いっしょに美術館へ行きます ».'],
      ['うちへ帰{かえ}るのは何時{なんじ}ごろですか。', ['午後{ごご}五時{ごじ}ごろ', '午前{ごぜん}九時{くじ}ごろ', '午後{ごご}九時{くじ}ごろ', '十時{じゅうじ}半{はん}ごろ'], '« 午後五時ごろうちへ帰ります ».'],
    ] },
    ecoute: { title: '何時{なんじ}からですか', lines: [['M', 'すみません、図書館{としょかん}は何時{なんじ}からですか。'], ['F', '午前{ごぜん}九時{くじ}からです。'], ['M', '何時{なんじ}までですか。'], ['F', '午後{ごご}八時{はちじ}までです。でも、月曜日{げつようび}は休{やす}みです。']], qs: [
      ['図書館{としょかん}は何時{なんじ}に終{お}わりますか。', ['午後{ごご}八時{はちじ}', '午前{ごぜん}九時{くじ}', '午後{ごご}九時{くじ}', '午後{ごご}四時{よじ}'], '« 午後八時までです ».'],
      ['図書館{としょかん}が休{やす}みなのは何曜日{なんようび}ですか。', ['月曜日{げつようび}', '日曜日{にちようび}', '土曜日{どようび}', '金曜日{きんようび}'], '« 月曜日は休みです ».'],
    ] },
  },
  // ——— 6 ———
  {
    t: 'Il y a, se trouver', g: 'あります・います · に · 上・下・中・前・後ろ',
    intro: 'Deux verbes pour « il y a » : あります pour les choses et les plantes, います pour les êtres qui bougent (personnes, animaux). Le lieu se marque avec に. Vous apprenez à situer précisément un objet : sur, sous, dans, devant, derrière, à côté.',
    gram: [
      ['lieu に chose が あります ・ être が います', '机{つくえ}の 上{うえ}に 本{ほん}が あります。', 'il y a (choses / êtres animés)', 'Pour dire ce qu’il y a dans un lieu : 「lieu に N が あります / います」. が présente ce qu’on découvre. あります : objets, plantes, événements. います : personnes, animaux. Négation : ありません / いません.', [
        ['机{つくえ}の|上{うえ}に|本{ほん}が|あります。', 'Il y a un livre sur le bureau.'],
        ['公園{こうえん}に|子{こ}どもが|います。', 'Il y a des enfants dans le parc.'],
        ['冷蔵庫{れいぞうこ}に|何{なに}も|ありません。', 'Il n’y a rien dans le réfrigérateur.'],
      ]],
      ['N は lieu に あります・います', '猫{ねこ}は いすの 下{した}に います。', 'N se trouve à …', 'Quand on parle d’une chose déjà connue et qu’on dit où elle est, elle devient le thème avec は : 「N は lieu に あります」. On peut aussi dire, plus simplement, 「N は lieu です」.', [
        ['猫{ねこ}は|いすの|下{した}に|います。', 'Le chat est sous la chaise.'],
        ['かぎは|かばんの|中{なか}に|あります。', 'Les clés sont dans le sac.'],
        ['田中{たなか}さんは|今{いま}|会議室{かいぎしつ}です。', 'M. Tanaka est en ce moment dans la salle de réunion.'],
      ]],
      ['A の 上・下・中・外・前・後ろ・横・右・左', '銀行{ぎんこう}の 右{みぎ}に 郵便局{ゆうびんきょく}が あります。', 'positions', 'Le repère vient d’abord, puis の, puis le mot de position : 箱の中 (dans la boîte), 駅の前 (devant la gare). 右 = droite, 左 = gauche, 横 / となり = à côté, 外 = dehors.', [
        ['銀行{ぎんこう}の|右{みぎ}に|郵便局{ゆうびんきょく}が|あります。', 'Il y a une poste à droite de la banque.'],
        ['ドアの|外{そと}に|だれか|います。', 'Il y a quelqu’un dehors, de l’autre côté de la porte.'],
        ['駅{えき}の|左{ひだり}に|大{おお}きい|スーパーが|あります。', 'Il y a un grand supermarché à gauche de la gare.'],
      ]],
    ],
    voc: [['上', 'うえ', 'dessus, en haut'], ['下', 'した', 'dessous, en bas'], ['中', 'なか', 'dedans, intérieur'], ['外', 'そと', 'dehors, extérieur'], ['右', 'みぎ', 'droite'], ['左', 'ひだり', 'gauche'], ['机', 'つくえ', 'bureau (meuble)'], ['部屋', 'へや', 'pièce, chambre']],
    kan: [['上', 'dessus, monter', 'ジョウ', 'うえ・あ-がる', '上{うえ}・上手{じょうず}'], ['下', 'dessous, descendre', 'カ・ゲ', 'した・さ-がる', '下{した}・地下鉄{ちかてつ}'], ['中', 'milieu, intérieur', 'チュウ', 'なか', '中{なか}・中国{ちゅうごく}'], ['外', 'extérieur', 'ガイ', 'そと', '外{そと}・外国{がいこく}'], ['右', 'droite', 'ウ・ユウ', 'みぎ', '右{みぎ}・右手{みぎて}'], ['左', 'gauche', 'サ', 'ひだり', '左{ひだり}・左手{ひだりて}']],
    quiz: [
      ['「庭{にわ}に犬{いぬ}が＿＿。」に入{はい}るのはどれですか。', ['います', 'あります', 'です', 'ます'], 'Un animal : います.'],
      ['「机{つくえ}の上{うえ}にパソコンが＿＿。」', ['あります', 'います', 'いきます', 'します'], 'Un objet : あります.'],
      ['「かぎはかばんの＿＿にあります。」(dans le sac)', ['中{なか}', '上{うえ}', '外{そと}', '前{まえ}'], '中 = dedans.'],
      ['「部屋{へや}にだれ＿＿いますか。」(Y a-t-il quelqu’un ?)', ['か', 'が', 'を', 'で'], 'だれか = quelqu’un ; だれが = qui (question ouverte).'],
      ['「外国{がいこく}」の意味{いみ}はどれですか。', ['pays étranger', 'à l’extérieur de la maison', 'pays natal', 'capitale'], '外 (extérieur) + 国 (pays).'],
    ],
    lect: { title: 'わたしの部屋{へや}', paras: ['わたしの部屋{へや}は小{ちい}さいですが、明{あか}るいです。', '窓{まど}の前{まえ}に机{つくえ}があります。机{つくえ}の上{うえ}にパソコンと辞書{じしょ}があります。', '机{つくえ}の右{みぎ}にベッドがあります。ベッドの下{した}に箱{はこ}があります。箱{はこ}の中{なか}に古{ふる}い写真{しゃしん}があります。', '今{いま}、ベッドの上{うえ}に猫{ねこ}がいます。'], qs: [
      ['机{つくえ}はどこにありますか。', ['窓{まど}の前{まえ}', 'ベッドの下{した}', 'ドアの横{よこ}', '部屋{へや}の外{そと}'], '« 窓の前に机があります ».'],
      ['箱{はこ}の中{なか}に何{なに}がありますか。', ['古{ふる}い写真{しゃしん}', '辞書{じしょ}', 'パソコン', '猫{ねこ}'], '« 箱の中に古い写真があります ».'],
      ['猫{ねこ}は今{いま}どこにいますか。', ['ベッドの上{うえ}', '机{つくえ}の上{うえ}', '箱{はこ}の中{なか}', 'ベッドの下{した}'], '« 今、ベッドの上に猫がいます ».'],
    ] },
    ecoute: { title: 'めがねはどこ？', lines: [['M', 'あれ、ぼくのめがねがない。'], ['F', 'テーブルの上{うえ}にありませんか。'], ['M', 'ありません。'], ['F', 'あ、ソファの下{した}にありますよ。']], qs: [
      ['男{おとこ}の人{ひと}は何{なに}を探{さが}していますか。', ['めがね', 'かぎ', '財布{さいふ}', '本{ほん}'], '« ぼくのめがねがない ».'],
      ['それはどこにありましたか。', ['ソファの下{した}', 'テーブルの上{うえ}', 'かばんの中{なか}', 'ソファの上{うえ}'], '« ソファの下にありますよ ».'],
    ] },
  },
  // ——— 7 ———
  {
    t: 'Décrire avec les adjectifs en い', g: '〜い · 〜くない · 〜かった · 〜くなかった',
    intro: 'Les adjectifs en い se terminent tous par い (大きい, 新しい) et se conjuguent comme des verbes : ils ont un négatif et un passé. Ils se placent directement devant le nom (高い山) ou en fin de phrase avec です.',
    gram: [
      ['adj. い + nom ・ adj. い + です', 'これは 新{あたら}しい 車{くるま}です。', 'qualifier, décrire', 'Devant un nom, l’adjectif reste tel quel : 古い町 (une vieille ville). En fin de phrase, on ajoute です pour la politesse : この本は高いです. です ne change jamais ; c’est l’adjectif qui se conjugue.', [
        ['これは|新{あたら}しい|車{くるま}です。', 'C’est une voiture neuve.'],
        ['この|かばんは|安{やす}いです。', 'Ce sac est bon marché.'],
        ['富士山{ふじさん}は|高{たか}い|山{やま}です。', 'Le mont Fuji est une haute montagne.'],
      ]],
      ['〜くないです ・ 〜かったです ・ 〜くなかったです', '昨日{きのう}は 寒{さむ}かったです。', 'négatif et passé', 'Négatif : い → くない (高い → 高くないです). Passé : い → かった (高かったです). Passé négatif : い → くなかった. Exception : いい (bon) se conjugue à partir de よい : よくない, よかった.', [
        ['昨日{きのう}は|寒{さむ}かったです。', 'Il faisait froid hier.'],
        ['この|部屋{へや}は|広{ひろ}くないです。', 'Cette pièce n’est pas grande.'],
        ['テストは|難{むずか}しくなかったです。', 'L’examen n’était pas difficile.'],
      ]],
      ['あまり 〜ない ・ とても ・ どう', '映画{えいが}は どうでしたか。', 'degré ; demander l’impression', 'とても = très. あまり + négatif = pas très : あまり高くないです. どうですか demande l’avis (comment est-ce ?), どうでしたか au passé. どんな + nom demande le genre : どんな町ですか. Pour relier deux adjectifs : い → くて (広くて明るい部屋, une pièce grande et claire) ; avec un adjectif en な, on emploie で (静かできれいな町).', [
        ['映画{えいが}は|どうでしたか。', 'Comment était le film ?'],
        ['とても|おもしろかったです。', 'C’était très intéressant.'],
        ['この|店{みせ}の|料理{りょうり}は|あまり|おいしくないです。', 'La cuisine de ce restaurant n’est pas très bonne.'],
      ]],
    ],
    voc: [['大きい', 'おおきい', 'grand'], ['小さい', 'ちいさい', 'petit'], ['高い', 'たかい', 'haut ; cher'], ['安い', 'やすい', 'bon marché'], ['新しい', 'あたらしい', 'nouveau, neuf'], ['古い', 'ふるい', 'vieux, ancien (choses)'], ['長い', 'ながい', 'long'], ['白い', 'しろい', 'blanc']],
    kan: [['大', 'grand', 'ダイ・タイ', 'おお-きい', '大{おお}きい・大学{だいがく}'], ['小', 'petit', 'ショウ', 'ちい-さい・こ', '小{ちい}さい・小学校{しょうがっこう}'], ['高', 'haut, cher', 'コウ', 'たか-い', '高{たか}い・高校{こうこう}'], ['安', 'tranquille, bon marché', 'アン', 'やす-い', '安{やす}い・安心{あんしん}'], ['新', 'nouveau', 'シン', 'あたら-しい', '新{あたら}しい・新聞{しんぶん}'], ['古', 'ancien', 'コ', 'ふる-い', '古{ふる}い・中古{ちゅうこ}'], ['長', 'long ; chef', 'チョウ', 'なが-い', '長{なが}い・社長{しゃちょう}'], ['白', 'blanc', 'ハク', 'しろ・しろ-い', '白{しろ}い・白紙{はくし}']],
    quiz: [
      ['「高{たか}い」の否定{ひてい}はどれですか。', ['高{たか}くないです', '高{たか}いじゃありません', '高{たか}いないです', '高{たか}かないです'], 'い → くない.'],
      ['「おもしろい」の過去{かこ}はどれですか。', ['おもしろかったです', 'おもしろいでした', 'おもしろくでした', 'おもしろだったです'], 'い → かった ; です ne se met pas au passé.'],
      ['「いい」の過去{かこ}はどれですか。', ['よかったです', 'いかったです', 'いいでした', 'よいでした'], 'いい se conjugue à partir de よい : よかった.'],
      ['「この本{ほん}は＿＿高{たか}くないです。」(pas très cher)', ['あまり', 'とても', 'もっと', 'すぐ'], 'あまり + négatif = pas très.'],
      ['「新聞{しんぶん}」の「新{しん}」の意味{いみ}はどれですか。', ['nouveau', 'vieux', 'haut', 'long'], '新 = nouveau ; 新聞 = journal (« nouvelles entendues »).'],
    ],
    lect: { title: '新{あたら}しいアパート', paras: ['先月{せんげつ}、新{あたら}しいアパートに引{ひ}っ越{こ}しました。', '前{まえ}のアパートは駅{えき}から遠{とお}かったです。部屋{へや}も狭{せま}かったです。', '今{いま}のアパートは駅{えき}から近{ちか}いです。部屋{へや}は広{ひろ}くて、明{あか}るいです。', 'でも、家賃{やちん}はあまり安{やす}くないです。'], qs: [
      ['前{まえ}のアパートはどうでしたか。', ['駅{えき}から遠{とお}くて、狭{せま}かった', '駅{えき}から近{ちか}くて、広{ひろ}かった', '安{やす}くて、明{あか}るかった', '新{あたら}しくて、広{ひろ}かった'], '« 駅から遠かったです。部屋も狭かったです ».'],
      ['今{いま}のアパートについて正{ただ}しいのはどれですか。', ['部屋{へや}が広{ひろ}い', '駅{えき}から遠{とお}い', '家賃{やちん}がとても安{やす}い', '部屋{へや}が暗{くら}い'], '« 部屋は広くて、明るいです ».'],
      ['今{いま}のアパートのよくない点{てん}は何{なん}ですか。', ['家賃{やちん}', '部屋{へや}の広{ひろ}さ', '駅{えき}からの距離{きょり}', '明{あか}るさ'], '« 家賃はあまり安くないです ».'],
    ] },
    ecoute: { title: '旅行{りょこう}はどうでしたか', lines: [['F', '京都{きょうと}の旅行{りょこう}はどうでしたか。'], ['M', 'とても楽{たの}しかったです。お寺{てら}がきれいでした。'], ['F', '天気{てんき}はどうでしたか。'], ['M', 'あまりよくなかったです。少{すこ}し寒{さむ}かったです。']], qs: [
      ['旅行{りょこう}はどうでしたか。', ['楽{たの}しかった', 'つまらなかった', '疲{つか}れた', '高{たか}かった'], '« とても楽しかったです ».'],
      ['京都{きょうと}の天気{てんき}はどうでしたか。', ['あまりよくなかった', 'とてもよかった', '暑{あつ}かった', '雨{あめ}がたくさん降{ふ}った'], '« あまりよくなかったです。少し寒かったです ».'],
    ] },
  },
  // ——— 8 ———
  {
    t: 'Décrire avec les adjectifs en な', g: '〜な + nom · 〜です · 〜じゃありません · 〜でした · A は B が',
    intro: 'Les adjectifs en な (静か, 元気, 有名) se comportent comme des noms : devant un nom, ils prennent な (静かな町) ; en fin de phrase, ils se conjuguent avec です. Vous apprenez aussi la tournure 「A は B が adj.」 pour décrire un trait : この町は山が多いです.',
    gram: [
      ['adj. な + な + nom ・ adj. な + です', 'ここは 静{しず}かな 町{まち}です。', 'qualifier avec un adjectif en な', 'Devant un nom, on ajoute な : 有名な人 (une personne célèbre). En fin de phrase, on emploie です sans な : この町は静かです. Attention : きれい et 嫌い finissent par い mais sont des adjectifs en な.', [
        ['ここは|静{しず}かな|町{まち}です。', 'C’est une ville calme.'],
        ['この|公園{こうえん}は|きれいです。', 'Ce parc est joli.'],
        ['京都{きょうと}は|有名{ゆうめい}な|町{まち}です。', 'Kyoto est une ville célèbre.'],
      ]],
      ['〜じゃありません ・ 〜でした ・ 〜じゃありませんでした', '昨日{きのう}は 暇{ひま}じゃありませんでした。', 'négatif et passé', 'Les adjectifs en な se conjuguent comme les noms : 静かです → 静かじゃありません (négatif), 静かでした (passé), 静かじゃありませんでした (passé négatif).', [
        ['昨日{きのう}は|暇{ひま}じゃありませんでした。', 'Hier, je n’étais pas libre.'],
        ['子{こ}どもの|とき、|この|川{かわ}は|きれいでした。', 'Quand j’étais enfant, cette rivière était propre.'],
        ['この|仕事{しごと}は|簡単{かんたん}じゃありません。', 'Ce travail n’est pas simple.'],
      ]],
      ['A は B が + adj. ・ そして ・ が (mais)', '東京{とうきょう}は 人{ひと}が 多{おお}いです。', 'décrire un trait ; relier deux phrases', '「A は B が adj.」 décrit A par un de ses traits : 東京は人が多いです (à Tokyo, il y a beaucoup de monde). そして ajoute une phrase (et puis) ; が entre deux phrases veut dire « mais » : 便利ですが、高いです.', [
        ['東京{とうきょう}は|人{ひと}が|多{おお}いです。', 'À Tokyo, il y a beaucoup de monde.'],
        ['この|町{まち}は|山{やま}が|きれいです。', 'Dans cette ville, les montagnes sont belles.'],
        ['北海道{ほっかいどう}は|雪{ゆき}が|多{おお}いですが、|夏{なつ}は|涼{すず}しいです。', 'À Hokkaidō, il neige beaucoup, mais l’été est frais.'],
      ]],
    ],
    voc: [['静か', 'しずか', 'calme, silencieux'], ['きれい', 'きれい', 'joli ; propre'], ['有名', 'ゆうめい', 'célèbre'], ['元気', 'げんき', 'en forme, plein d’énergie'], ['天気', 'てんき', 'temps (météo)'], ['雨', 'あめ', 'pluie'], ['山', 'やま', 'montagne'], ['川', 'かわ', 'rivière, fleuve']],
    kan: [['山', 'montagne', 'サン', 'やま', '山{やま}・富士山{ふじさん}'], ['川', 'rivière', 'セン', 'かわ', '川{かわ}・小川{おがわ}'], ['田', 'rizière', 'デン', 'た', '田{た}んぼ・田中{たなか}'], ['天', 'ciel', 'テン', 'あま', '天気{てんき}・天国{てんごく}'], ['気', 'esprit, énergie', 'キ', '—', '元気{げんき}・天気{てんき}'], ['雨', 'pluie', 'ウ', 'あめ', '雨{あめ}・大雨{おおあめ}'], ['東', 'est', 'トウ', 'ひがし', '東{ひがし}・東京{とうきょう}'], ['南', 'sud', 'ナン', 'みなみ', '南{みなみ}・南口{みなみぐち}'], ['北', 'nord', 'ホク', 'きた', '北{きた}・東北{とうほく}']],
    quiz: [
      ['「＿＿な町{まち}」に入{はい}るのはどれですか。', ['静{しず}か', '大{おお}きい', '新{あたら}しい', '高{たか}い'], 'Seul 静か est un adjectif en な ; les autres se placent directement devant le nom.'],
      ['「きれいです」の過去{かこ}はどれですか。', ['きれいでした', 'きれかったです', 'きれいかったです', 'きれくなかったです'], 'きれい est un adjectif en な : です → でした.'],
      ['「元気{げんき}です」の否定{ひてい}はどれですか。', ['元気{げんき}じゃありません', '元気{げんき}くないです', '元気{げんき}ないです', '元気{げんき}ではないでした'], 'Adjectif en な : じゃありません.'],
      ['「この町{まち}は山{やま}＿＿きれいです。」に入{はい}るのはどれですか。', ['が', 'を', 'で', 'へ'], 'A は B が adj. : B est le trait décrit.'],
      ['「東京{とうきょう}」の「東{とう}」の意味{いみ}はどれですか。', ['est', 'ouest', 'nord', 'sud'], '東 = est ; 東京 = « capitale de l’Est ».'],
    ],
    lect: { title: 'わたしの町{まち}', paras: ['わたしの町{まち}は東京{とうきょう}の北{きた}にあります。', '小{ちい}さい町{まち}ですが、とても静{しず}かです。そして、緑{みどり}が多{おお}いです。', '町{まち}の南{みなみ}に大{おお}きい川{かわ}があります。川{かわ}の水{みず}はきれいです。', '昔{むかし}、この町{まち}は田{た}んぼが多{おお}かったです。今{いま}は家{いえ}が多{おお}いです。'], qs: [
      ['この町{まち}はどこにありますか。', ['東京{とうきょう}の北{きた}', '東京{とうきょう}の南{みなみ}', '東京{とうきょう}の中{なか}', '川{かわ}の北{きた}'], '« 東京の北にあります ».'],
      ['この町{まち}はどんな町{まち}ですか。', ['小{ちい}さくて、静{しず}かな町{まち}', '大{おお}きくて、にぎやかな町{まち}', '古{ふる}くて、有名{ゆうめい}な町{まち}', '山{やま}が多{おお}い町{まち}'], '« 小さい町ですが、とても静かです ».'],
      ['昔{むかし}と今{いま}で何{なに}が変{か}わりましたか。', ['田{た}んぼが少{すく}なくなって、家{いえ}が多{おお}くなった', '川{かわ}がきれいになった', '緑{みどり}が少{すく}なくなった', '人{ひと}が少{すく}なくなった'], '« 昔、この町は田んぼが多かったです。今は家が多いです ».'],
    ] },
    ecoute: { title: 'どんな人{ひと}ですか', lines: [['F', '新{あたら}しい先生{せんせい}はどんな人{ひと}ですか。'], ['M', 'とても元気{げんき}な人{ひと}です。'], ['F', '厳{きび}しいですか。'], ['M', 'いいえ、厳{きび}しくないです。親切{しんせつ}ですよ。']], qs: [
      ['新{あたら}しい先生{せんせい}はどんな人{ひと}ですか。', ['元気{げんき}で、親切{しんせつ}な人{ひと}', '静{しず}かで、厳{きび}しい人{ひと}', '有名{ゆうめい}な人{ひと}', '元気{げんき}じゃない人{ひと}'], '« とても元気な人です » ; « 親切ですよ ».'],
      ['先生{せんせい}は厳{きび}しいですか。', ['厳{きび}しくない', 'とても厳{きび}しい', '少{すこ}し厳{きび}しい', 'わからない'], '« いいえ、厳しくないです ».'],
    ] },
  },
  // ——— 9 ———
  {
    t: 'Goûts, envies et souhaits', g: '好き・嫌い · 上手・下手 · 欲しい · 〜たい',
    intro: 'Pour parler de ce qu’on aime, de ce qu’on sait faire, de ce qu’on veut avoir et de ce qu’on veut faire, le japonais emploie が devant l’objet : 音楽が好きです, 車が欲しいです. La forme 〜たい se construit sur le radical du verbe en ます : 行きます → 行きたい.',
    gram: [
      ['N が 好き・嫌い・上手・下手 です', 'わたしは 音楽{おんがく}が 好{す}きです。', 'aimer, ne pas aimer, être doué', 'Ce sont des adjectifs en な : l’objet du goût ou du talent prend が. 大好き = adorer. Pour soi-même, on dit plutôt 得意 que 上手 ; 上手 sert surtout à complimenter les autres.', [
        ['わたしは|音楽{おんがく}が|好{す}きです。', 'J’aime la musique.'],
        ['父{ちち}は|料理{りょうり}が|上手{じょうず}です。', 'Mon père cuisine bien.'],
        ['どんな|スポーツが|好{す}きですか。', 'Quels sports aimez-vous ?'],
      ]],
      ['N が 欲しいです', '新{あたら}しい パソコンが 欲{ほ}しいです。', 'vouloir (avoir) quelque chose', '欲しい est un adjectif en い : il se conjugue (欲しくないです, 欲しかったです). Il exprime le désir de celui qui parle, ou pose une question à l’interlocuteur. Pour une autre personne, on emploie d’autres formes (vues au N4).', [
        ['新{あたら}しい|パソコンが|欲{ほ}しいです。', 'Je voudrais un nouvel ordinateur.'],
        ['今{いま}、|何{なに}が|いちばん|欲{ほ}しいですか。', 'Qu’est-ce que vous voulez le plus en ce moment ?'],
        ['子{こ}どもの|とき、|犬{いぬ}が|欲{ほ}しかったです。', 'Enfant, je voulais un chien.'],
      ]],
      ['V-ます → V-たいです', '日本{にほん}へ 行{い}きたいです。', 'vouloir faire', 'On retire ます et on ajoute たい : 飲みます → 飲みたい. 〜たい se conjugue comme un adjectif en い (〜たくないです, 〜たかったです). L’objet peut prendre を ou が : 水が／を飲みたいです.', [
        ['日本{にほん}へ|行{い}きたいです。', 'Je veux aller au Japon.'],
        ['今日{きょう}は|何{なに}も|食{た}べたくないです。', 'Aujourd’hui, je n’ai envie de rien manger.'],
        ['夏休{なつやす}みに|何{なに}を|したいですか。', 'Que voulez-vous faire pendant les vacances d’été ?'],
      ]],
    ],
    voc: [['好き', 'すき', 'aimer, apprécier'], ['嫌い', 'きらい', 'ne pas aimer, détester'], ['上手', 'じょうず', 'doué, habile'], ['下手', 'へた', 'maladroit, pas doué'], ['欲しい', 'ほしい', 'vouloir (avoir)'], ['父', 'ちち', '(mon) père'], ['母', 'はは', '(ma) mère'], ['子ども', 'こども', 'enfant']],
    kan: [['父', 'père', 'フ', 'ちち', '父{ちち}・お父{とう}さん'], ['母', 'mère', 'ボ', 'はは', '母{はは}・お母{かあ}さん'], ['男', 'homme', 'ダン・ナン', 'おとこ', '男{おとこ}の人{ひと}・男性{だんせい}'], ['女', 'femme', 'ジョ・ニョ', 'おんな', '女{おんな}の人{ひと}・女性{じょせい}'], ['子', 'enfant', 'シ', 'こ', '子{こ}ども・女子{じょし}'], ['友', 'ami', 'ユウ', 'とも', '友達{ともだち}・友人{ゆうじん}']],
    quiz: [
      ['「わたしは犬{いぬ}＿＿好{す}きです。」に入{はい}るのはどれですか。', ['が', 'を', 'に', 'で'], 'L’objet de 好き prend が.'],
      ['「行{い}きます」を「〜たい」の形{かたち}にするとどれですか。', ['行{い}きたい', '行{い}くたい', '行{い}ったい', '行{い}かたい'], 'Radical en ます (行き) + たい.'],
      ['「食{た}べたい」の否定{ひてい}はどれですか。', ['食{た}べたくないです', '食{た}べたいじゃありません', '食{た}べないたいです', '食{た}べたくありませんでした'], '〜たい se conjugue comme un adjectif en い : たくない.'],
      ['「新{あたら}しい車{くるま}が＿＿です。」(je voudrais une nouvelle voiture)', ['欲{ほ}しい', '好{す}き', '上手{じょうず}', 'したい'], '欲しい = vouloir avoir une chose.'],
      ['「お母{かあ}さん」の読{よ}み方{かた}はどれですか。', ['おかあさん', 'おははさん', 'おぼさん', 'おかさん'], 'Lecture particulière : お母さん = おかあさん.'],
    ],
    lect: { title: 'わたしの家族{かぞく}', paras: ['わたしの家族{かぞく}は四人{よにん}です。父{ちち}と母{はは}と弟{おとうと}とわたしです。', '父{ちち}は料理{りょうり}が上手{じょうず}です。日曜日{にちようび}はいつも父{ちち}が晩{ばん}ご飯{はん}を作{つく}ります。', '母{はは}は本{ほん}が大好{だいす}きです。家{いえ}に本{ほん}がたくさんあります。', '弟{おとうと}はサッカーが好{す}きですが、勉強{べんきょう}は嫌{きら}いです。弟{おとうと}は「将来{しょうらい}、サッカーの選手{せんしゅ}になりたいです」と言{い}います。'], qs: [
      ['日曜日{にちようび}の晩{ばん}ご飯{はん}はだれが作{つく}りますか。', ['父{ちち}', '母{はは}', '弟{おとうと}', 'わたし'], '« 日曜日はいつも父が晩ご飯を作ります ».'],
      ['お母{かあ}さんは何{なに}が好{す}きですか。', ['本{ほん}', '料理{りょうり}', 'サッカー', '勉強{べんきょう}'], '« 母は本が大好きです ».'],
      ['弟{おとうと}さんについて正{ただ}しいのはどれですか。', ['サッカー選手{せんしゅ}になりたいと言{い}います', '勉強{べんきょう}が好{す}きです', '料理{りょうり}が上手{じょうず}です', '本{ほん}が大好{だいす}きです'], '« 弟は「将来、サッカーの選手になりたいです」と言います ». Le souhait d’une autre personne se rapporte avec 〜と言います.'],
    ] },
    ecoute: { title: '何{なに}が欲{ほ}しい？', lines: [['M', '誕生日{たんじょうび}に何{なに}が欲{ほ}しいですか。'], ['F', 'うーん、新{あたら}しいかばんが欲{ほ}しいです。'], ['M', 'どんなかばんですか。'], ['F', '小{ちい}さくて、軽{かる}いかばんがいいです。']], qs: [
      ['女{おんな}の人{ひと}は誕生日{たんじょうび}に何{なに}が欲{ほ}しいですか。', ['かばん', '時計{とけい}', '本{ほん}', '服{ふく}'], '« 新しいかばんが欲しいです ».'],
      ['どんなかばんがいいですか。', ['小{ちい}さくて、軽{かる}いかばん', '大{おお}きくて、軽{かる}いかばん', '小{ちい}さくて、安{やす}いかばん', '黒{くろ}くて、重{おも}いかばん'], '« 小さくて、軽いかばんがいいです ».'],
    ] },
  },
  // ——— 10 ———
  {
    t: 'Proposer et inviter', g: '〜ませんか · 〜ましょう · 〜ましょうか · 曜日',
    intro: 'Pour inviter quelqu’un, le japonais emploie une question à la forme négative : いっしょに行きませんか (vous ne viendriez pas ?). C’est plus poli qu’une question directe. 〜ましょう propose de faire ensemble, 〜ましょうか propose son aide. Vous apprenez aussi les jours de la semaine.',
    gram: [
      ['V-ませんか', 'いっしょに 映画{えいが}を 見{み}ませんか。', 'inviter', 'La forme négative interrogative laisse à l’autre la liberté de refuser : c’est la manière polie d’inviter. Pour accepter : いいですね ; pour refuser poliment, on ne dit pas « non » mais すみません、〜はちょっと…', [
        ['いっしょに|映画{えいが}を|見{み}ませんか。', 'Vous ne voudriez pas voir un film avec moi ?'],
        ['土曜日{どようび}に|テニスを|しませんか。', 'Ça vous dirait de jouer au tennis samedi ?'],
        ['すみません、|土曜日{どようび}は|ちょっと…。', 'Désolé, samedi, ce n’est pas possible…'],
      ]],
      ['V-ましょう', 'ちょっと 休{やす}みましょう。', 'faisons …', 'On remplace ます par ましょう : 行きましょう (allons-y). On l’emploie pour accepter une invitation (ええ、行きましょう) ou pour lancer une action commune.', [
        ['ちょっと|休{やす}みましょう。', 'Faisons une petite pause.'],
        ['ええ、|いっしょに|行{い}きましょう。', 'Oui, allons-y ensemble.'],
        ['駅{えき}で|十時{じゅうじ}に|会{あ}いましょう。', 'Retrouvons-nous à la gare à 10 heures.'],
      ]],
      ['V-ましょうか', '窓{まど}を 開{あ}けましょうか。', 'proposer son aide ; consulter', '〜ましょうか propose de faire quelque chose pour l’autre (je vous ouvre la fenêtre ?) ou demande son avis sur ce qu’on fera ensemble (où se retrouve-t-on ?).', [
        ['窓{まど}を|開{あ}けましょうか。', 'Voulez-vous que j’ouvre la fenêtre ?'],
        ['荷物{にもつ}を|持{も}ちましょうか。', 'Je porte vos bagages ?'],
        ['どこで|会{あ}いましょうか。', 'Où nous retrouvons-nous ?'],
      ]],
    ],
    voc: [['日曜日', 'にちようび', 'dimanche'], ['月曜日', 'げつようび', 'lundi'], ['火曜日', 'かようび', 'mardi'], ['水曜日', 'すいようび', 'mercredi'], ['木曜日', 'もくようび', 'jeudi'], ['金曜日', 'きんようび', 'vendredi'], ['土曜日', 'どようび', 'samedi'], ['来週', 'らいしゅう', 'la semaine prochaine']],
    kan: [['日', 'jour, soleil', 'ニチ・ジツ', 'ひ・か', '日曜日{にちようび}・毎日{まいにち}'], ['月', 'lune, mois', 'ゲツ・ガツ', 'つき', '月曜日{げつようび}・一月{いちがつ}'], ['火', 'feu', 'カ', 'ひ', '火曜日{かようび}・火{ひ}'], ['水', 'eau', 'スイ', 'みず', '水曜日{すいようび}・水{みず}'], ['木', 'arbre', 'モク・ボク', 'き', '木曜日{もくようび}・木{き}'], ['金', 'or, argent', 'キン', 'かね', '金曜日{きんようび}・お金{かね}'], ['土', 'terre', 'ド・ト', 'つち', '土曜日{どようび}・土{つち}'], ['曜', 'jour de la semaine', 'ヨウ', '—', '曜日{ようび}・日曜日{にちようび}'], ['週', 'semaine', 'シュウ', '—', '今週{こんしゅう}・来週{らいしゅう}'], ['年', 'année', 'ネン', 'とし', '今年{ことし}・来年{らいねん}'], ['休', 'se reposer', 'キュウ', 'やす-む', '休{やす}む・休日{きゅうじつ}']],
    quiz: [
      ['友達{ともだち}を映画{えいが}に誘{さそ}います。いちばん自然{しぜん}なのはどれですか。', ['いっしょに映画{えいが}を見{み}ませんか。', 'いっしょに映画{えいが}を見{み}ますか。', 'いっしょに映画{えいが}を見{み}ました。', 'いっしょに映画{えいが}を見{み}たいですか。'], 'L’invitation polie se fait avec 〜ませんか.'],
      ['「行{い}きませんか」に「はい」と答{こた}えます。正{ただ}しいのはどれですか。', ['ええ、行{い}きましょう。', 'ええ、行{い}きません。', 'いいえ、行{い}きましょう。', 'ええ、行{い}きましたか。'], 'On accepte avec 〜ましょう.'],
      ['重{おも}い荷物{にもつ}を持{も}っている人{ひと}に言{い}います。', ['持{も}ちましょうか。', '持{も}ちませんか。', '持{も}ちましたか。', '持{も}ちたいです。'], '〜ましょうか = proposer son aide.'],
      ['「火曜日{かようび}」は何曜日{なんようび}ですか。', ['mardi', 'mercredi', 'vendredi', 'dimanche'], '火 (feu) = mardi ; 水 (eau) = mercredi.'],
      ['「今年{ことし}」の読{よ}み方{かた}はどれですか。', ['ことし', 'こんねん', 'いまとし', 'こんとし'], 'Lecture particulière : 今年 = ことし.'],
    ],
    lect: { title: '花見{はなみ}のお知{し}らせ', paras: ['日本語{にほんご}クラスのみなさんへ', '来週{らいしゅう}の土曜日{どようび}、いっしょに花見{はなみ}をしませんか。', '午前{ごぜん}十一時{じゅういちじ}に駅{えき}の北口{きたぐち}で会{あ}いましょう。公園{こうえん}まで歩{ある}いて十分{じっぷん}です。', '飲{の}み物{もの}はわたしが買{か}います。みなさんは食{た}べ物{もの}を少{すこ}し持{も}ってきてください。雨{あめ}の日{ひ}は花見{はなみ}をしません。'], qs: [
      ['花見{はなみ}はいつですか。', ['来週{らいしゅう}の土曜日{どようび}', '今週{こんしゅう}の土曜日{どようび}', '来週{らいしゅう}の日曜日{にちようび}', '毎週{まいしゅう}土曜日{どようび}'], '« 来週の土曜日、いっしょに花見をしませんか ».'],
      ['どこで会{あ}いますか。', ['駅{えき}の北口{きたぐち}', '公園{こうえん}の入口{いりぐち}', '学校{がっこう}の前{まえ}', '駅{えき}の南口{みなみぐち}'], '« 駅の北口で会いましょう ».'],
      ['参加者{さんかしゃ}は何{なに}を持{も}っていきますか。', ['食{た}べ物{もの}', '飲{の}み物{もの}', '傘{かさ}', '何{なに}も持{も}っていきません'], '« みなさんは食べ物を少し持ってきてください ».'],
    ] },
    ecoute: { title: '日曜日{にちようび}は？', lines: [['M', '今度{こんど}の土曜日{どようび}、いっしょにテニスをしませんか。'], ['F', 'すみません、土曜日{どようび}はちょっと…。アルバイトがあります。'], ['M', 'じゃあ、日曜日{にちようび}はどうですか。'], ['F', '日曜日{にちようび}は大丈夫{だいじょうぶ}です。しましょう。']], qs: [
      ['女{おんな}の人{ひと}はどうして土曜日{どようび}はだめですか。', ['アルバイトがあるから', 'テニスが嫌{きら}いだから', '病気{びょうき}だから', '旅行{りょこう}に行{い}くから'], '« アルバイトがあります ».'],
      ['二人{ふたり}はいつテニスをしますか。', ['日曜日{にちようび}', '土曜日{どようび}', '金曜日{きんようび}', 'しません'], '« 日曜日は大丈夫です。しましょう ».'],
    ] },
  },
  // ——— 11 ———
  {
    t: 'Compter et payer', g: 'nombres · 〜つ · 〜人 · 〜本・〜枚・〜個 · いくら',
    intro: 'Le japonais compte avec des « classificateurs » qui changent selon la forme de l’objet : 〜枚 pour les choses plates, 〜本 pour les choses longues, 〜人 pour les personnes. Les nombres se placent après l’objet et sa particule : りんごを三つ買いました.',
    gram: [
      ['nombres ・ 百 ・ 千 ・ 万', 'これは 三千{さんぜん}五百円{ごひゃくえん}です。', 'compter jusqu’aux dizaines de milliers', '一 (いち) 二 (に) 三 (さん) 四 (よん / し) 五 (ご) 六 (ろく) 七 (なな / しち) 八 (はち) 九 (きゅう / く) 十 (じゅう). Les grands nombres se lisent par blocs : 百 (ひゃく), 千 (せん), 万 (まん = 10 000). Lectures à retenir : 三百 (さんびゃく), 六百 (ろっぴゃく), 八百 (はっぴゃく), 三千 (さんぜん), 八千 (はっせん).', [
        ['これは|三千{さんぜん}五百円{ごひゃくえん}です。', 'Cela fait 3 500 yens.'],
        ['この|かばんは|一万円{いちまんえん}です。', 'Ce sac coûte 10 000 yens.'],
        ['全部{ぜんぶ}で|いくらですか。', 'Combien cela fait-il en tout ?'],
      ]],
      ['〜つ ・ 〜人', 'りんごを 三{みっ}つ ください。', 'compter les objets et les personnes', 'Pour les petits objets sans forme particulière, on compte de 1 à 10 avec 〜つ : 一つ (ひとつ), 二つ (ふたつ), 三つ (みっつ)… Les personnes se comptent avec 〜人 : 一人 (ひとり), 二人 (ふたり), puis 三人 (さんにん)… Le nombre se place juste avant le verbe.', [
        ['りんごを|三{みっ}つ|ください。', 'Trois pommes, s’il vous plaît.'],
        ['教室{きょうしつ}に|学生{がくせい}が|五人{ごにん}|います。', 'Il y a cinq étudiants dans la salle.'],
        ['兄弟{きょうだい}は|何人{なんにん}ですか。', 'Combien de frères et sœurs avez-vous ?'],
      ]],
      ['〜本 ・ 〜枚 ・ 〜個 ・ 〜冊', 'ビールを 二本{にほん} 買{か}いました。', 'classificateurs selon la forme', '〜本 (ほん / ぼん / ぽん) : objets longs (bouteilles, crayons, parapluies). 〜枚 (まい) : objets plats (papier, tickets, chemises). 〜冊 (さつ) : livres, cahiers. 〜個 (こ) : petits objets ronds ou compacts. Lectures : 一本 (いっぽん), 三本 (さんぼん), 六本 (ろっぽん).', [
        ['ビールを|二本{にほん}|買{か}いました。', 'J’ai acheté deux bouteilles de bière.'],
        ['切手{きって}を|五枚{ごまい}|ください。', 'Cinq timbres, s’il vous plaît.'],
        ['鉛筆{えんぴつ}が|三本{さんぼん}|あります。', 'Il y a trois crayons.'],
      ]],
    ],
    voc: [['一つ', 'ひとつ', 'un (objet)'], ['二つ', 'ふたつ', 'deux (objets)'], ['一人', 'ひとり', 'une personne ; seul'], ['二人', 'ふたり', 'deux personnes'], ['百', 'ひゃく', 'cent'], ['千', 'せん', 'mille'], ['万', 'まん', 'dix mille'], ['円', 'えん', 'yen']],
    kan: [['一', 'un', 'イチ', 'ひと-つ', '一{ひと}つ・一月{いちがつ}'], ['二', 'deux', 'ニ', 'ふた-つ', '二{ふた}つ・二月{にがつ}'], ['三', 'trois', 'サン', 'みっ-つ', '三{みっ}つ・三月{さんがつ}'], ['四', 'quatre', 'シ', 'よ・よん・よっ-つ', '四{よっ}つ・四月{しがつ}'], ['五', 'cinq', 'ゴ', 'いつ-つ', '五{いつ}つ・五月{ごがつ}'], ['六', 'six', 'ロク', 'むっ-つ', '六{むっ}つ・六月{ろくがつ}'], ['七', 'sept', 'シチ', 'なな・なな-つ', '七{なな}つ・七月{しちがつ}'], ['八', 'huit', 'ハチ', 'やっ-つ', '八{やっ}つ・八月{はちがつ}'], ['九', 'neuf', 'キュウ・ク', 'ここの-つ', '九{ここの}つ・九月{くがつ}'], ['十', 'dix', 'ジュウ', 'とお', '十{とお}・十月{じゅうがつ}'], ['百', 'cent', 'ヒャク', '—', '百{ひゃく}・三百{さんびゃく}'], ['千', 'mille', 'セン', 'ち', '千{せん}・三千{さんぜん}'], ['万', 'dix mille', 'マン', '—', '一万{いちまん}・万年筆{まんねんひつ}'], ['円', 'yen ; cercle', 'エン', 'まる-い', '百円{ひゃくえん}・円{まる}い']],
    quiz: [
      ['「三百{さんびゃく}」の読{よ}み方{かた}で正{ただ}しいのはどれですか。', ['さんびゃく', 'さんひゃく', 'さんぴゃく', 'みっひゃく'], 'Après 三, 百 devient びゃく.'],
      ['紙{かみ}を数{かぞ}えるとき、使{つか}うのはどれですか。', ['〜枚{まい}', '〜本{ほん}', '〜冊{さつ}', '〜人{にん}'], 'Objets plats : 〜枚.'],
      ['「二人{ふたり}」の意味{いみ}はどれですか。', ['deux personnes', 'deux objets', 'deux bouteilles', 'deux jours'], '〜人 compte les personnes ; 二人 se lit ふたり.'],
      ['「一万円{いちまんえん}」はいくらですか。', ['10 000 yens', '1 000 yens', '100 000 yens', '100 yens'], '万 = 10 000.'],
      ['「りんごを＿＿ください。」(trois pommes)', ['三{みっ}つ', '三本{さんぼん}', '三枚{さんまい}', '三人{さんにん}'], 'Petits objets : 〜つ ; 三つ = みっつ.'],
    ],
    lect: { title: 'パン屋{や}で', paras: ['今朝{けさ}、駅{えき}の前{まえ}のパン屋{や}へ行{い}きました。', 'クロワッサンを二{ふた}つとメロンパンを一{ひと}つ買{か}いました。クロワッサンは一{ひと}つ百八十円{ひゃくはちじゅうえん}、メロンパンは二百円{にひゃくえん}でした。', 'それから、牛乳{ぎゅうにゅう}を一本{いっぽん}買{か}いました。百五十円{ひゃくごじゅうえん}でした。', '全部{ぜんぶ}で七百十円{ななひゃくじゅうえん}でした。千円{せんえん}札{さつ}を出{だ}しました。'], qs: [
      ['クロワッサンをいくつ買{か}いましたか。', ['二{ふた}つ', '一{ひと}つ', '三{みっ}つ', '四{よっ}つ'], '« クロワッサンを二つ… ».'],
      ['メロンパンはいくらでしたか。', ['二百円{にひゃくえん}', '百八十円{ひゃくはちじゅうえん}', '百五十円{ひゃくごじゅうえん}', '七百十円{ななひゃくじゅうえん}'], '« メロンパンは二百円でした ».'],
      ['おつりはいくらですか。', ['二百九十円{にひゃくきゅうじゅうえん}', '三百十円{さんびゃくじゅうえん}', '七百十円{ななひゃくじゅうえん}', '百九十円{ひゃくきゅうじゅうえん}'], '1 000 − 710 = 290 yens. Calcul : 180 × 2 + 200 + 150 = 710.'],
    ] },
    ecoute: { title: '切手{きって}を買{か}う', lines: [['F', 'すみません、百十円{ひゃくじゅうえん}の切手{きって}を五枚{ごまい}ください。'], ['M', 'はい。それから？'], ['F', 'はがきも三枚{さんまい}ください。'], ['M', 'はがきは一枚{いちまい}八十五円{はちじゅうごえん}です。全部{ぜんぶ}で八百五円{はっぴゃくごえん}です。']], qs: [
      ['女{おんな}の人{ひと}は切手{きって}を何枚{なんまい}買{か}いますか。', ['五枚{ごまい}', '三枚{さんまい}', '八枚{はちまい}', '四枚{よんまい}'], '« 切手を五枚ください ».'],
      ['全部{ぜんぶ}でいくらですか。', ['八百五円{はっぴゃくごえん}', '五百五十円{ごひゃくごじゅうえん}', '八百五十円{はっぴゃくごじゅうえん}', '百十円{ひゃくじゅうえん}'], '« 全部で八百五円です » : 110 × 5 + 85 × 3 = 805 yens.'],
    ] },
  },
  // ——— 12 ———
  {
    t: 'Demander et décrire une action en cours', g: 'forme て · 〜てください · 〜ています',
    intro: 'La forme en て est la clé de nombreuses structures. Elle se forme selon le groupe du verbe. Avec ください, elle sert à demander poliment ; avec います, à décrire une action en cours ou un état. Cette leçon prépare directement le passage au N4.',
    gram: [
      ['la forme て', '書{か}く → 書{か}いて ・ 飲{の}む → 飲{の}んで ・ 食{た}べる → 食{た}べて', 'formation', 'Groupe 2 (verbes en る dont la syllabe précédente est en i ou e : 食べる, 起きる, 見る) : る → て (食べる → 食べて). Attention : certains verbes en る sont du groupe 1 (帰る → 帰って, 入る → 入って). Groupe 1, selon la dernière syllabe : う・つ・る → って (買って, 待って) ; む・ぶ・ぬ → んで (飲んで) ; く → いて (書いて) ; ぐ → いで (泳いで) ; す → して (話して). Exception : 行く → 行って. Irréguliers : する → して, 来る → 来て (きて).', [
        ['ちょっと|待{ま}って。', 'Attends un peu.'],
        ['朝{あさ}|起{お}きて、|顔{かお}を|洗{あら}います。', 'Le matin, je me lève et je me lave le visage.'],
        ['駅{えき}まで|歩{ある}いて|行{い}きます。', 'Je vais à la gare à pied.'],
      ]],
      ['V-て ください', 'ここに 名前{なまえ}を 書{か}いてください。', 'demander poliment', '〜てください demande poliment à quelqu’un de faire quelque chose : instructions, consignes, demandes de service. Pour adoucir, on commence par すみませんが、…', [
        ['ここに|名前{なまえ}を|書{か}いてください。', 'Écrivez votre nom ici, s’il vous plaît.'],
        ['もう|一度{いちど}|言{い}ってください。', 'Répétez, s’il vous plaît.'],
        ['すみませんが、|窓{まど}を|閉{し}めてください。', 'Excusez-moi, pourriez-vous fermer la fenêtre ?'],
      ]],
      ['V-て います', '今{いま} 雨{あめ}が 降{ふ}っています。', 'action en cours ; état', '〜ています décrit une action en cours (今、本を読んでいます : je suis en train de lire) ou un état qui dure (結婚しています : je suis marié ; 東京に住んでいます : j’habite à Tokyo).', [
        ['今{いま}|雨{あめ}が|降{ふ}っています。', 'Il pleut en ce moment.'],
        ['姉{あね}は|銀行{ぎんこう}で|働{はたら}いています。', 'Ma grande sœur travaille dans une banque.'],
        ['田中{たなか}さんを|知{し}っていますか。', 'Connaissez-vous M. Tanaka ?'],
      ]],
    ],
    voc: [['待つ', 'まつ', 'attendre'], ['言う', 'いう', 'dire'], ['手', 'て', 'main'], ['足', 'あし', 'pied, jambe'], ['目', 'め', 'œil'], ['耳', 'みみ', 'oreille'], ['口', 'くち', 'bouche'], ['住む', 'すむ', 'habiter']],
    kan: [['口', 'bouche, ouverture', 'コウ', 'くち', '口{くち}・入口{いりぐち}'], ['目', 'œil', 'モク', 'め', '目{め}・目的{もくてき}'], ['耳', 'oreille', 'ジ', 'みみ', '耳{みみ}・耳鼻科{じびか}'], ['手', 'main', 'シュ', 'て', '手{て}・切手{きって}'], ['足', 'pied ; suffire', 'ソク', 'あし・た-りる', '足{あし}・一足{いっそく}'], ['言', 'dire', 'ゲン・ゴン', 'い-う', '言{い}う・言葉{ことば}']],
    quiz: [
      ['「飲{の}む」のて形{けい}はどれですか。', ['飲{の}んで', '飲{の}みて', '飲{の}って', '飲{の}いて'], 'む → んで.'],
      ['「行{い}く」のて形{けい}はどれですか。', ['行{い}って', '行{い}いて', '行{い}きて', '行{い}んで'], 'Exception : 行く → 行って.'],
      ['先生{せんせい}が学生{がくせい}に言{い}います。「教科書{きょうかしょ}を＿＿。」', ['開{ひら}いてください', '開{ひら}きてください', '開{ひら}いています', '開{ひら}きましょうか'], '〜てください pour une consigne ; 開く → 開いて.'],
      ['「今{いま}、何{なに}をしていますか。」の答{こた}えはどれですか。', ['テレビを見{み}ています。', 'テレビを見{み}てください。', 'テレビを見{み}ましょう。', 'テレビを見{み}たいです。'], '〜ています = action en cours.'],
      ['「切手{きって}」の意味{いみ}はどれですか。', ['timbre', 'main droite', 'billet', 'couteau'], '切手 = timbre (lecture particulière : きって).'],
    ],
    lect: { title: '図書館{としょかん}の規則{きそく}', paras: ['市立{しりつ}図書館{としょかん}をご利用{りよう}のみなさんへ', '図書館{としょかん}の中{なか}では静{しず}かにしてください。電話{でんわ}は外{そと}でかけてください。', '本{ほん}を借{か}りるときは、入口{いりぐち}の右{みぎ}のカウンターでカードを見{み}せてください。本{ほん}は二週間{にしゅうかん}以内{いない}に返{かえ}してください。', '食{た}べ物{もの}は外{そと}のロビーで食{た}べてください。'], qs: [
      ['電話{でんわ}はどこでかけますか。', ['図書館{としょかん}の外{そと}', '図書館{としょかん}の中{なか}', 'カウンター', '入口{いりぐち}の右{みぎ}'], '« 電話は外でかけてください ».'],
      ['本{ほん}はいつまでに返{かえ}しますか。', ['二週間{にしゅうかん}以内{いない}', '一週間{いっしゅうかん}以内{いない}', '二日{ふつか}以内{いない}', '一{いっ}か月{げつ}以内{いない}'], '« 本は二週間以内に返してください » (以内 = dans un délai de).'],
      ['食{た}べ物{もの}はどこで食{た}べますか。', ['外{そと}のロビー', '図書館{としょかん}の中{なか}', 'カウンターの前{まえ}', '入口{いりぐち}の右{みぎ}'], '« 食べ物は外のロビーで食べてください ».'],
    ] },
    ecoute: { title: '今{いま}、何{なに}をしていますか', lines: [['M', 'もしもし、今{いま}何{なに}をしていますか。'], ['F', '駅{えき}で友達{ともだち}を待{ま}っています。'], ['M', 'そうですか。じゃ、あとで電話{でんわ}してください。'], ['F', 'わかりました。']], qs: [
      ['女{おんな}の人{ひと}は今{いま}何{なに}をしていますか。', ['友達{ともだち}を待{ま}っています', '電車{でんしゃ}に乗{の}っています', '電話{でんわ}をかけています', '買{か}い物{もの}をしています'], '« 駅で友達を待っています ».'],
      ['男{おとこ}の人{ひと}は女{おんな}の人{ひと}に何{なに}を頼{たの}みましたか。', ['あとで電話{でんわ}する', '駅{えき}に来{く}る', '友達{ともだち}に会{あ}う', '待{ま}つ'], '« あとで電話してください ».'],
    ] },
  },
];

// Bilans de module (un par module, après sa dernière leçon) : synthèse des points à vérifier, puis test de module
// tiré des exercices des leçons du module. Rien n'y est enseigné de nouveau.
export const BILANS = [
  {
    module: 0,
    intro: 'Ce bilan reprend le module « Premiers pas » (leçons N5-1 à N5-4) : se présenter, montrer et situer, agir au quotidien, se déplacer. Relisez les points ci-dessous, puis passez le test de module : les questions manquées sont regroupées par leçon pour cibler ce qu’il faut revoir.',
    tips: [
      ['は ou の ?', 'は (prononcé « wa ») présente le thème : わたしは学生{がくせい}です. の relie deux noms, le premier précisant le second : 日本語{にほんご}の先生{せんせい}, わたしの本{ほん}.'],
      ['これ ou この ?', 'これ・それ・あれ s’emploient seuls : これは本{ほん}です. この・その・あの précèdent toujours un nom : この本は…. ここ・そこ・あそこ désignent un lieu.'],
      ['Le temps du verbe', '〜ます : présent ou futur ; 〜ました : passé ; 〜ません et 〜ませんでした : leurs négations. を marque l’objet : パンを食{た}べます.'],
      ['に・へ, で, と, から・まで', 'に ou へ : la destination (学校{がっこう}に行{い}きます). で : le moyen (バスで) ou le lieu de l’action. と : la personne avec qui l’on agit (友{とも}だちと). から… まで : de… à…'],
    ],
  },
  {
    module: 1,
    intro: 'Ce bilan reprend le module « Lieux, temps et choses » (leçons N5-5 à N5-8) : l’heure, l’existence et la position, les adjectifs en い et en な. Relisez les points ci-dessous, puis passez le test de module : les questions manquées sont regroupées par leçon.',
    tips: [
      ['Quand mettre に ?', 'に suit un moment précis : 七時{しちじ}に起{お}きます. On ne le met pas après 毎日{まいにち}, 毎朝{まいあさ}, 今日{きょう} ou 明日{あした} : 毎朝コーヒーを飲{の}みます.'],
      ['あります ou います ?', 'あります pour les choses, います pour les personnes et les animaux. « lieu に chose が あります » dit ce qu’il y a quelque part ; « chose は lieu に あります » dit où elle se trouve.'],
      ['Adjectifs en い', '高{たか}い → 高くないです (négation), 高かったです (passé), 高くなかったです (passé négatif). Exception : いい → よくない, よかった.'],
      ['Adjectifs en な', '静{しず}かな町{まち} devant un nom ; 静かです en fin de phrase ; négation 静かじゃありません, passé 静かでした, passé négatif 静かじゃありませんでした. Pour dire qu’une chose a une qualité : A は B が + adjectif (東京{とうきょう}は人{ひと}が多{おお}いです). きれい et 嫌{きら}い finissent par い mais sont des adjectifs en な.'],
    ],
  },
  {
    module: 2,
    intro: 'Ce bilan reprend le module « Dire ce qu’on veut et ce qu’on fait » (leçons N5-9 à N5-12) : goûts et envies, invitations, nombres et compteurs, forme て. Relisez les points ci-dessous, puis passez le test de module : les questions manquées sont regroupées par leçon.',
    tips: [
      ['が avec 好き, 上手, 欲しい', 'Ces mots se construisent avec が : 音楽{おんがく}が好{す}きです, 新{あたら}しい車{くるま}が欲{ほ}しいです. 〜たい se forme sur le radical en ます : 食{た}べます → 食べたいです (l’objet prend を ou が).'],
      ['Inviter, proposer, offrir', '〜ませんか invite poliment (いっしょに行{い}きませんか). 〜ましょう propose de faire ensemble, ou accepte (行きましょう). 〜ましょうか offre son aide : 窓{まど}を開{あ}けましょうか.'],
      ['Les compteurs', '〜つ pour les petits objets, de un à dix (一{ひと}つ, 二{ふた}つ), 〜個{こ} pour les petits objets compacts, 〜人{にん} pour les personnes (一人{ひとり}, 二人{ふたり}), 〜本{ほん} pour les objets longs, 〜枚{まい} pour les objets plats, 〜冊{さつ} pour les livres. Attention aux lectures : 三本{さんぼん}, 六本{ろっぽん}.'],
      ['La forme て', 'Elle se forme selon le groupe du verbe : 書{か}く → 書いて, 飲{の}む → 飲んで, 食{た}べる → 食べて, する → して ; exception : 行{い}く → 行って. 〜てください demande poliment ; 〜ています décrit une action en cours (今{いま}、雨{あめ}が降{ふ}っています) ou un état (結婚{けっこん}しています).'],
    ],
  },
];
