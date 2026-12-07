// [2026-12-07] [TPlexity, Beginner, i18n, EN, DE] - Organized by Gemini

export const BEGINNER_TRANSLATIONS = Object.freeze({
  en: Object.freeze({
    page_title: 'TPlexity ONNX — Beginner Edition | Interactive 3-Layer Bio-AI Playground',
    page_desc: 'Explore how a brainless organism makes smart decisions across 3 visual neural layers: cut wires, test live reactions with sound, and save your own Plex.ONNX or PlexInV.gguf model in one click.',
    badge_edition: 'Beginner',
    sub_tagline: 'Understand AI through nature — wire & save 3 live layers',
    nav_pro: 'PRO Workbench',
    nav_pro_tip: 'Switch to PRO Custom Neural Network & ONNX Workbench',
    btn_save_onnx: 'Save Plex.ONNX',
    btn_save_onnx_tip: 'Save current 3-layer model as Plex.ONNX',
    btn_save_gguf: 'Save PlexInV.gguf',
    btn_save_gguf_tip: 'Save weights as PlexInV.gguf',
    btn_studio: 'run-onnx Studio ↗',
    btn_sound: 'Sound',
    btn_sound_on: 'Sound ON',
    btn_intro: 'Intro',
    btn_skip_intro: 'Start Studio',

    // Toolbar & Stage
    view_hybrid: 'Organism + Layers',
    view_dag: '3-Layer Net',
    view_bio: 'Organism Only',
    tool_select: 'Drag',
    tool_cut: 'Cut',
    tool_pause: 'Pause',
    tool_wire: 'Connect',
    btn_test_loop: 'Test Loop',
    btn_reset: 'Reset',
    badge_ready: 'Net Ready · 3 Layers Active',
    badge_loop: 'Loop Blocked',
    badge_modified: '{cuts} Cut · {pauses} Paused',

    // Canvas Column Headers & Wire Tags
    col_in: 'INPUT · SENSES',
    col_l1: 'LAYER 1 · SIGNALS',
    col_l2: 'LAYER 2 · MECHANICS',
    col_l3: 'LAYER 3 · ACTION',
    tag_cut: 'CUT',
    tag_paused: 'PAUSED',
    tag_delay: 'DELAY (t-1)',

    // Canvas Nodes (Label, Sublabel, Hover Explanation)
    n0_l: 'Compass',
    n0_s: 'Input 1',
    n0_i: 'INPUT · Compass Crystals: sense gravity. Cut this wire and the organism loses direction immediately!',
    n1_l: 'Warmth',
    n1_s: 'Input 2',
    n1_i: 'INPUT · Thermal Sensors: detect tiny temperature gradients and guide navigation.',
    n2_l: 'Algae',
    n2_s: 'Input 3',
    n2_i: 'INPUT · Food Detection: triggers the feeding wave, pauses cilia, and opens the feeding pocket.',
    n3_l: 'Stress',
    n3_s: 'Input 4',
    n3_i: 'INPUT · Touch / Stress: immediately triggers protective contraction across the body.',
    nb_l: 'Sense Bus',
    nb_s: '4 Inputs',
    nb_i: 'INPUT BUS: bundles all 4 sensory channels and feeds them into Layer 1.',
    ni_l: 'Prior State',
    ni_s: 'Step t-1',
    ni_i: 'MEMORY INPUT: feeds the previous chemical state safely back into Layer 1.',
    np_l: 'Layer 1 · Signals',
    np_s: '4 Messengers',
    np_i: 'LAYER 1 (Signal Hub): combines senses + memory into 4 chemical messengers (ELP, SIFGa, FFNPa, LF).',
    no_l: 'Memory',
    no_s: 'Buffer',
    no_i: 'MEMORY OUTPUT: stores Layer 1 signals for the next time step without causing an infinite loop.',
    nm_l: 'Layer 2 · Mechanics',
    nm_s: '4 Actuators',
    nm_i: 'LAYER 2 (Body Mechanics): drives cilia propulsion, protective tension, feeding pocket, and rim steering.',
    nf_l: 'Swarm Pulse',
    nf_s: 'Average',
    nf_i: 'LAYER 3a (Pulse Consensus): averages overall mechanical activity across the body.',
    na_l: 'Layer 3 · Action',
    na_s: '4 Behaviors',
    na_i: 'LAYER 3 (Decision Output): selects the dominant behavior — Glide, Steer, Feed, or Protect.',

    // Wire Hover & Inspector Messages
    wire_hover: 'Wire "{name}" ({state}): Click to toggle (Cut / Pause / Active).',
    wire_connect_pick: 'Connect: Source "{name}" selected — now tap a target node.',
    state_active: 'Active',
    state_cut: 'Cut',
    state_paused: 'Paused',
    insp_default: 'Tip: Hover or tap any node or wire for a plain-language explanation · Click any wire to Cut / Pause · 2-finger zoom & node drag active.',
    insp_modified: 'Modified Net: {cuts} cut, {pauses} paused. Click "Save Plex.ONNX" above to download your exact custom wiring!',
    insp_loop_err: 'Direct infinite loop detected! Saving is protected — cut the red backward wire or press Reset.',
    insp_shape_err: 'Incompatible connection between "{src}" and "{dst}".',

    // Right Console (Scenarios, Inputs, Forward-Ordered L1 -> L2 -> L3)
    sec1_title: '1. Pick a Scenario',
    chk_live: 'Live Pulse (t+1)',
    p_nav_t: 'Find Direction',
    p_nav_s: 'Compass & warmth -> steer to target',
    p_cut_t: 'Cut the Compass!',
    p_cut_s: 'Wire severed -> unsteered gliding',
    p_eat_t: 'Feed Algae',
    p_eat_s: 'Cilia pause -> feeding pocket opens',
    p_def_t: 'Protective Mode',
    p_def_s: 'Alarm signal -> rapid body contraction',

    sec2_title: '2. Inputs (Input Layer)',
    s0_lbl: 'Gravity (Compass)',
    s1_lbl: 'Warmth',
    s2_lbl: 'Food (Algae)',
    s3_lbl: 'Touch / Stress',

    sec3_title: '3. All 3 Layers Live (L1 -> L2 -> L3)',
    tab_all: 'All',
    tab_l1: 'L1 Signals',
    tab_l2: 'L2 Mechanics',
    tab_l3: 'L3 Action',
    l1_head: 'Layer 1 · Chemical Messengers (Peptide Signals)',
    l2_head: 'Layer 2 · Body Mechanics',
    l3_head: 'Layer 3 · Decision (Output)',

    l1_0: 'ELP (Stop Signal)',
    l1_1: 'SIFGa (Alarm)',
    l1_2: 'FFNPa (Feed Pause)',
    l1_3: 'LF (Compass Signal)',
    l2_0: 'Cilia Drive',
    l2_1: 'Protective Tension',
    l2_2: 'Feeding Pocket',
    l2_3: 'Rim Steering',
    l3_0: 'Relaxed Gliding',
    l3_1: 'Steer to Target',
    l3_2: 'Feed on Algae',
    l3_3: 'Protective Mode',

    // 3 Bottom Visual Guide Cards
    g1_tag: 'INPUT -> LAYER 1',
    g1_title: 'Senses Become Signals',
    g1_body: 'Gravity, warmth, algae, and touch trigger four chemical messengers in Layer 1 — with zero brain or neurons. The dashed memory loop preserves state across steps.',
    g2_tag: 'LAYER 1 -> LAYER 2',
    g2_title: 'Signals Drive the Body',
    g2_body: 'Layer 2 translates chemical messengers into physical motion: cilia gliding, rapid protective contraction, opening a feeding pocket, and rim steering.',
    g3_tag: 'LAYER 2 -> LAYER 3 & PRO',
    g3_title: 'Decision, Export & PRO Mode',
    g3_body: 'Layer 3 chooses the winning behavior. Cut wires and click Save Plex.ONNX — or switch to PRO Workbench in the top bar to add your own custom layers and edit weight matrices!',

    toast_onnx: 'Plex.ONNX saved — drag & drop it directly into run-onnx.github.io!',
    toast_gguf: 'PlexInV.gguf saved!',
    footer_copy: '© 2026 Michael Barlozewski · TPlexity ONNX Beginner Edition',
    footer_pro_link: 'Open PRO Neural Network Workbench'
  }),

  de: Object.freeze({
    page_title: 'TPlexity ONNX — Beginner-Edition | Interaktives 3-Layer Bio-KI Studio',
    page_desc: 'Entdecke visuell, wie ein Wesen ohne Gehirn über 3 Layer kluge Entscheidungen trifft: Drähte kappen, Reaktionen mit Sound testen und dein Plex.ONNX oder PlexInV.gguf Modell mit einem Klick speichern.',
    badge_edition: 'Beginner',
    sub_tagline: 'Verstehe KI durch Natur — 3 Layer live verdrahten & speichern',
    nav_pro: 'PRO Werkbank',
    nav_pro_tip: 'Zur PRO-Version mit eigenem Layer-Builder & Gewichts-Editor wechseln',
    btn_save_onnx: 'Plex.ONNX speichern',
    btn_save_onnx_tip: 'Aktuelles 3-Layer-Modell als Plex.ONNX speichern',
    btn_save_gguf: 'PlexInV.gguf speichern',
    btn_save_gguf_tip: 'Gewichte als PlexInV.gguf speichern',
    btn_studio: 'run-onnx Studio ↗',
    btn_sound: 'Sound',
    btn_sound_on: 'Sound AN',
    btn_intro: 'Intro',
    btn_skip_intro: 'Studio starten',

    // Toolbar & Stage
    view_hybrid: 'Wesen + Layer',
    view_dag: '3-Layer-Netz',
    view_bio: 'Nur Wesen',
    tool_select: 'Ziehen',
    tool_cut: 'Kappen',
    tool_pause: 'Pause',
    tool_wire: 'Verbinden',
    btn_test_loop: 'Schleife testen',
    btn_reset: 'Reset',
    badge_ready: 'Netz bereit · 3 Layer aktiv',
    badge_loop: 'Schleife blockiert',
    badge_modified: '{cuts} Cut · {pauses} Pause',

    // Canvas Column Headers & Wire Tags
    col_in: 'INPUT · SINNE',
    col_l1: 'LAYER 1 · SIGNALE',
    col_l2: 'LAYER 2 · MECHANIK',
    col_l3: 'LAYER 3 · AKTION',
    tag_cut: 'GEKAPPT',
    tag_paused: 'PAUSE',
    tag_delay: 'TAKT (t-1)',

    // Canvas Nodes
    n0_l: 'Kompass',
    n0_s: 'Input 1',
    n0_i: 'INPUT · Kompass-Kristalle: spüren Schwerkraft. Kappe diesen Draht, und das Wesen verliert sofort die Richtung!',
    n1_l: 'Wärme',
    n1_s: 'Input 2',
    n1_i: 'INPUT · Wärme-Sensoren: spüren feinste Temperatur-Unterschiede und helfen bei der Richtung.',
    n2_l: 'Algen',
    n2_s: 'Input 3',
    n2_i: 'INPUT · Futter-Erkennung: löst die Fress-Welle aus, stoppt die Zilien und öffnet die Futtertasche.',
    n3_l: 'Stress',
    n3_s: 'Input 4',
    n3_i: 'INPUT · Berührung / Gefahr: aktiviert sofort den Schutz-Modus und zieht den Körper zusammen.',
    nb_l: 'Sinnes-Bus',
    nb_s: '4 Eingänge',
    nb_i: 'INPUT-BÜNDEL: fasst alle 4 Sinne zusammen und leitet sie an Layer 1 weiter.',
    ni_l: 'Vor-Zustand',
    ni_s: 'Takt t-1',
    ni_i: 'GEDÄCHTNIS-EINGANG: liefert das vorherige Signal als sichere Rückkopplung an Layer 1.',
    np_l: 'Layer 1 · Signale',
    np_s: '4 Botenstoffe',
    np_i: 'LAYER 1 (Signal-Hub): verrechnet Sinne + Gedächtnis zu 4 chemischen Signalen (ELP, SIFGa, FFNPa, LF).',
    no_l: 'Gedächtnis',
    no_s: 'Speicher',
    no_i: 'GEDÄCHTNIS-AUSGANG: merkt sich Layer 1 für den nächsten Zeitschritt (ohne Endlosschleife!).',
    nm_l: 'Layer 2 · Mechanik',
    nm_s: '4 Muskeln/Zilien',
    nm_i: 'LAYER 2 (Körper-Mechanik): steuert Zilien-Antrieb, Schutz-Spannung, Futtertasche und Rand-Lenkung.',
    nf_l: 'Schwarm-Takt',
    nf_s: 'Mittelwert',
    nf_i: 'LAYER 3a (Takt-Abgleich): misst die Gesamt-Aktivität aller Körperteile und gleicht sie ab.',
    na_l: 'Layer 3 · Aktion',
    na_s: '4 Verhalten',
    na_i: 'LAYER 3 (Entscheidung): wählt das stärkste Verhalten — Gleiten, Steuern, Fressen oder Schutz.',

    // Wire Hover & Inspector Messages
    wire_hover: 'Draht „{name}“ ({state}): Klicke zum Umschalten (Kappen / Pausieren / Aktiv).',
    wire_connect_pick: 'Verbinden: Startknoten „{name}“ gewählt — tippe jetzt auf einen Zielknoten.',
    state_active: 'Aktiv',
    state_cut: 'Gekappt',
    state_paused: 'Pausiert',
    insp_default: 'Tipp: Fahre über einen Knoten oder Draht für eine Erklärung · Klicke auf einen Draht zum Kappen / Pausieren · 2-Finger-Zoom & Knoten-Drag aktiv.',
    insp_modified: 'Geändertes Netz: {cuts} gekappt, {pauses} pausiert. Klicke oben auf „Plex.ONNX speichern“, um genau diese Schaltung herunterzuladen!',
    insp_loop_err: 'Direkte Endlosschleife erkannt! Speichern ist geschützt — kappe die rote Rückverbindung oder drücke Reset.',
    insp_shape_err: 'Verbindung „{src} -> {dst}“ passt nicht zusammen.',

    // Right Console
    sec1_title: '1. Szenario wählen',
    chk_live: 'Eigenleben (Takt)',
    p_nav_t: 'Richtung finden',
    p_nav_s: 'Kompass & Wärme -> Ziel ansteuern',
    p_cut_t: 'Kompass kappen!',
    p_cut_s: 'Draht getrennt -> zielloses Gleiten',
    p_eat_t: 'Algen füttern',
    p_eat_s: 'Zilien stoppen -> Futtertasche öffnet',
    p_def_t: 'Schutz-Modus',
    p_def_s: 'Alarm-Signal -> Körper zieht sich ein',

    sec2_title: '2. Eingänge (Input-Layer)',
    s0_lbl: 'Schwerkraft (Kompass)',
    s1_lbl: 'Wärme',
    s2_lbl: 'Futter (Algen)',
    s3_lbl: 'Berührung / Stress',

    sec3_title: '3. Alle 3 Layer live (L1 -> L2 -> L3)',
    tab_all: 'Alle',
    tab_l1: 'L1 Signale',
    tab_l2: 'L2 Mechanik',
    tab_l3: 'L3 Aktion',
    l1_head: 'Layer 1 · Botenstoffe (Peptid-Signale)',
    l2_head: 'Layer 2 · Körper-Mechanik',
    l3_head: 'Layer 3 · Entscheidung (Output)',

    l1_0: 'ELP (Stopp-Signal)',
    l1_1: 'SIFGa (Alarm)',
    l1_2: 'FFNPa (Fress-Pause)',
    l1_3: 'LF (Kompass-Signal)',
    l2_0: 'Zilien-Antrieb',
    l2_1: 'Schutz-Spannung',
    l2_2: 'Futter-Tasche',
    l2_3: 'Rand-Lenkung',
    l3_0: 'Entspannt gleiten',
    l3_1: 'Ziel ansteuern',
    l3_2: 'Algen fressen',
    l3_3: 'Schutz-Modus',

    // 3 Bottom Visual Guide Cards
    g1_tag: 'INPUT -> LAYER 1',
    g1_title: 'Sinne werden zu Signalen',
    g1_body: 'Schwerkraft, Wärme, Algen und Stress lösen im ersten Layer vier chemische Botenstoffe aus — ganz ohne Gehirn. Über das gestrichelte Gedächtnis bleiben Signale kurz erhalten.',
    g2_tag: 'LAYER 1 -> LAYER 2',
    g2_title: 'Signale steuern den Körper',
    g2_body: 'Der zweite Layer übersetzt die Signale in echte Bewegung: Härchen zum Gleiten, Zusammenziehen bei Gefahr, eine Futtertasche zum Fressen und Rand-Lenkung zum Steuern.',
    g3_tag: 'LAYER 2 -> LAYER 3 & PRO',
    g3_title: 'Entscheidung, Export & PRO-Modus',
    g3_body: 'Im dritten Layer entsteht das sichtbare Verhalten. Kappe Drähte und speichere Plex.ONNX — oder wechsle oben in die PRO Werkbank, um eigene Layer und Gewichte frei zu bauen!',

    toast_onnx: 'Plex.ONNX gespeichert — zieh die Datei direkt in run-onnx.github.io!',
    toast_gguf: 'PlexInV.gguf gespeichert!',
    footer_copy: '© 2026 Michael Barlozewski · TPlexity ONNX Beginner-Edition',
    footer_pro_link: 'Zur PRO Neural Network Werkbank wechseln'
  })
});

export function detectBeginnerLanguage() {
  try {
    const saved = localStorage.getItem('tplexity_lang');
    if (saved === 'en' || saved === 'de') return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined') {
    const list = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'en'];
    if (String(list[0] || 'en').toLowerCase().startsWith('de')) return 'de';
  }
  return 'en';
}

export function tb(lang, key, vars = null) {
  const dict = BEGINNER_TRANSLATIONS[lang] || BEGINNER_TRANSLATIONS.en;
  let str = dict[key] ?? BEGINNER_TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
