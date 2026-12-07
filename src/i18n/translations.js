// [2026-12-07] [TPlexity, i18n, EN, DE, Translations] - Organized by Gemini

export const TRANSLATIONS = Object.freeze({
  en: Object.freeze({
    app_title: 'TPlexity ONNX - GM',
    app_tagline: 'Learn ONNX Through Nature — Interactive Neural Network Workbench',
    intro_skip: 'Tap or Click anywhere to enter Workbench',
    mode_template: 'Template',
    mode_free: 'Free-Mode',
    nav_beginner: 'Beginner',
    nav_beginner_tip: 'Switch to Beginner 3-Layer Bio-Studio',
    mode_template_full: 'Tplax Template (Plex.ONNX)',
    mode_free_full: 'Free-Mode (Custom NN Workbench)',
    lang_en: 'EN',
    lang_de: 'DE',

    // About Modal
    about_heading: 'TPlexity ONNX - GM — Learn ONNX Through Nature',
    about_desc: 'A 100% client-side, zero-backend neural network & ONNX Opset-17 engineering workbench. Explore the peer-reviewed 3-layer Trichoplax adhaerens reference graph or build, wire, validate, and export your own custom multi-layer neural architectures to ONNX and GGUF v3.',
    about_credit_prefix: 'A project by',
    about_author_name: 'Michael Barlozewski',
    about_studio_prefix: 'Test exported ONNX models in',
    about_studio_name: 'run-onnx.github.io',
    about_replay_intro: 'Replay Intro Animation',
    about_close: 'Close',

    // Toolbox
    tb_toggle: 'Toolbox',
    tb_wave: 'Fire Signal Wave',
    tb_select: 'Select / Drag',
    tb_wire: 'Wire Ports',
    tb_pause: 'Pause Wire',
    tb_cut: 'Cut Wire',
    tb_add_layer: '+ Layer',
    tb_add_node: '+ Node',
    tb_fork_free: 'Fork to Free-Mode',
    tb_inspector: 'Inspector & Weights',
    tb_bio_monitor: 'Bio Side Monitor',
    tb_projects: 'Projects (IndexedDB)',
    tb_export: 'Export & Import',
    tb_audio_off: 'Audio Muted',
    tb_audio_on: 'Audio Live',
    tb_undo: 'Undo',
    tb_reset: 'Reset Graph',
    tb_fullscreen: 'Clean Fullscreen (F)',
    tb_exit_fs_hint: 'Clean Fullscreen active — press F or Esc (or double-tap corner) to exit',

    // Stage Status & Banners
    dag_valid: 'DAG Valid · O(V+E) Topological Order',
    dag_warn_wires: 'DAG Valid · {paused} paused, {cut} cut',
    dag_cycle_error: 'Illegal Cycle Detected: Backward loop without StateDelay port. Insert a StateDelay node or cut the highlighted red wire.',
    dag_shape_error: 'Tensor Shape Mismatch: {detail}',
    dag_isolated_warn: '{count} isolated node(s) excluded from active compilation',
    stage_hint_template: 'Drag nodes · Tap wires (>=22px hitbox) to pause/cut · Double-click any node or wire to inspect/edit values · Fork to Free-Mode to add layers.',
    stage_hint_free: 'Free-Mode NN Builder: Add/duplicate/delete 2D layers · Wire ports visually · Double-click any node or wire to edit weights, biases & shapes.',
    btn_edit_selected: 'Edit Selected',
    btn_fork_banner: 'Fork Template to Free-Mode',

    // Layer Headers (Strictly Forward Order: Input -> L1 -> L2 -> L3)
    col_input: 'Input Tensor',
    col_l1: 'Layer 1 · Peptide Gates',
    col_l2: 'Layer 2 · Mechanics',
    col_l3: 'Layer 3 · Action Output',
    col_hidden: 'Hidden Layer {n}',
    col_output: 'Output Layer',

    // Template Presets
    presets_title: 'Reference Input Scenarios',
    preset_gravitaxis: 'Gravitaxis & Thermotaxis',
    preset_gravitaxis_sub: 'Crystal + TRP input -> LF steering (77.4%)',
    preset_wire_cut: 'Crystal Wire-Cut Test',
    preset_wire_cut_sub: 'Gravity wire cut -> unsteered glide (54.7%)',
    preset_exodigestion: 'External Digestion Gate',
    preset_exodigestion_sub: 'ELP/FFNPa arrest -> ventral pocket (93.8%)',
    preset_cohesion: 'Dorsal Active Cohesion',
    preset_cohesion_sub: 'SIFGa trigger -> rapid contraction (92.4%)',
    btn_test_cycle: 'Test Illegal Cycle',
    recurrence_step: 'Step Recurrence (t+1)',

    // Inspector & Forward Readout
    insp_title: 'Forward Pass Inspector (Input -> L1 -> L2 -> L3)',
    insp_free_title: 'Custom NN Forward Pass & Layer Manager',
    insp_input_vec: 'Input Tensor Values',
    insp_l1_vec: 'Layer 1 · Peptide Gate Activations',
    insp_l2_vec: 'Layer 2 · Mechanical Saturations',
    insp_l3_vec: 'Layer 3 · Softmax Output Probabilities',
    insp_dominant: 'Dominant Output',
    insp_kbn: 'KBN Compensation Δ',
    bio_mon_title: 'Trichoplax Biophysical Side Monitor',
    bio_mon_toggle_hide: 'Collapse Monitor',
    bio_mon_toggle_show: 'Expand Monitor',
    bio_mon_caption: 'Auxiliary structural projection of the 3-layer reference tensor state (cilia velocity, central Wnt digestive zone, rim statocysts).',

    // Free-Mode Layer & Node Controls
    fm_layers_heading: '2D Layer Columns',
    fm_add_layer: '+ Add Layer',
    fm_dup_layer: 'Duplicate',
    fm_ren_layer: 'Rename',
    fm_del_layer: 'Delete',
    fm_add_node_in_layer: '+ Node',
    fm_starter_reset: 'New Clean 3-Layer NN',
    fm_op_input: 'Input Tensor',
    fm_op_linear: 'Linear (MatMul + Add)',
    fm_op_relu: 'Activation · Relu',
    fm_op_sigmoid: 'Activation · Sigmoid',
    fm_op_tanh: 'Activation · Tanh',
    fm_op_clip: 'Activation · Clip',
    fm_op_add: 'Add (Sum / Residual)',
    fm_op_reducemean: 'ReduceMean (axes=[1])',
    fm_op_softmax: 'Softmax (axis=-1)',
    fm_op_statedelay: 'StateDelay (t-1 Port)',
    fm_op_output: 'Output Tensor',

    // Numeric Node / Wire Editor Modal / Bottom Sheet
    ed_node_title: 'Edit Node Parameters',
    ed_wire_title: 'Edit Directed Wire',
    ed_name: 'Label / Identifier',
    ed_op_type: 'ONNX Operator Block',
    ed_dim_in: 'Input Dim',
    ed_dim_out: 'Output Dim',
    ed_input_vals: 'Live Input Tensor [1, D]',
    ed_weights_w: 'Weight Matrix W (Row-Major Float32)',
    ed_bias_b: 'Bias Vector b (Float32)',
    ed_use_bias: 'Include Bias Add',
    ed_clip_min: 'Clip Scalar Min',
    ed_clip_max: 'Clip Scalar Max',
    ed_state_init: 'Initial State Vector [1, D]',
    ed_wire_weight: 'Scalar Wire Multiplier',
    ed_wire_state: 'Wire Compilation State',
    ed_state_active: 'Active (Compiled)',
    ed_state_paused: 'Paused (Skipped)',
    ed_state_cut: 'Cut (Severed)',
    ed_apply: 'Apply & Run Forward Pass',
    ed_delete: 'Delete Element',
    ed_cancel: 'Cancel',

    // Export & Persistence Drawer
    exp_heading: 'Binary Compilation & Local Persistence',
    exp_onnx_btn: 'Export {filename}',
    exp_gguf_btn: 'Export PlexInV.gguf',
    exp_run_onnx_note: 'Drag & drop exported .onnx directly into',
    exp_json_export: 'Export .tplex.json',
    exp_json_import: 'Import .tplex.json',
    exp_svg_export: 'Export .svg Snapshot',
    exp_roundtrip_btn: 'Verify Binary Round-Trip',
    proj_heading: 'Local Project Slots (IndexedDB)',
    proj_name_placeholder: 'Project slot name...',
    proj_save_btn: 'Save Slot',
    proj_load_btn: 'Load',
    proj_del_btn: 'Delete',
    proj_autosave_ok: 'IndexedDB autosave active',
    proj_empty: 'No named project slots saved yet.',

    // Toasts
    toast_forked: 'Cloned template into Free-Mode — all layers, nodes & weights unlocked!',
    toast_exported: 'Compiled & downloaded {name} ({bytes} bytes)',
    toast_saved_slot: 'Saved project slot "{name}" to IndexedDB',
    toast_loaded_slot: 'Loaded project slot "{name}"',
    toast_undo: 'Reverted last edit ({left} undo steps remaining)',
    toast_cycle_blocked: 'Export blocked: resolve red DAG cycle first (or insert StateDelay).',

    // Educational & Scientific Reference Below the Fold
    edu_sec_arch_title: 'ONNX Opset-17 & GGUF v3 Zero-Backend Compilation',
    edu_sec_arch_p1: 'TPlexity ONNX - GM compiles visual directed acyclic graphs (DAGs) directly in browser memory into spec-compliant Protobuf v3 ONNX models (IR Version 8, ai.onnx Opset 17) and 32-byte-aligned GGUF v3 weight containers without Python, servers, or external runtime CDNs.',
    edu_sec_arch_p2: 'Opset 17 preserves the deterministic ReduceMean axes attribute while using modern scalar tensor inputs for Clip (dims=[]) and 64-bit two’s-complement BigInt varints for Softmax(axis=-1). All dot products execute on pre-allocated Float32Arrays with Kahan–Babuška–Neumaier (KBN) compensation.',
    edu_sec_dag_title: 'Kahn O(V+E) Topological Validation & StateDelay Recurrence',
    edu_sec_dag_p1: 'Standard ONNX graphs must be strictly acyclic. Whenever you rewire nodes in Free-Mode, Kahn’s algorithm validates topological order and tensor shapes in O(V+E) time, ignoring paused or cut wires.',
    edu_sec_dag_p2: 'To model temporal memory without creating an illegal combinational loop, insert a StateDelay port: it exposes an explicit state_in [1, D] input and state_out [1, D] output pair across discrete time steps.',
    edu_sec_bio_title: 'Peer-Reviewed Reference Architecture: Trichoplax adhaerens (Placozoa)',
    edu_sec_bio_intro: 'Mode 1 maps peer-reviewed biophysical measurements of Trichoplax adhaerens — a flat marine metazoan (~0.2–2 mm diameter, ~25 µm thick) lacking neurons, synapses, muscles, and gap junctions — onto a 14-node Opset-17 tensor graph:',
    bio_fact_cells: 'Single-Cell Atlas (Najle et al., Cell 2023): 9 somatic major cell types (72% mono-ciliated ventral epithelial cells, <0.2% aragonite crystal statocysts) plus 14 discrete peptidergic protoneuron types expressing presynaptic scaffolding and GPCRs without postsynapses.',
    bio_fact_wnt: 'Canonical Wnt Axis (Mol. Biol. Evol. 43(4), 2026): WntA/WntB/Wnt8 and FzdA/B + Lrp5/6 pattern a central–peripheral body axis (~80% DEGs peripheral; 45–55% central digestive zone).',
    bio_fact_thermo: 'Zero-Brain Thermotaxis & Active Cohesion: Positive thermotaxis from 0.1 °C/cm via TRPM3-like channels (reversibly blocked by 40 µM Naringenin); dorsal epithelial contraction >10x faster (tau = 1.5 s) with 3D–2D folding at Föppl–von Kármán gamma ~ 7e4 (PNAS 2025).',
    bio_fact_genome: 'Genome & PLoS Biology Radiobiology (Fortunato et al., 2021): ~98 Mb nuclear genome (11,514 protein-coding genes, 7.6 introns/kb, 82% shared human intron positions) and 43,079 bp circular mtDNA; 218.6 Gy maximum survived single X-ray dose with 1,847.8 mutations/Mb and 74 upregulated repair genes cleared via cellular extrusion.',

    footer_copy: 'TPlexity ONNX - GM · Zero-Backend Neural Network & ONNX Workbench',
    footer_author: 'Author: Michael Barlozewski'
  }),

  de: Object.freeze({
    app_title: 'TPlexity ONNX - GM',
    app_tagline: 'ONNX durch die Natur verstehen — Interaktive Neuronale-Netz-Werkbank',
    intro_skip: 'Tippen oder Klicken, um die Werkbank zu starten',
    mode_template: 'Template',
    mode_free: 'Free-Mode',
    nav_beginner: 'Beginner',
    nav_beginner_tip: 'Zur einfachen Beginner-Version wechseln',
    mode_template_full: 'Tplax-Template (Plex.ONNX)',
    mode_free_full: 'Free-Mode (Eigene NN-Werkbank)',
    lang_en: 'EN',
    lang_de: 'DE',

    // About Modal
    about_heading: 'TPlexity ONNX - GM — ONNX durch die Natur verstehen',
    about_desc: 'Eine zu 100 % clientseitige Zero-Backend-Werkbank für neuronale Netze und ONNX Opset 17. Erkunde den peer-reviewten 3-Layer-Referenzgraphen von Trichoplax adhaerens oder baue, verdrahte, validiere und exportiere eigene mehrschichtige Netze direkt als ONNX- und GGUF-v3-Binärdateien.',
    about_credit_prefix: 'Ein Projekt von',
    about_author_name: 'Michael Barlozewski',
    about_studio_prefix: 'Exportierte ONNX-Modelle direkt testen in',
    about_studio_name: 'run-onnx.github.io',
    about_replay_intro: 'Intro-Animation erneut abspielen',
    about_close: 'Schließen',

    // Toolbox
    tb_toggle: 'Werkzeuge',
    tb_wave: 'Signalwelle starten',
    tb_select: 'Auswählen / Ziehen',
    tb_wire: 'Ports verbinden',
    tb_pause: 'Draht pausieren',
    tb_cut: 'Draht kappen',
    tb_add_layer: '+ Layer',
    tb_add_node: '+ Knoten',
    tb_fork_free: 'In Free-Mode klonen',
    tb_inspector: 'Inspektor & Gewichte',
    tb_bio_monitor: 'Bio-Seitenmonitor',
    tb_projects: 'Projekte (IndexedDB)',
    tb_export: 'Export & Import',
    tb_audio_off: 'Audio stumm',
    tb_audio_on: 'Audio aktiv',
    tb_undo: 'Rückgängig',
    tb_reset: 'Graph zurücksetzen',
    tb_fullscreen: 'Reines Vollbild (F)',
    tb_exit_fs_hint: 'Reines Vollbild aktiv — F oder Esc drücken (oder Ecke doppeltippen) zum Beenden',

    // Stage Status & Banners
    dag_valid: 'DAG gültig · Topologische Ordnung O(V+E)',
    dag_warn_wires: 'DAG gültig · {paused} pausiert, {cut} gekappt',
    dag_cycle_error: 'Illegaler Zyklus erkannt: Rückwärtsschleife ohne StateDelay-Port. Füge einen StateDelay-Knoten ein oder kappe den rot markierten Draht.',
    dag_shape_error: 'Tensor-Shape-Konflikt: {detail}',
    dag_isolated_warn: '{count} isolierte(r) Knoten bei Kompilierung übersprungen',
    stage_hint_template: 'Knoten ziehen · Drähte antippen (>=22px Hitbox) für Pause/Cut · Doppelklick auf Knoten oder Draht zum Bearbeiten · In Free-Mode klonen für eigene Layer.',
    stage_hint_free: 'Free-Mode NN-Builder: 2D-Layer hinzufügen/duplizieren/löschen · Ports verbinden · Doppelklick auf Knoten oder Draht, um Gewichte, Biases & Shapes zu ändern.',
    btn_edit_selected: 'Auswahl bearbeiten',
    btn_fork_banner: 'Template in Free-Mode klonen',

    // Layer Headers (Strictly Forward Order: Input -> L1 -> L2 -> L3)
    col_input: 'Eingangs-Tensor',
    col_l1: 'Layer 1 · Peptid-Gates',
    col_l2: 'Layer 2 · Mechanik',
    col_l3: 'Layer 3 · Aktions-Output',
    col_hidden: 'Hidden Layer {n}',
    col_output: 'Ausgangs-Layer',

    // Template Presets
    presets_title: 'Referenz-Eingangsszenarien',
    preset_gravitaxis: 'Gravitaxis & Thermotaxis',
    preset_gravitaxis_sub: 'Kristall + TRP-Input -> LF-Steuerung (77,4 %)',
    preset_wire_cut: 'Kristall-Wire-Cut-Test',
    preset_wire_cut_sub: 'Gravitationsdraht gekappt -> Gleiten (54,7 %)',
    preset_exodigestion: 'Exodigestions-Gate',
    preset_exodigestion_sub: 'ELP/FFNPa-Stopp -> Ventraltasche (93,8 %)',
    preset_cohesion: 'Dorsale Aktive Kohäsion',
    preset_cohesion_sub: 'SIFGa-Signal -> Kontraktion (92,4 %)',
    btn_test_cycle: 'Zyklus-Schutz testen',
    recurrence_step: 'Rekurrenz-Schritt (t+1)',

    // Inspector & Forward Readout
    insp_title: 'Forward-Pass-Inspektor (Input -> L1 -> L2 -> L3)',
    insp_free_title: 'Custom-NN Forward-Pass & Layer-Manager',
    insp_input_vec: 'Eingangs-Tensor-Werte',
    insp_l1_vec: 'Layer 1 · Peptid-Gate-Aktivierungen',
    insp_l2_vec: 'Layer 2 · Mechanik-Sättigungen',
    insp_l3_vec: 'Layer 3 · Softmax-Ausgangswahrscheinlichkeiten',
    insp_dominant: 'Dominanter Output',
    insp_kbn: 'KBN-Kompensation Δ',
    bio_mon_title: 'Biophysikalischer Trichoplax-Seitenmonitor',
    bio_mon_toggle_hide: 'Monitor einklappen',
    bio_mon_toggle_show: 'Monitor ausklappen',
    bio_mon_caption: 'Ergänzende Strukturprojektion des 3-Layer-Referenztensors (Zilientakt, zentrale Wnt-Verdauungszone, Rand-Statocysten).',

    // Free-Mode Layer & Node Controls
    fm_layers_heading: '2D-Layer-Spalten',
    fm_add_layer: '+ Layer hinzufügen',
    fm_dup_layer: 'Duplizieren',
    fm_ren_layer: 'Umbenennen',
    fm_del_layer: 'Löschen',
    fm_add_node_in_layer: '+ Knoten',
    fm_starter_reset: 'Neues leeres 3-Layer-NN',
    fm_op_input: 'Input-Tensor',
    fm_op_linear: 'Linear (MatMul + Add)',
    fm_op_relu: 'Aktivierung · Relu',
    fm_op_sigmoid: 'Aktivierung · Sigmoid',
    fm_op_tanh: 'Aktivierung · Tanh',
    fm_op_clip: 'Aktivierung · Clip',
    fm_op_add: 'Add (Summe / Residual)',
    fm_op_reducemean: 'ReduceMean (axes=[1])',
    fm_op_softmax: 'Softmax (axis=-1)',
    fm_op_statedelay: 'StateDelay (t-1 Port)',
    fm_op_output: 'Output-Tensor',

    // Numeric Node / Wire Editor Modal / Bottom Sheet
    ed_node_title: 'Knoten-Parameter bearbeiten',
    ed_wire_title: 'Gerichteten Draht bearbeiten',
    ed_name: 'Name / Bezeichner',
    ed_op_type: 'ONNX-Operator-Baustein',
    ed_dim_in: 'Eingangs-Dim',
    ed_dim_out: 'Ausgangs-Dim',
    ed_input_vals: 'Live-Eingangsvektor [1, D]',
    ed_weights_w: 'Gewichtsmatrix W (Row-Major Float32)',
    ed_bias_b: 'Bias-Vektor b (Float32)',
    ed_use_bias: 'Bias-Addition aktiv',
    ed_clip_min: 'Clip-Skalar Min',
    ed_clip_max: 'Clip-Skalar Max',
    ed_state_init: 'Start-Zustandsvektor [1, D]',
    ed_wire_weight: 'Skalarer Draht-Multiplikator',
    ed_wire_state: 'Kompilierungs-Status',
    ed_state_active: 'Aktiv (kompiliert)',
    ed_state_paused: 'Pausiert (übersprungen)',
    ed_state_cut: 'Gekappt (getrennt)',
    ed_apply: 'Übernehmen & Forward-Pass starten',
    ed_delete: 'Element löschen',
    ed_cancel: 'Abbrechen',

    // Export & Persistence Drawer
    exp_heading: 'Binär-Kompilierung & Lokale Speicherung',
    exp_onnx_btn: '{filename} exportieren',
    exp_gguf_btn: 'PlexInV.gguf exportieren',
    exp_run_onnx_note: 'Exportierte .onnx-Datei per Drag & Drop öffnen in',
    exp_json_export: '.tplex.json exportieren',
    exp_json_import: '.tplex.json importieren',
    exp_svg_export: '.svg-Vektorsnapshot',
    exp_roundtrip_btn: 'Binär-Roundtrip prüfen',
    proj_heading: 'Lokale Projekt-Slots (IndexedDB)',
    proj_name_placeholder: 'Projektname...',
    proj_save_btn: 'Slot speichern',
    proj_load_btn: 'Laden',
    proj_del_btn: 'Löschen',
    proj_autosave_ok: 'IndexedDB-Autosave aktiv',
    proj_empty: 'Noch keine benannten Projekt-Slots gespeichert.',

    // Toasts
    toast_forked: 'Template in Free-Mode geklont — alle Layer, Knoten & Gewichte frei editierbar!',
    toast_exported: '{name} kompiliert & heruntergeladen ({bytes} Bytes)',
    toast_saved_slot: 'Projekt-Slot „{name}“ in IndexedDB gespeichert',
    toast_loaded_slot: 'Projekt-Slot „{name}“ geladen',
    toast_undo: 'Letzte Änderung rückgängig ({left} Schritte verfügbar)',
    toast_cycle_blocked: 'Export gesperrt: Bitte zuerst den roten DAG-Zyklus auflösen (oder StateDelay nutzen).',

    // Educational & Scientific Reference Below the Fold
    edu_sec_arch_title: 'ONNX Opset-17 & GGUF v3 Zero-Backend-Kompilierung',
    edu_sec_arch_p1: 'TPlexity ONNX - GM kompiliert visuelle gerichtete azyklische Graphen (DAGs) direkt im Browser-Speicher in standardkonforme Protobuf-v3-ONNX-Modelle (IR Version 8, ai.onnx Opset 17) sowie 32-Byte-ausgerichtete GGUF-v3-Gewichtscontainer — ohne Python, Server oder externe CDNs.',
    edu_sec_arch_p2: 'Opset 17 bewahrt das deterministische ReduceMean-Attribut axes und nutzt skalare Tensor-Inputs für Clip (dims=[]) sowie 64-Bit-Zweierkomplement-BigInt-Varints für Softmax(axis=-1). Alle Skalarprodukte laufen auf vorallozierten Float32Arrays mit Kahan–Babuška–Neumaier-Kompensation (KBN).',
    edu_sec_dag_title: 'Topologische Kahn-Validierung in O(V+E) & StateDelay-Rekurrenz',
    edu_sec_dag_p1: 'Standard-ONNX-Graphen müssen strikt zyklenfrei sein. Bei jeder Verdrahtung im Free-Mode prüft der Kahn-Algorithmus in O(V+E)-Zeit die topologische Sortierung und Tensor-Dimensionen, wobei pausierte oder gekappte Drähte übersprungen werden.',
    edu_sec_dag_p2: 'Um zeitliches Gedächtnis ohne verbotene direkte Rückkopplungsschleife abzubilden, dient der StateDelay-Port: Er trennt den Rückkanal sauber in ein explizites Port-Paar state_in [1, D] und state_out [1, D] zwischen Zeitschritten.',
    edu_sec_bio_title: 'Peer-Reviewte Referenzarchitektur: Trichoplax adhaerens (Placozoa)',
    edu_sec_bio_intro: 'Modus 1 bildet peer-reviewte biophysikalische Messdaten von Trichoplax adhaerens — einem flachen marinen Metazoon (~0,2–2 mm Durchmesser, ~25 µm dünn) ohne Neuronen, Synapsen, Muskeln oder Gap Junctions — auf einen 14-Knoten-Opset-17-Tensorgraphen ab:',
    bio_fact_cells: 'Einzelzell-Atlas (Najle et al., Cell 2023): 9 somatische Hauptzelltypen (72 % mono-ziliierte ventrale Epithelzellen, <0,2 % Aragonit-Kristallzellen) sowie 14 diskrete peptiderge Protoneuron-Zelltypen mit präsynaptischem Gerüst und GPCRs ohne Postsynapsen.',
    bio_fact_wnt: 'Kanonische Wnt-Achse (Mol. Biol. Evol. 43(4), 2026): WntA/WntB/Wnt8 und FzdA/B + Lrp5/6 etablieren eine Zentral-Peripher-Körperachse (~80 % DEGs peripher; 45–55 % zentrale Verdauungszone).',
    bio_fact_thermo: 'Thermotaxis & Aktive Kohäsion: Positive Thermotaxis ab 0,1 °C/cm über TRPM3-ähnliche Kanäle (reversibel blockierbar durch 40 µM Naringenin); dorsale Epithelkontraktion >10x schneller (tau = 1,5 s) samt 3D–2D-Faltung bei Föppl–von-Kármán gamma ~ 7e4 (PNAS 2025).',
    bio_fact_genome: 'Genom & PLoS-Biology-Radiobiologie (Fortunato et al., 2021): ~98 Mb Kerngenom (11.514 proteinkodierende Gene, 7,6 Introns/kb, 82 % konservierte menschliche Intron-Positionen) und 43.079 bp zirkuläre mtDNA; 218,6 Gy maximal überlebte Röntgen-Einzeldosis bei 1.847,8 Mutationen/Mb und 74 hochregulierten Reparaturgenen samt Zellextrusion.',

    footer_copy: 'TPlexity ONNX - GM · Zero-Backend Neuronale-Netz- & ONNX-Werkbank',
    footer_author: 'Autor: Michael Barlozewski'
  })
});

export function detectInitialLanguage() {
  try {
    const saved = localStorage.getItem('tplexity_lang');
    if (saved === 'en' || saved === 'de') return saved;
  } catch {
    // ignore storage restrictions
  }
  if (typeof navigator !== 'undefined') {
    const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'en'];
    const primary = String(candidates[0] || 'en').toLowerCase();
    if (primary.startsWith('de')) return 'de';
  }
  return 'en';
}

export function t(lang, key, vars = null) {
  const table = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let str = table[key] ?? TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
