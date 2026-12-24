export const LOCALES = ["en", "es", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

/** Shown on the switcher. Endonyms — a Japanese reader looks for 日本語, not "Japanese". */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "EN",
  es: "ES",
  ja: "日本語",
};

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  es: "Español",
  ja: "日本語",
};

/**
 * English is the source of truth: `TranslationKey` is derived from it, and the
 * other dictionaries are typed as complete records of those keys. Miss one and
 * the build fails — which is the main reason this is hand-rolled rather than
 * using i18next, whose runtime lookup would silently fall back instead.
 */
const en = {
  "nav.work": "Work",
  "nav.about": "About",
  "nav.contact": "Contact",

  "lang.label": "Language",
  "palette.open": "Command palette",
  "palette.placeholder": "Search or jump to…",
  "palette.empty": "No matches",
  "palette.hint.move": "navigate",
  "palette.hint.select": "select",
  "palette.hint.close": "close",
  "palette.group.go": "Go to",
  "palette.group.look": "Look at",
  "palette.group.lang": "Language",
  "palette.group.play": "Play",

  "cmd.home": "Home",
  "cmd.contact": "Email me",
  "cmd.source": "View this site's code",
  "eggs.label": "Easter eggs",
  "eggs.start": "This desk is alive. Click things to find them. Every page hides more.",
  "eggs.more": "All {h} on this desk found. {n} more hide on other pages.",
  "eggs.done": "You found them all. Thanks for exploring!",
  "eggs.found": "Easter egg found",
  "egg.lofi": "Lofi radio",
  "egg.typing": "Keyboard sounds",
  "egg.thumbsup": "Thumbs up",
  "egg.lights": "Light switch",
  "egg.neon": "Neon sign",
  "egg.rgb": "RGB fans",
  "egg.spin": "Chair spin",
  "egg.notebook": "Notebook",
  "egg.terminal": "Terminal",
  "egg.gaming": "Gaming mode",
  "egg.guitar": "Guitar",
  "footer.built": "Built with React Three Fiber",
  "footer.source": "Source on GitHub",
  "cmd.lofi.play": "Play lofi",
  "cmd.lofi.pause": "Pause lofi",
  "cmd.typing": "Type a line of code",
  "cmd.thumbsup": "Give a thumbs up",
  "cmd.thumbsdown": "Hand back to the keyboard",
  "cmd.reset": "Back to the room",

  "poi.screen": "The screen",
  "poi.terminal": "Terminal · type help",
  "poi.gaming": "Gaming mode",
  "poi.gamingFull": "Gaming mode",
  "poi.keyboard": "Keyboard and hands",
  "poi.sign": "Neon sign",
  "poi.shelf": "Bookshelf",
  "poi.keyboards": "Mechanical keyboards",
  "poi.snowboards": "Snowboards",
  "poi.pc": "Gaming PC",
  "poi.phone": "Rakuten Pay on the phone",
  "poi.badge": "PCI DSS",
  "poi.cars": "Toy cars",
  "poi.pi": "Bench rig on the CAN bus",
  "poi.fanicon": "Fanicon on the phone",
  "poi.landfall": "Landfall on the phone",
  "poi.holocube": "Hologram cube",
  "poi.plane": "Model plane",
  "poi.globe": "Desk globe",
  "poi.blade": "Energy blade",

  "focus.exit": "Esc to return",
  "focus.back": "Back",
  "poster.alt":
    "A dark 3D workspace: a developer at an ultrawide monitor showing code, with snowboards and mechanical keyboards on the wall behind.",
  "scene.loading": "Setting up my desk, one moment",
  "game.left": "Left",
  "game.right": "Right",
  "game.jump": "Jump",
  "game.rotate": "Turn your screen sideways",
  "game.rotateWhy": "The game plays best in landscape.",
  "game.rotateSkip": "Play like this",

  "hero.title": "I build ideas, end to end.",
  "hero.subtitle":
    "Full stack engineer. TypeScript from schema to shader, this desk included. Building apps with security in mind.",
  "hero.hint": "Scroll",

  "home.experience": "Experience",
  "home.elsewhere": "Elsewhere",
  "home.projects": "After hours",
  "home.projectsIntro": "Things I build for myself, to learn and for fun.",
  "home.blurb":
    "Currently in Tokyo, building full stack products. Open to conversations about engineering roles where the whole pipeline matters.",

  "exp.current": "Current",
  /** Between city and country. Japanese punctuates with 、 and no space. */
  "exp.separator": ", ",

  "detail.back": "Experience",
  "detail.location": "Location",
  "detail.period": "Period",
  "detail.role": "Role",
  "detail.stack": "Stack",
  "detail.links": "See it",
  /* Appended to every outbound link for screen readers, since these open in a
     new tab and the arrow glyph that signals that visually is decorative. */
  "detail.newTab": "opens in a new tab",

  "project.kind": "Type",
  "project.status": "Status",
  "project.shots": "Screenshots",

  "case.context": "Context",
  "case.role": "My role",
  "case.constraints": "Constraints",
  "case.decisions": "Decisions",
  /* Labels for the two halves of a decision. "Instead of" rather than "Rejected":
     the alternative was usually reasonable, and saying so is what makes the
     choice look considered instead of defensive. */
  "case.chose": "Chose",
  "case.rejected": "Instead of",
  "case.outcome": "Outcome",

  "contact.title": "Contact",
  "contact.intro": "Open to full stack roles in Tokyo or remote.",
  "contact.reply": "I usually reply within a couple of days.",
  "contact.copy": "Copy",
  "contact.copied": "Copied",
  "contact.location": "Tokyo, UTC+9",
  "contact.or": "Or send a message",
  "form.name": "Name",
  "form.email": "Email",
  "form.message": "Message",
  "form.send": "Send",
  "form.sending": "Sending…",
  "form.sent": "Thanks! I'll get back to you.",
  "form.failed": "That didn't send. Please email me directly instead.",
  "form.required": "Required",
  "form.badEmail": "That doesn't look like an email address.",

  "about.title": "About",
  "about.p1":
    "Front-end focused full stack engineer, nine years in. I like owning a feature the whole way down (schema, API, and the interface that makes it make sense) because the interesting problems usually live in the seams between those layers, not inside any one of them.",
  "about.p2":
    "I care more than average about the visual layer. Editors, tools, and real-time work that has to stay responsive while doing something genuinely expensive on screen: enough graphics knowledge to know what the GPU will tolerate, enough product sense to know when the cheaper effect is the better one.",
  "about.security":
    "Lately there are so many cases of personal data leaking, so I'm really careful with security in everything I code. Before I ship something, I always think about how it could go wrong.",
  "about.p3":
    "I have led as often as I have built: a single sign-on service at Rakuten that started as a proposal of mine, a team at Banco Consorcio, and a new product tool at THECOO. Based in Tokyo. Away from the keyboard I'm usually on a snowboard, or losing to a game I said I'd only play one round of.",
  "about.skills": "Skills",
  "about.site": "About this site",
  "about.site.built":
    "I built this site with React, TypeScript and React Three Fiber. The room and everything on the desk are made in code, piece by piece.",
  "about.site.sound":
    "I made the snowboard game's sounds myself, voice included. The lofi music is made live in your browser, with no audio file.",
  "about.site.model":
    "The character at the desk was made with Meshy, then rigged and animated in code. License:",
  "skills.frontend": "Front-end",
  "skills.backend": "Back-end",
  "skills.data": "Databases",
  "skills.devops": "DevOps and tooling",
  "skills.methods": "Ways of working",
  "skills.specialised": "Specialised",

  "notfound.title": "Not found",
  "notfound.body": "That page doesn't exist.",
  "notfound.link": "Back to experience",
} as const;

