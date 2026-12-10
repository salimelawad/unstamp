import type { CleaningMode } from "./types";

export type Locale = "en" | "es" | "ar" | "fr" | "de" | "pt" | "ja" | "zh";

export interface LocaleOption {
  code: Locale;
  nativeLabel: string;
  dir: "ltr" | "rtl";
}

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  { code: "en", nativeLabel: "English", dir: "ltr" },
  { code: "es", nativeLabel: "Español", dir: "ltr" },
  { code: "ar", nativeLabel: "العربية", dir: "rtl" },
  { code: "fr", nativeLabel: "Français", dir: "ltr" },
  { code: "de", nativeLabel: "Deutsch", dir: "ltr" },
  { code: "pt", nativeLabel: "Português", dir: "ltr" },
  { code: "ja", nativeLabel: "日本語", dir: "ltr" },
  { code: "zh", nativeLabel: "简体中文", dir: "ltr" },
] as const;

export const LOCALE_STORAGE_KEY = "unstamp-locale";

export interface TranslationDictionary {
  languageLabel: string;
  privacyBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  dropzoneTitle: string;
  dropzoneSubtitle: string;
  dropzoneAria: string;
  alertUnsupported: string; // {name}
  alertEmpty: string; // {name}
  modes: Record<CleaningMode, { label: string; desc: string }>;
  optionsButton: string;
  formatLabel: string;
  originalFormat: string;
  qualityLabel: string;
  unstampButton: string;
  unstampAllButton: string; // {count}
  cleaningButton: string;
  downloadButton: string;
  downloadAllButton: string; // {count}
  zippingButton: string;
  clearAllButton: string;
  queueCountSingle: string;
  queueCountPlural: string; // {count}
  queueCleanCount: string; // {count}
  scanningStatus: string;
  cleanStatus: string; // {count}
  noMetadataStatus: string;
  metadataEntriesSingle: string;
  metadataEntriesPlural: string; // {count}
  tagPromptData: string;
  tagStealthLsb: string;
  tagTrailingBytes: string;
  detailsButton: string;
  hideButton: string;
  detectedHints: string;
  compareTitle: string;
  removeLabel: string;
  beforeLabel: string;
  afterLabel: string;
  originalBadge: string;
  cleanBadge: string;
  losslessLabel: string;
  markerWordSingle: string;
  markerWordPlural: string;
  howItWorksToggle: string;
  howItWorksIntro: string;
  howItWorksNote: string;
  createdBy: string;
}

