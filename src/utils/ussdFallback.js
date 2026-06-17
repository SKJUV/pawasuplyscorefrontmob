// src/utils/ussdFallback.js
// Codes USSD de secours par opérateur — affichés si le push PIN ne s'est pas déclenché après 30s
// Source : documentation pawaPay active-conf (pinPromptInstructions)

export const USSD_FALLBACK = {
  // ─── Cameroun ────────────────────────────────────────────────────────────
  MTN_MOMO_CMR:    { code: '*126#',     label: 'Composer *126# pour valider (MTN)' },
  ORANGE_CMR:      { code: '#150*50#',  label: 'Composer #150*50# pour valider (Orange)' },

  // ─── Côte d'Ivoire ───────────────────────────────────────────────────────
  MTN_MOMO_CIV:    { code: '*133#',     label: 'Composer *133# pour valider (MTN CI)' },
  ORANGE_CIV:      { code: '#144*4#',   label: 'Composer #144*4# pour valider (Orange CI)' },
  // Wave utilise un lien de redirection (REDIRECT_AUTH) — pas de code USSD

  // ─── Sénégal ─────────────────────────────────────────────────────────────
  ORANGE_SEN:      { code: '#144*4#',   label: 'Composer #144*4# pour valider (Orange SN)' },
  FREE_SEN:        { code: '*555#',     label: 'Composer *555# pour valider (Free SN)' },
  // Wave Sénégal : REDIRECT_AUTH — pas de USSD

  // ─── Ghana ───────────────────────────────────────────────────────────────
  MTN_MOMO_GHA:    { code: '*170#',     label: 'Dial *170# to confirm (MTN GH)' },
  VODAFONE_GHA:    { code: '*110#',     label: 'Dial *110# to confirm (Vodafone GH)' },
  AIRTEL_TIGO_GHA: { code: '*110#',     label: 'Dial *110# to confirm (AirtelTigo GH)' },

  // ─── Kenya ───────────────────────────────────────────────────────────────
  MPESA_KEN:       { code: '*334#',     label: 'Dial *334# to confirm (M-Pesa KE)' },
  AIRTEL_KEN:      { code: '*335#',     label: 'Dial *335# to confirm (Airtel KE)' },

  // ─── Rwanda ──────────────────────────────────────────────────────────────
  MTN_MOMO_RWA:    { code: '*182*7*1#', label: 'Composez *182*7*1# pour confirmer (MTN RW)' },
  AIRTEL_RWA:      { code: '*185#',     label: 'Composez *185# pour confirmer (Airtel RW)' },

  // ─── Ouganda ─────────────────────────────────────────────────────────────
  MTN_MOMO_UGA:    { code: '*165#',     label: 'Dial *165# to confirm (MTN UG)' },
  AIRTEL_UGA:      { code: '*185#',     label: 'Dial *185# to confirm (Airtel UG)' },

  // ─── Tanzanie ────────────────────────────────────────────────────────────
  VODACOM_TZA:     { code: '*150*00#',  label: 'Dial *150*00# to confirm (M-Pesa TZ)' },
  AIRTEL_TZA:      { code: '*150*60#',  label: 'Dial *150*60# to confirm (Airtel TZ)' },

  // ─── Zambie ──────────────────────────────────────────────────────────────
  MTN_MOMO_ZMB:    { code: '*303#',     label: 'Dial *303# to confirm (MTN ZM)' },
  AIRTEL_ZMB:      { code: '*778#',     label: 'Dial *778# to confirm (Airtel ZM)' },

  // ─── Mozambique ──────────────────────────────────────────────────────────
  MPESA_MOZ:       { code: '*150*00#',  label: 'Marque *150*00# para confirmar (M-Pesa MZ)' },

  // ─── Malawi ──────────────────────────────────────────────────────────────
  AIRTEL_MWI:      { code: '*400#',     label: 'Dial *400# to confirm (Airtel MW)' },
  TNM_MWI:         { code: '*389#',     label: 'Dial *389# to confirm (TNM MW)' },

  // ─── Sierra Leone ────────────────────────────────────────────────────────
  ORANGE_SLE:      { code: '*144#',     label: 'Dial *144# to confirm (Orange SL)' },

  // ─── Congo RDC ───────────────────────────────────────────────────────────
  AIRTEL_COD:      { code: '*185#',     label: 'Composez *185# pour confirmer (Airtel CD)' },
  ORANGE_COD:      { code: '*144#',     label: 'Composez *144# pour confirmer (Orange CD)' },
};