export type TranslationKey = keyof typeof en;

type Dictionary = Record<TranslationKey, string>;

const es: Dictionary = {
  "nav.work": "Trabajo",
  "nav.about": "Sobre mí",
  "nav.contact": "Contacto",

  "lang.label": "Idioma",
  "palette.open": "Paleta de comandos",
  "palette.placeholder": "Busca o salta a…",
  "palette.empty": "Sin resultados",
  "palette.hint.move": "moverse",
  "palette.hint.select": "elegir",
  "palette.hint.close": "cerrar",
  "palette.group.go": "Ir a",
  "palette.group.look": "Mirar",
  "palette.group.lang": "Idioma",
  "palette.group.play": "Reproducir",

  "cmd.home": "Inicio",
  "cmd.contact": "Escríbeme",
  "cmd.source": "Ver el código de este sitio",
  "eggs.label": "Easter eggs",
  "eggs.start": "Este escritorio está vivo. Haz clic en las cosas para encontrarlos. Cada página esconde más.",
  "eggs.more": "Encontraste los {h} de este escritorio. Hay {n} más en otras páginas.",
  "eggs.done": "¡Los encontraste todos! Gracias por explorar.",
  "eggs.found": "Easter egg encontrado",
  "egg.lofi": "Radio lofi",
  "egg.typing": "Sonido del teclado",
  "egg.thumbsup": "Pulgar arriba",
  "egg.lights": "Interruptor de luz",
  "egg.neon": "Letrero de neón",
  "egg.rgb": "Ventiladores RGB",
  "egg.spin": "Giro en la silla",
  "egg.notebook": "Cuaderno",
  "egg.terminal": "Terminal",
  "egg.gaming": "Modo gamer",
  "egg.guitar": "Guitarra",
  "footer.built": "Hecho con React Three Fiber",
  "footer.source": "Código en GitHub",
  "cmd.lofi.play": "Poner lofi",
  "cmd.lofi.pause": "Pausar lofi",
  "cmd.typing": "Escribir una línea de código",
  "cmd.thumbsup": "Levantar el pulgar",
  "cmd.thumbsdown": "Mano de vuelta al teclado",
  "cmd.reset": "Volver a la sala",

  "poi.screen": "La pantalla",
  "poi.terminal": "Terminal · escribe help",
  "poi.gaming": "Modo gamer",
  "poi.gamingFull": "Modo gamer",
  "poi.keyboard": "Teclado y manos",
  "poi.sign": "Letrero de neón",
  "poi.shelf": "Estantería",
  "poi.keyboards": "Teclados mecánicos",
  "poi.snowboards": "Tablas de snowboard",
  "poi.pc": "PC gamer",
  "poi.phone": "Rakuten Pay en el móvil",
  "poi.badge": "PCI DSS",
  "poi.cars": "Autos de juguete",
  "poi.pi": "Banco de pruebas en el bus CAN",
  "poi.fanicon": "Fanicon en el móvil",
  "poi.landfall": "Landfall en el móvil",
  "poi.holocube": "Cubo holográfico",
  "poi.plane": "Avión a escala",
  "poi.globe": "Globo terráqueo",
  "poi.blade": "Espada de energía",

  "focus.exit": "Esc para volver",
  "focus.back": "Volver",
  "poster.alt":
    "Un espacio de trabajo 3D oscuro: una persona frente a un monitor ultrapanorámico con código, y detrás tablas de snowboard y teclados mecánicos.",
  "scene.loading": "Preparando mi escritorio, un momento",
  "game.left": "Izquierda",
  "game.right": "Derecha",
  "game.jump": "Saltar",
  "game.rotate": "Gira tu pantalla",
  "game.rotateWhy": "El juego se ve mejor en horizontal.",
  "game.rotateSkip": "Jugar así",

  "hero.title": "Construyo ideas, de principio a fin.",
  "hero.subtitle":
    "Ingeniero full stack. TypeScript desde el esquema hasta el shader, incluido este escritorio. Creo apps pensando en la seguridad.",
  "hero.hint": "Desplaza",

  "home.experience": "Experiencia",
  "home.elsewhere": "En otros sitios",
  "home.projects": "Fuera de horario",
  "home.projectsIntro": "Cosas que construyo por mi cuenta, para aprender y por diversión.",
  "home.blurb":
    "Actualmente en Tokio, creando productos full stack. Abierto a conversaciones sobre roles de ingeniería donde importa todo el pipeline.",

  "exp.current": "Actual",
  "exp.separator": ", ",

  "detail.back": "Experiencia",
  "detail.location": "Ubicación",
  "detail.period": "Periodo",
  "detail.role": "Rol",
  "detail.stack": "Stack",
  "detail.links": "Míralo",
  "detail.newTab": "se abre en una pestaña nueva",

  "project.kind": "Tipo",
  "project.status": "Estado",
  "project.shots": "Capturas",

  "case.context": "Contexto",
  "case.role": "Mi rol",
  "case.constraints": "Restricciones",
  "case.decisions": "Decisiones",
  "case.chose": "Elegí",
  "case.rejected": "En lugar de",
  "case.outcome": "Resultado",

  "contact.title": "Contacto",
  "contact.intro": "Abierto a roles full stack en Tokio o en remoto.",
  "contact.reply": "Normalmente respondo en un par de días.",
  "contact.copy": "Copiar",
  "contact.copied": "Copiado",
  "contact.location": "Tokio, UTC+9",
  "contact.or": "O envíame un mensaje",
  "form.name": "Nombre",
  "form.email": "Correo",
  "form.message": "Mensaje",
  "form.send": "Enviar",
  "form.sending": "Enviando…",
  "form.sent": "¡Gracias! Te responderé pronto.",
  "form.failed": "No se pudo enviar. Escríbeme directamente por correo.",
  "form.required": "Obligatorio",
  "form.badEmail": "Eso no parece un correo electrónico.",

  "about.title": "Sobre mí",
  "about.p1":
    "Ingeniero full stack con foco en front-end, nueve años de experiencia. Me gusta hacerme cargo de una funcionalidad de arriba abajo (esquema, API y la interfaz que le da sentido) porque los problemas interesantes suelen estar en las costuras entre esas capas, no dentro de una sola.",
  "about.p2":
    "Me importa más de lo normal la capa visual. Editores, herramientas y trabajo en tiempo real que tiene que seguir respondiendo mientras hace algo realmente costoso en pantalla: suficiente conocimiento de gráficos para saber qué tolera la GPU, y suficiente criterio de producto para saber cuándo el efecto más barato es el mejor.",
  "about.security":
    "Últimamente hay muchos casos de filtración de datos personales, así que cuido mucho la seguridad en todo lo que programo. Antes de publicar algo, siempre pienso en cómo podría salir mal.",
  "about.p3":
    "He liderado tanto como he construido: un servicio de inicio de sesión único en Rakuten que empezó como una propuesta mía, un equipo en Banco Consorcio y una nueva herramienta de producto en THECOO. Vivo en Tokio. Lejos del teclado suelo estar sobre una tabla de snowboard, o perdiendo a un juego del que dije que jugaría solo una partida.",
  "about.skills": "Habilidades",
  "about.site": "Sobre este sitio",
  "about.site.built":
    "Hice este sitio con React, TypeScript y React Three Fiber. La habitación y todo lo que hay en el escritorio están hechos en código, pieza por pieza.",
  "about.site.sound":
    "Los sonidos del juego de snowboard los hice yo, incluida la voz. La música lofi se crea en vivo en tu navegador, sin archivos de audio.",
  "about.site.model":
    "El personaje del escritorio se hizo con Meshy y luego le di esqueleto y animación en código. Licencia:",
  "skills.frontend": "Front-end",
  "skills.backend": "Back-end",
  "skills.data": "Bases de datos",
  "skills.devops": "DevOps y herramientas",
  "skills.methods": "Formas de trabajo",
  "skills.specialised": "Especializado",

  "notfound.title": "No encontrado",
  "notfound.body": "Esa página no existe.",
  "notfound.link": "Volver a experiencia",
};

