// [2026-12-07] [TPlexity, Trichoplax, BioData, PeerReviewed] - Organized by Gemini

export const TRICHOPLAX_BIO_FACTS = Object.freeze({
  species: 'Trichoplax adhaerens',
  phylum: 'Placozoa',
  morphology: Object.freeze({
    diameterMm: [0.2, 2.0],
    maxObservedMm: 3.0,
    thicknessUm: 25,
    absentStructures: ['neurons', 'synapses', 'muscles', 'basal_lamina', 'gap_junctions']
  }),
  genome: Object.freeze({
    nuclearMb: 98,
    predictedProteinCodingGenes: 11514,
    intronsPerKb: 7.6,
    humanIntronConservationPct: 82,
    circularMtDnaBp: 43079,
    citation: 'Srivastava et al., Nature (2008)'
  }),
  cellAtlas: Object.freeze({
    somaticMajorTypes: 9,
    discretePeptidergicTypes: 14,
    ventralEpithelialPct: 72,
    crystalStatocystMaxPct: 0.2,
    citation: 'Najle et al., Cell (2023); Smith et al., Current Biology (2014)'
  }),
  wntAxis: Object.freeze({
    ligands: ['WntA', 'WntB', 'Wnt8'],
    receptors: ['FzdA', 'FzdB', 'Lrp5/6'],
    peripheralDegPct: 80,
    centralDigestiveZonePct: [45, 55],
    citation: 'Molecular Biology and Evolution 43(4) (2026)'
  }),
  biophysics: Object.freeze({
    thermotaxisThresholdCPerCm: 0.1,
    naringeninBlockadeUm: 40,
    dorsalCohesionSpeedMultiplier: 10,
    dorsalContractionTauSec: 1.5,
    fopplVonKarmanGamma: 7e4,
    citation: 'PNAS (2025); Romanova & Moroz (2024)'
  }),
  radiobiology: Object.freeze({
    maxSurvivedSingleDoseGy: 218.6,
    zeroSurvivalFromGy: 256.5,
    mutationsPerMb: 1847.8,
    upregulatedRepairGenesAt2h: 74,
    extrusionClearanceDays: [72, 82],
    citation: 'Fortunato et al., PLoS Biology (November 2021)'
  })
});