export const TRANSLATIONS: Record<Locale, TranslationDictionary> = {
  en: {
    languageLabel: "Language",
    privacyBadge: "Runs locally · Zero uploads",
    heroTitle: "Remove hidden AI watermarks",
    heroSubtitle:
      "Strip C2PA Content Credentials, metadata, and invisible pixel watermarks privately in your browser.",
    dropzoneTitle: "Drop photos here, click to browse, or paste",
    dropzoneSubtitle: "Any number of photos · Any size · JPEG, PNG, WebP, AVIF",
    dropzoneAria: "Upload photos to clean",
    alertUnsupported: '"{name}" was skipped — not a supported image.',
    alertEmpty: '"{name}" was skipped — file is empty.',
    modes: {
      "metadata-only": {
        label: "Metadata only",
        desc: "Losslessly strips C2PA Content Credentials, EXIF, XMP, IPTC AI flags, PNG prompts, and trailing bytes. Zero visible quality loss.",
      },
      balanced: {
        label: "Balanced",
        desc: "Strips all metadata & C2PA plus applies subtle sub-pixel resampling and micro-dither to disrupt invisible pixel-grid watermarks.",
      },
      deep: {
        label: "Deep",
        desc: "Maximum client-side pixel disruption using micro-warp, spectral smoothing, and fresh DCT re-quantization. Best-effort for neural watermarks.",
      },
    },
    optionsButton: "Options",
    formatLabel: "Format",
    originalFormat: "Original format",
    qualityLabel: "Quality",
    unstampButton: "Unstamp",
    unstampAllButton: "Unstamp all ({count})",
    cleaningButton: "Cleaning…",
    downloadButton: "Download",
    downloadAllButton: "Download all ({count})",
    zippingButton: "Zipping…",
    clearAllButton: "Clear all",
    queueCountSingle: "1 photo",
    queueCountPlural: "{count} photos",
    queueCleanCount: "{count} clean",
    scanningStatus: "Scanning…",
    cleanStatus: "Clean ({count} markers left)",
    noMetadataStatus: "No file metadata found",
    metadataEntriesSingle: "1 metadata entry",
    metadataEntriesPlural: "{count} metadata entries",
    tagPromptData: "Prompt data",
    tagStealthLsb: "Stealth LSB",
    tagTrailingBytes: "Trailing bytes",
    detailsButton: "Details",
    hideButton: "Hide",
    detectedHints: "Detected hints:",
    compareTitle: "Compare before & after",
    removeLabel: "Remove",
    beforeLabel: "Before",
    afterLabel: "After",
    originalBadge: "Original",
    cleanBadge: "Clean",
    losslessLabel: "Lossless",
    markerWordSingle: "marker",
    markerWordPlural: "markers",
    howItWorksToggle: "How Unstamp works & supported AI watermark layers",
    howItWorksIntro:
      "Everything runs locally inside your browser's Web Workers — no photos are ever uploaded. Metadata, C2PA Content Credentials (APP11 / caBX / RIFF / BMFF), IPTC AI tags, PNG prompt chunks, post-EOF trailing bytes, and stealth alpha-LSB payloads are stripped and verified to 0 markers.",
    howItWorksNote:
      "Balanced and Deep modes also desynchronize pixel-level grids to disrupt invisible frequency watermarks. Visible watermarks are not modified, and proprietary neural watermarks (e.g. SynthID, WAM) are handled on a best-effort basis.",
    createdBy: "Created by",
  },

  es: {
    languageLabel: "Idioma",
    privacyBadge: "Ejecución local · Sin subidas",
    heroTitle: "Elimina marcas de agua ocultas de IA",
    heroSubtitle:
      "Borra credenciales C2PA, metadatos y marcas invisibles en píxeles de forma privada en tu navegador.",
    dropzoneTitle: "Arrastra fotos aquí, haz clic para buscar o pega",
    dropzoneSubtitle: "Sin límite de fotos ni tamaño · JPEG, PNG, WebP, AVIF",
    dropzoneAria: "Subir fotos para limpiar",
    alertUnsupported: '"{name}" se omitió — no es una imagen compatible.',
    alertEmpty: '"{name}" se omitió — el archivo está vacío.',
    modes: {
      "metadata-only": {
        label: "Solo metadatos",
        desc: "Elimina sin pérdida credenciales C2PA, EXIF, XMP, etiquetas IPTC de IA, prompts en PNG y bytes finales. Sin pérdida visual.",
      },
      balanced: {
        label: "Equilibrado",
        desc: "Elimina metadatos y C2PA, y aplica remuestreo subpíxel y micro-dither sutil para alterar marcas invisibles en cuadrícula.",
      },
      deep: {
        label: "Profundo",
        desc: "Máxima disrupción local mediante micro-deformación, suavizado espectral y recuantización DCT. Mejor esfuerzo frente a marcas neuronales.",
      },
    },
    optionsButton: "Opciones",
    formatLabel: "Formato",
    originalFormat: "Formato original",
    qualityLabel: "Calidad",
    unstampButton: "Limpiar",
    unstampAllButton: "Limpiar todo ({count})",
    cleaningButton: "Limpiando…",
    downloadButton: "Descargar",
    downloadAllButton: "Descargar todo ({count})",
    zippingButton: "Comprimiendo…",
    clearAllButton: "Borrar todo",
    queueCountSingle: "1 foto",
    queueCountPlural: "{count} fotos",
    queueCleanCount: "{count} limpias",
    scanningStatus: "Analizando…",
    cleanStatus: "Limpia ({count} marcadores restantes)",
    noMetadataStatus: "No se encontraron metadatos",
    metadataEntriesSingle: "1 entrada de metadatos",
    metadataEntriesPlural: "{count} entradas de metadatos",
    tagPromptData: "Datos de prompt",
    tagStealthLsb: "LSB oculto",
    tagTrailingBytes: "Bytes finales",
    detailsButton: "Detalles",
    hideButton: "Ocultar",
    detectedHints: "Indicios detectados:",
    compareTitle: "Comparar antes y después",
    removeLabel: "Eliminar",
    beforeLabel: "Antes",
    afterLabel: "Después",
    originalBadge: "Original",
    cleanBadge: "Limpia",
    losslessLabel: "Sin pérdida",
    markerWordSingle: "marcador",
    markerWordPlural: "marcadores",
    howItWorksToggle: "Cómo funciona Unstamp y capas de marcas de IA compatibles",
    howItWorksIntro:
      "Todo se ejecuta localmente en los Web Workers de tu navegador — nunca se sube ninguna foto. Se eliminan y verifican a 0 marcadores los metadatos, credenciales C2PA (APP11 / caBX / RIFF / BMFF), etiquetas IPTC de IA, chunks PNG, bytes post-EOF y cargas ocultas en el canal alfa.",
    howItWorksNote:
      "Los modos Equilibrado y Profundo también desincronizan las cuadrículas de píxeles para alterar marcas de frecuencia invisibles. Las marcas visibles no se modifican, y las marcas neuronales propietarias (como SynthID o WAM) se tratan como mejor esfuerzo.",
    createdBy: "Creado por",
  },

  ar: {
    languageLabel: "اللغة",
    privacyBadge: "يعمل محلياً · بدون رفع للملفات",
    heroTitle: "إزالة العلامات المائية المخفية للذكاء الاصطناعي",
    heroSubtitle:
      "احذف بيانات C2PA والبيانات الوصفية والعلامات المائية غير المرئية داخل البكسلات بخصوصية تامة في متصفحك.",
    dropzoneTitle: "اسحب الصور هنا، أو انقر للاختيار، أو الصقها",
    dropzoneSubtitle: "أي عدد من الصور · أي حجم · JPEG و PNG و WebP و AVIF",
    dropzoneAria: "اختر صوراً لتنظيفها",
    alertUnsupported: 'تم تخطي "{name}" — نوع الملف غير مدعوم.',
    alertEmpty: 'تم تخطي "{name}" — الملف فارغ.',
    modes: {
      "metadata-only": {
        label: "البيانات فقط",
        desc: "يحذف بيانات C2PA و EXIF و XMP ووسوم IPTC للذكاء الاصطناعي ونصوص PNG والبايتات الزائدة دون أي فقدان في الجودة.",
      },
      balanced: {
        label: "متوازن",
        desc: "يحذف كافة البيانات الوصفية و C2PA مع إعادة تشكيل دقيقة للبكسلات لتعطيل العلامات المائية الشبكية غير المرئية.",
      },
      deep: {
        label: "عميق",
        desc: "أقصى تشويش محلي باستخدام إزاحة دقيقة وتنعيم طيفي وإعادة ضغط DCT. أفضل محاولة ممكنة ضد العلامات العصبية.",
      },
    },
    optionsButton: "خيارات",
    formatLabel: "الصيغة",
    originalFormat: "الصيغة الأصلية",
    qualityLabel: "الجودة",
    unstampButton: "تنظيف",
    unstampAllButton: "تنظيف الكل ({count})",
    cleaningButton: "جاري التنظيف…",
    downloadButton: "تنزيل",
    downloadAllButton: "تنزيل الكل ({count})",
    zippingButton: "جاري الضغط…",
    clearAllButton: "مسح الكل",
    queueCountSingle: "صورة واحدة",
    queueCountPlural: "{count} صور",
    queueCleanCount: "{count} نظيفة",
    scanningStatus: "جاري الفحص…",
    cleanStatus: "نظيفة ({count} علامات متبقية)",
    noMetadataStatus: "لم يتم العثور على بيانات وصفية",
    metadataEntriesSingle: "بيان وصفي واحد",
    metadataEntriesPlural: "{count} بيانات وصفية",
    tagPromptData: "بيانات التوليد",
    tagStealthLsb: "بيانات ألفا مخفية",
    tagTrailingBytes: "بايتات زائدة",
    detailsButton: "التفاصيل",
    hideButton: "إخفاء",
    detectedHints: "الأدوات المكتشفة:",
    compareTitle: "مقارنة قبل وبعد",
    removeLabel: "إزالة",
    beforeLabel: "قبل",
    afterLabel: "بعد",
    originalBadge: "الأصلية",
    cleanBadge: "النظيفة",
    losslessLabel: "بدون فقدان",
    markerWordSingle: "علامة",
    markerWordPlural: "علامات",
    howItWorksToggle: "كيف يعمل Unstamp وطبقات العلامات المدعومة",
    howItWorksIntro:
      "تتم جميع العمليات محلياً داخل متصفحك عبر Web Workers دون رفع أي صورة إلى أي خادم. يتم حذف بيانات C2PA (APP11 / caBX / RIFF / BMFF) ووسوم IPTC للذكاء الاصطناعي وبيانات PNG والبايتات الزائدة والتحقق من خلو الملف تماماً.",
    howItWorksNote:
      "يعمل الوضعان المتوازن والعميق أيضاً على تعطيل العلامات الترددية غير المرئية في البكسلات. لا يتم تعديل العلامات المرئية، وتُعالج العلامات العصبية الخاصة مثل SynthID و WAM بأفضل جهد ممكن محلياً.",
    createdBy: "تم التطوير بواسطة",
  },

  fr: {
    languageLabel: "Langue",
    privacyBadge: "Exécution locale · Aucun envoi",
    heroTitle: "Supprimez les filigranes IA invisibles",
    heroSubtitle:
      "Effacez les identifiants C2PA, métadonnées et filigranes invisibles dans les pixels directement dans votre navigateur.",
    dropzoneTitle: "Déposez vos photos ici, cliquez pour parcourir ou collez",
    dropzoneSubtitle: "Nombre et taille illimités · JPEG, PNG, WebP, AVIF",
    dropzoneAria: "Importer des photos à nettoyer",
    alertUnsupported: '"{name}" ignoré — format d\'image non pris en charge.',
    alertEmpty: '"{name}" ignoré — le fichier est vide.',
    modes: {
      "metadata-only": {
        label: "Métadonnées seules",
        desc: "Supprime sans perte C2PA, EXIF, XMP, balises IPTC IA, prompts PNG et octets finaux. Aucune perte visuelle.",
      },
      balanced: {
        label: "Équilibré",
        desc: "Supprime toutes les métadonnées/C2PA et applique un rééchantillonnage sous-pixel et micro-dither pour perturber les grilles invisibles.",
      },
      deep: {
        label: "Profond",
        desc: "Perturbation locale maximale par micro-déformation, lissage spectral et requantification DCT. Meilleur effort contre les filigranes neuronaux.",
      },
    },
    optionsButton: "Options",
    formatLabel: "Format",
    originalFormat: "Format d'origine",
    qualityLabel: "Qualité",
    unstampButton: "Nettoyer",
    unstampAllButton: "Tout nettoyer ({count})",
    cleaningButton: "Nettoyage…",
    downloadButton: "Télécharger",
    downloadAllButton: "Tout télécharger ({count})",
    zippingButton: "Création ZIP…",
    clearAllButton: "Tout effacer",
    queueCountSingle: "1 photo",
    queueCountPlural: "{count} photos",
    queueCleanCount: "{count} nettoyées",
    scanningStatus: "Analyse…",
    cleanStatus: "Propre ({count} marqueurs restants)",
    noMetadataStatus: "Aucune métadonnée détectée",
    metadataEntriesSingle: "1 entrée de métadonnées",
    metadataEntriesPlural: "{count} entrées de métadonnées",
    tagPromptData: "Données de prompt",
    tagStealthLsb: "LSB furtif",
    tagTrailingBytes: "Octets finaux",
    detailsButton: "Détails",
    hideButton: "Masquer",
    detectedHints: "Indices détectés :",
    compareTitle: "Comparer avant et après",
    removeLabel: "Retirer",
    beforeLabel: "Avant",
    afterLabel: "Après",
    originalBadge: "Originale",
    cleanBadge: "Nettoyée",
    losslessLabel: "Sans perte",
    markerWordSingle: "marqueur",
    markerWordPlural: "marqueurs",
    howItWorksToggle: "Fonctionnement d'Unstamp et couches de filigranes IA",
    howItWorksIntro:
      "Tout s'exécute localement dans les Web Workers de votre navigateur — aucune photo n'est envoyée sur un serveur. Les métadonnées, C2PA (APP11 / caBX / RIFF / BMFF), balises IPTC IA, blocs PNG, octets post-EOF et données LSB alpha sont supprimés et vérifiés à 0 marqueur.",
    howItWorksNote:
      "Les modes Équilibré et Profond désynchronisent aussi les grilles de pixels pour perturber les filigranes fréquentiels invisibles. Les filigranes visibles ne sont pas modifiés, et les filigranes neuronaux propriétaires (ex. SynthID, WAM) sont traités au mieux.",
    createdBy: "Créé par",
  },

  de: {
    languageLabel: "Sprache",
    privacyBadge: "Lokal im Browser · Kein Upload",
    heroTitle: "Versteckte KI-Wasserzeichen entfernen",
    heroSubtitle:
      "Entferne C2PA Content Credentials, Metadaten und unsichtbare Pixel-Wasserzeichen privat direkt im Browser.",
    dropzoneTitle: "Fotos hier ablegen, auswählen oder einfügen",
    dropzoneSubtitle: "Beliebige Anzahl & Größe · JPEG, PNG, WebP, AVIF",
    dropzoneAria: "Fotos zum Bereinigen auswählen",
    alertUnsupported: '"{name}" übersprungen — kein unterstütztes Bildformat.',
    alertEmpty: '"{name}" übersprungen — Datei ist leer.',
    modes: {
      "metadata-only": {
        label: "Nur Metadaten",
        desc: "Entfernt verlustfrei C2PA, EXIF, XMP, IPTC-KI-Flags, PNG-Prompts und angehängte Bytes. Ohne sichtbaren Qualitätsverlust.",
      },
      balanced: {
        label: "Ausgewogen",
        desc: "Entfernt alle Metadaten & C2PA und nutzt subtiles Subpixel-Resampling sowie Micro-Dither gegen unsichtbare Raster-Wasserzeichen.",
      },
      deep: {
        label: "Tief",
        desc: "Maximale lokale Störung durch Micro-Warp, spektrale Glättung und neue DCT-Quantisierung. Best-Effort gegen neuronale Wasserzeichen.",
      },
    },
    optionsButton: "Optionen",
    formatLabel: "Format",
    originalFormat: "Originalformat",
    qualityLabel: "Qualität",
    unstampButton: "Bereinigen",
    unstampAllButton: "Alle bereinigen ({count})",
    cleaningButton: "Wird bereinigt…",
    downloadButton: "Herunterladen",
    downloadAllButton: "Alle laden ({count})",
    zippingButton: "ZIP wird erstellt…",
    clearAllButton: "Alle entfernen",
    queueCountSingle: "1 Foto",
    queueCountPlural: "{count} Fotos",
    queueCleanCount: "{count} sauber",
    scanningStatus: "Prüfe…",
    cleanStatus: "Sauber ({count} Marker übrig)",
    noMetadataStatus: "Keine Dateimetadaten gefunden",
    metadataEntriesSingle: "1 Metadaten-Eintrag",
    metadataEntriesPlural: "{count} Metadaten-Einträge",
    tagPromptData: "Prompt-Daten",
    tagStealthLsb: "Stealth-LSB",
    tagTrailingBytes: "Anhang-Bytes",
    detailsButton: "Details",
    hideButton: "Ausblenden",
    detectedHints: "Erkannte Hinweise:",
    compareTitle: "Vorher & Nachher vergleichen",
    removeLabel: "Entfernen",
    beforeLabel: "Vorher",
    afterLabel: "Nachher",
    originalBadge: "Original",
    cleanBadge: "Bereinigt",
    losslessLabel: "Verlustfrei",
    markerWordSingle: "Marker",
    markerWordPlural: "Marker",
    howItWorksToggle: "Wie Unstamp funktioniert & unterstützte KI-Ebenen",
    howItWorksIntro:
      "Alles läuft lokal in den Web Workern deines Browsers — es werden keine Fotos hochgeladen. Metadaten, C2PA (APP11 / caBX / RIFF / BMFF), IPTC-KI-Tags, PNG-Chunks, Post-EOF-Bytes und Alpha-LSB-Daten werden vollständig entfernt und auf 0 Marker geprüft.",
    howItWorksNote:
      "Ausgewogen und Tief desynchronisieren zusätzlich Pixelraster, um unsichtbare Frequenz-Wasserzeichen zu stören. Sichtbare Wasserzeichen bleiben unberührt; proprietäre neuronale Wasserzeichen (z. B. SynthID, WAM) werden nach Best-Effort behandelt.",
    createdBy: "Erstellt von",
  },

  pt: {
    languageLabel: "Idioma",
    privacyBadge: "Execução local · Zero uploads",
    heroTitle: "Remova marcas d'água ocultas de IA",
    heroSubtitle:
      "Remova credenciais C2PA, metadados e marcas d'água invisíveis nos pixels com privacidade direto no navegador.",
    dropzoneTitle: "Solte fotos aqui, clique para escolher ou cole",
    dropzoneSubtitle: "Quantas fotos quiser · Qualquer tamanho · JPEG, PNG, WebP, AVIF",
    dropzoneAria: "Enviar fotos para limpar",
    alertUnsupported: '"{name}" ignorado — imagem não suportada.',
    alertEmpty: '"{name}" ignorado — o arquivo está vazio.',
    modes: {
      "metadata-only": {
        label: "Só metadados",
        desc: "Remove sem perdas credenciais C2PA, EXIF, XMP, tags IPTC de IA, prompts em PNG e bytes finais. Sem perda visual.",
      },
      balanced: {
        label: "Equilibrado",
        desc: "Remove todos os metadados e C2PA, além de aplicar reamostragem subpixel e micro-dither para desorganizar grades invisíveis.",
      },
      deep: {
        label: "Profundo",
        desc: "Máxima disrupção local com micro-deformação, suavização espectral e nova quantização DCT. Melhor esforço contra marcas neurais.",
      },
    },
    optionsButton: "Opções",
    formatLabel: "Formato",
    originalFormat: "Formato original",
    qualityLabel: "Qualidade",
    unstampButton: "Limpar",
    unstampAllButton: "Limpar tudo ({count})",
    cleaningButton: "Limpando…",
    downloadButton: "Baixar",
    downloadAllButton: "Baixar tudo ({count})",
    zippingButton: "Compactando…",
    clearAllButton: "Limpar fila",
    queueCountSingle: "1 foto",
    queueCountPlural: "{count} fotos",
    queueCleanCount: "{count} limpas",
    scanningStatus: "Analisando…",
    cleanStatus: "Limpa ({count} marcadores restantes)",
    noMetadataStatus: "Nenhum metadado encontrado",
    metadataEntriesSingle: "1 entrada de metadados",
    metadataEntriesPlural: "{count} entradas de metadados",
    tagPromptData: "Dados de prompt",
    tagStealthLsb: "LSB oculto",
    tagTrailingBytes: "Bytes extras",
    detailsButton: "Detalhes",
    hideButton: "Ocultar",
    detectedHints: "Sinais detectados:",
    compareTitle: "Comparar antes e depois",
    removeLabel: "Remover",
    beforeLabel: "Antes",
    afterLabel: "Depois",
    originalBadge: "Original",
    cleanBadge: "Limpa",
    losslessLabel: "Sem perdas",
    markerWordSingle: "marcador",
    markerWordPlural: "marcadores",
    howItWorksToggle: "Como o Unstamp funciona e camadas de IA suportadas",
    howItWorksIntro:
      "Tudo roda localmente nos Web Workers do seu navegador — nenhuma foto é enviada a servidores. Metadados, C2PA (APP11 / caBX / RIFF / BMFF), tags IPTC de IA, chunks PNG, bytes pós-EOF e LSB no canal alfa são removidos e verificados com 0 marcadores.",
    howItWorksNote:
      "Os modos Equilibrado e Profundo também dessincronizam grades de pixels para afetar marcas de frequência invisíveis. Marcas visíveis não são alteradas, e marcas neurais proprietárias (como SynthID e WAM) são tratadas em melhor esforço.",
    createdBy: "Criado por",
  },

  ja: {
    languageLabel: "言語",
    privacyBadge: "ローカル処理 · アップロード不要",
    heroTitle: "目に見えないAI透かしを削除",
    heroSubtitle:
      "C2PAコンテンツ認証情報、メタデータ、不可視ピクセル透かしをブラウザ内だけで安全に除去します。",
    dropzoneTitle: "写真をドロップ、クリックして選択、または貼り付け",
    dropzoneSubtitle: "枚数・サイズ無制限 · JPEG, PNG, WebP, AVIF",
    dropzoneAria: "クリーニングする写真を選択",
    alertUnsupported: '"{name}" は未対応の形式のためスキップされました。',
    alertEmpty: '"{name}" は空のファイルのためスキップされました。',
    modes: {
      "metadata-only": {
        label: "メタデータのみ",
        desc: "C2PA、EXIF、XMP、IPTC AIタグ、PNGプロンプト、末尾バイトを無劣化で除去。画質劣化なし。",
      },
      balanced: {
        label: "バランス",
        desc: "全メタデータとC2PAを削除し、微細なサブピクセル再サンプリングとマイクロディザで格子状の不可視透かしを撹乱します。",
      },
      deep: {
        label: "ディープ",
        desc: "微細ワープ、スペクトル平滑化、DCT再量子化による最大のローカル処理。ニューラル透かしに対してはベストエフォートです。",
      },
    },
    optionsButton: "設定",
    formatLabel: "形式",
    originalFormat: "元の形式",
    qualityLabel: "品質",
    unstampButton: "除去",
    unstampAllButton: "すべて除去 ({count})",
    cleaningButton: "処理中…",
    downloadButton: "保存",
    downloadAllButton: "一括保存 ({count})",
    zippingButton: "ZIP作成中…",
    clearAllButton: "すべて削除",
    queueCountSingle: "1枚の写真",
    queueCountPlural: "{count}枚の写真",
    queueCleanCount: "{count}枚完了",
    scanningStatus: "スキャン中…",
    cleanStatus: "クリーン（残り{count}件）",
    noMetadataStatus: "メタデータは検出されませんでした",
    metadataEntriesSingle: "メタデータ 1件",
    metadataEntriesPlural: "メタデータ {count}件",
    tagPromptData: "生成プロンプト",
    tagStealthLsb: "ステルスLSB",
    tagTrailingBytes: "末尾データ",
    detailsButton: "詳細",
    hideButton: "閉じる",
    detectedHints: "検出されたツール:",
    compareTitle: "処理前後の比較",
    removeLabel: "削除",
    beforeLabel: "処理前",
    afterLabel: "処理後",
    originalBadge: "元画像",
    cleanBadge: "処理後",
    losslessLabel: "ロスレス",
    markerWordSingle: "件",
    markerWordPlural: "件",
    howItWorksToggle: "Unstampの仕組みと対応するAI透かしレイヤー",
    howItWorksIntro:
      "すべての処理はブラウザ内のWeb Workerで完結し、画像がサーバーに送信されることはありません。メタデータ、C2PA (APP11 / caBX / RIFF / BMFF)、IPTC AIタグ、PNGチャンク、EOF後データ、アルファLSBを除去し、残存0件を検証します。",
    howItWorksNote:
      "バランスおよびディープモードではピクセル格子を非同期化して不可視の周波数透かしを撹乱します。可視透かしは対象外であり、SynthIDやWAMなどの独自ニューラル透かしはベストエフォート対応となります。",
    createdBy: "制作:",
  },

  zh: {
    languageLabel: "语言",
    privacyBadge: "本地运行 · 零上传",
    heroTitle: "移除隐藏的 AI 水印",
    heroSubtitle:
      "直接在浏览器中私密清除 C2PA 内容凭证、元数据与不可见像素水印，照片永不离开你的设备。",
    dropzoneTitle: "拖放照片到此处、点击选择或直接粘贴",
    dropzoneSubtitle: "不限数量与大小 · JPEG、PNG、WebP、AVIF",
    dropzoneAria: "选择要清理的照片",
    alertUnsupported: '已跳过 "{name}" — 不支持的图片格式。',
    alertEmpty: '已跳过 "{name}" — 文件为空。',
    modes: {
      "metadata-only": {
        label: "仅元数据",
        desc: "无损清除 C2PA 凭证、EXIF、XMP、IPTC AI 标记、PNG 提示词和尾部字节，零画质损失。",
      },
      balanced: {
        label: "均衡",
        desc: "清除所有元数据与 C2PA，并结合细微亚像素重采样与微抖动来破坏不可见网格水印。",
      },
      deep: {
        label: "深度",
        desc: "通过微形变、频谱平滑与重新 DCT 量化实现最大本地扰动；针对神经水印尽力削弱。",
      },
    },
    optionsButton: "选项",
    formatLabel: "格式",
    originalFormat: "保持原格式",
    qualityLabel: "画质",
    unstampButton: "清理",
    unstampAllButton: "全部清理 ({count})",
    cleaningButton: "正在清理…",
    downloadButton: "下载",
    downloadAllButton: "打包下载 ({count})",
    zippingButton: "正在打包…",
    clearAllButton: "清空全部",
    queueCountSingle: "1 张照片",
    queueCountPlural: "{count} 张照片",
    queueCleanCount: "已清理 {count} 张",
    scanningStatus: "正在扫描…",
    cleanStatus: "已清理（剩余 {count} 项标记）",
    noMetadataStatus: "未发现文件元数据",
    metadataEntriesSingle: "1 项元数据",
    metadataEntriesPlural: "{count} 项元数据",
    tagPromptData: "生成参数",
    tagStealthLsb: "隐写 LSB",
    tagTrailingBytes: "尾部字节",
    detailsButton: "详情",
    hideButton: "收起",
    detectedHints: "检测到的工具：",
    compareTitle: "前后对比",
    removeLabel: "移除",
    beforeLabel: "处理前",
    afterLabel: "处理后",
    originalBadge: "原图",
    cleanBadge: "已清理",
    losslessLabel: "无损",
    markerWordSingle: "项标记",
    markerWordPlural: "项标记",
    howItWorksToggle: "Unstamp 工作原理及支持的 AI 水印层",
    howItWorksIntro:
      "所有处理均在浏览器的 Web Worker 中本地完成，绝不上传任何照片。工具会彻底清除元数据、C2PA（APP11 / caBX / RIFF / BMFF）、IPTC AI 标记、PNG 文本块、EOF 后附字节及 Alpha 通道隐写，并验证清零。",
    howItWorksNote:
      "均衡与深度模式还会打乱像素网格同步以破坏不可见频域水印。可见水印不在处理范围内；对于 SynthID、WAM 等专有神经水印，本地处理仅作尽力削弱。",
    createdBy: "作者",
  },
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  if (!value) return false;
  return LOCALE_OPTIONS.some((opt) => opt.code === value);
}

export function getLocaleDir(locale: Locale): "ltr" | "rtl" {
  return LOCALE_OPTIONS.find((opt) => opt.code === locale)?.dir ?? "ltr";
}

export function detectBrowserLocale(
  languages?: readonly string[] | null
): Locale {
  const list =
    languages ??
    (typeof navigator !== "undefined"
      ? navigator.languages?.length
        ? navigator.languages
        : [navigator.language]
      : []);

  for (const raw of list) {
    if (!raw) continue;
    const base = raw.toLowerCase().split("-")[0];
    if (isSupportedLocale(base)) {
      return base;
    }
  }
  return "en";
}

export function fmt(
  template: string,
  vars: Record<string, string | number>
): string {
  let result = template;
  for (const [k, v] of Object.entries(vars)) {
    result = result.replaceAll(`{${k}}`, String(v));
  }
  return result;
}