const ja: Dictionary = {
  "nav.work": "経歴",
  "nav.about": "プロフィール",
  "nav.contact": "お問い合わせ",

  "lang.label": "言語",
  "palette.open": "コマンドパレット",
  "palette.placeholder": "検索または移動…",
  "palette.empty": "該当なし",
  "palette.hint.move": "選択",
  "palette.hint.select": "決定",
  "palette.hint.close": "閉じる",
  "palette.group.go": "移動",
  "palette.group.look": "見る",
  "palette.group.lang": "言語",
  "palette.group.play": "再生",

  "cmd.home": "ホーム",
  "cmd.contact": "メールを送る",
  "cmd.source": "このサイトのコードを見る",
  "eggs.label": "イースターエッグ",
  "eggs.start": "このデスクは動きます。いろいろクリックして見つけてください。ほかのページにも隠れています。",
  "eggs.more": "このデスクの {h} つは全部見つけました。ほかのページにあと {n} 個あります。",
  "eggs.done": "全部見つけました！探検してくれてありがとう。",
  "eggs.found": "イースターエッグ発見",
  "egg.lofi": "lofi ラジオ",
  "egg.typing": "キーボードの音",
  "egg.thumbsup": "サムズアップ",
  "egg.lights": "ライトのスイッチ",
  "egg.neon": "ネオンサイン",
  "egg.rgb": "RGB ファン",
  "egg.spin": "イスでくるっと",
  "egg.notebook": "ノート",
  "egg.terminal": "ターミナル",
  "egg.gaming": "ゲーミングモード",
  "egg.guitar": "ギター",
  "footer.built": "React Three Fiber で制作",
  "footer.source": "GitHub でソースを見る",
  "cmd.lofi.play": "lofi を再生",
  "cmd.lofi.pause": "lofi を一時停止",
  "cmd.typing": "コードを一行打つ",
  "cmd.thumbsup": "サムズアップする",
  "cmd.thumbsdown": "手をキーボードに戻す",
  "cmd.reset": "部屋に戻る",

  "poi.screen": "スクリーン",
  "poi.terminal": "ターミナル · help と入力",
  "poi.gaming": "ゲーミングモード",
  "poi.gamingFull": "ゲーミングモード",
  "poi.keyboard": "キーボードと手元",
  "poi.sign": "ネオンサイン",
  "poi.shelf": "本棚",
  "poi.keyboards": "自作キーボード",
  "poi.snowboards": "スノーボード",
  "poi.pc": "ゲーミングPC",
  "poi.phone": "スマホの Rakuten Pay",
  "poi.badge": "PCI DSS",
  "poi.cars": "ミニカー",
  "poi.pi": "CAN バスの実験機",
  "poi.fanicon": "スマホの Fanicon",
  "poi.landfall": "スマホの Landfall",
  "poi.holocube": "ホログラムキューブ",
  "poi.plane": "飛行機の模型",
  "poi.globe": "地球儀",
  "poi.blade": "エナジーブレード",

  "focus.exit": "Esc で戻る",
  "focus.back": "戻る",
  "poster.alt":
    "暗い 3D の作業空間。コードを表示したウルトワイドモニターに向かう人物と、壁のスノーボードと自作キーボード。",
  "scene.loading": "デスクを準備しています。少々お待ちください",
  "game.left": "左",
  "game.right": "右",
  "game.jump": "ジャンプ",
  "game.rotate": "画面を横向きにしてください",
  "game.rotateWhy": "ゲームは横向きで遊ぶのがおすすめです。",
  "game.rotateSkip": "このまま遊ぶ",

  "hero.title": "アイデアを、最後まで作り切る。",
  "hero.subtitle":
    // Deliberately shorter than the English: Japanese sets wider per character,
    // and the literal translation ran to a third line of three characters.
    "フルスタックエンジニア。スキーマからシェーダーまで、このデスクごと。セキュリティを意識したアプリづくり。",
  "hero.hint": "スクロール",

  "home.experience": "経歴",
  "home.elsewhere": "その他",
  "home.projects": "個人開発",
  "home.projectsIntro": "学びと楽しみのために、自分で作っているもの。",
  "home.blurb":
    "現在は東京でフルスタックの製品開発をしています。パイプライン全体に関わるエンジニアリング職について、お気軽にご連絡ください。",

  "exp.current": "現職",
  "exp.separator": "、",

  "detail.back": "経歴",
  "detail.location": "所在地",
  "detail.period": "期間",
  "detail.role": "役割",
  "detail.stack": "技術スタック",
  "detail.links": "実際の成果物",
  "detail.newTab": "新しいタブで開きます",

  "project.kind": "種類",
  "project.status": "状況",
  "project.shots": "スクリーンショット",

  "case.context": "背景",
  "case.role": "担当範囲",
  "case.constraints": "制約",
  "case.decisions": "判断",
  "case.chose": "採用した案",
  "case.rejected": "見送った案",
  "case.outcome": "成果",

  "contact.title": "お問い合わせ",
  "contact.intro": "東京またはリモートのフルスタックのポジションを探しています。",
  "contact.reply": "通常2〜3日以内に返信します。",
  "contact.copy": "コピー",
  "contact.copied": "コピーしました",
  "contact.location": "東京（UTC+9）",
  "contact.or": "メッセージを送る",
  "form.name": "お名前",
  "form.email": "メールアドレス",
  "form.message": "メッセージ",
  "form.send": "送信",
  "form.sending": "送信中…",
  "form.sent": "ありがとうございます。返信します。",
  "form.failed": "送信できませんでした。直接メールでご連絡ください。",
  "form.required": "必須",
  "form.badEmail": "メールアドレスの形式が正しくありません。",

  "about.title": "プロフィール",
  "about.p1":
    "フロントエンドを軸とするフルスタックエンジニア、経験 9 年です。スキーマから API、そしてそれを意味のあるものにするインターフェースまで、機能を一貫して担当するのが好きです。面白い問題は、たいてい各レイヤーの内部ではなく、その境目にあるからです。",
  "about.p2":
    "ビジュアル面には人並み以上にこだわります。画面上で本当に重い処理をしながら応答性を保たなければならないエディタ、ツール、リアルタイム表現。GPU が何を許容するかを判断できる程度のグラフィックス知識と、安価な表現のほうが優れている場面を見極められる程度のプロダクト感覚を持っています。",
  "about.security":
    "最近は個人情報の漏えいがとても多いので、コードを書くときはいつもセキュリティに気をつけています。何かを公開する前には、どんな問題が起こりうるかを必ず考えます。",
  "about.p3":
    "つくるだけでなく、リードする側にも立ってきました。楽天では自ら提案したシングルサインオン基盤を、Banco Consorcio ではチームを、THECOO では新しいプロダクトツールを率いています。東京在住。キーボードを離れているときは、たいていスノーボードに乗っているか、「一回だけ」と言って始めたゲームに負けています。",
  "about.skills": "スキル",
  "about.site": "このサイトについて",
  "about.site.built":
    "このサイトは React、TypeScript、React Three Fiber で作りました。部屋とデスクの上のものは、すべてコードで一つずつ作っています。",
  "about.site.sound": "スノーボードゲームの音は、声も含めて自分で作りました。lofi の音楽は音声ファイルを使わず、ブラウザの中でその場で作られます。",
  "about.site.model": "デスクのキャラクターは Meshy で作り、コードでリグとアニメーションを付けました。ライセンス:",
  "skills.frontend": "フロントエンド",
  "skills.backend": "バックエンド",
  "skills.data": "データベース",
  "skills.devops": "DevOps・ツール",
  "skills.methods": "開発手法",
  "skills.specialised": "専門領域",

  "notfound.title": "ページが見つかりません",
  "notfound.body": "このページは存在しません。",
  "notfound.link": "経歴に戻る",
};

export const messages: Record<Locale, Dictionary> = { en, es, ja };

/**
 * A value that varies by language but doesn't have to. `en` is required, the
 * others optional — content the author hasn't translated yet falls back rather
 * than rendering a blank.
 */
export type Localized = { en: string } & Partial<Record<Locale, string>>;

export function pick(value: Localized, locale: Locale) {
  return value[locale] ?? value.en;
}
