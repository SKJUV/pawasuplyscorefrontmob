// src/utils/detectOperator.js
// Détection d'opérateur par préfixe téléphonique — couvre tous les providers pawaPay actifs
// Basé sur les pays supportés : XOF, XAF, CDF, USD, GHS, KES, MZN, MWK, RWF, SLE, TZS, UGX, ZMW

/**
 * Résultat de détection :
 * {
 *   provider:  string  — code pawaPay (ex: 'MTN_MOMO_CMR')
 *   name:      string  — nom affiché (ex: 'MTN')
 *   color:     string  — couleur hex pour le badge
 *   country:   string  — ISO3 (ex: 'CMR')
 *   currency:  string  — devise pawaPay (ex: 'XAF')
 *   flag:      string  — emoji drapeau
 * }
 */

const OPERATORS = [
  // ─── CAMEROUN (XAF) ──────────────────────────────────────────────────────
  // MTN Cameroun : préfixes 650-659, 670-679, 680-689
  {
    pattern: /^237(65[0-9]|67[0-9]|68[0-9])\d{6}$/,
    provider: 'MTN_MOMO_CMR',
    name: 'MTN MoMo',
    color: '#FFCC00',
    country: 'CMR',
    currency: 'XAF',
    flag: '🇨🇲',
  },
  // Orange Cameroun : préfixes 690-699, 655-657 (Cameroun Orange)
  {
    pattern: /^237(69[0-9]|65[5-7])\d{6}$/,
    provider: 'ORANGE_CMR',
    name: 'Orange Money',
    color: '#FF6600',
    country: 'CMR',
    currency: 'XAF',
    flag: '🇨🇲',
  },

  // ─── CÔTE D'IVOIRE (XOF) ─────────────────────────────────────────────────
  // MTN Côte d'Ivoire : 05x, 25x (indicatif 225)
  {
    pattern: /^225(05|25)\d{7}$/,
    provider: 'MTN_MOMO_CIV',
    name: 'MTN MoMo',
    color: '#FFCC00',
    country: 'CIV',
    currency: 'XOF',
    flag: '🇨🇮',
  },
  // Orange Côte d'Ivoire : 07x, 27x (indicatif 225)
  {
    pattern: /^225(07|27)\d{7}$/,
    provider: 'ORANGE_CIV',
    name: 'Orange Money',
    color: '#FF6600',
    country: 'CIV',
    currency: 'XOF',
    flag: '🇨🇮',
  },
  // Wave Côte d'Ivoire : 01x (indicatif 225) — REDIRECT_AUTH
  {
    pattern: /^22501\d{8}$/,
    provider: 'WAVE_CIV',
    name: 'Wave',
    color: '#009FE3',
    country: 'CIV',
    currency: 'XOF',
    flag: '🇨🇮',
  },

  // ─── SÉNÉGAL (XOF) ───────────────────────────────────────────────────────
  // Orange Sénégal : 77x (indicatif 221)
  {
    pattern: /^22177\d{7}$/,
    provider: 'ORANGE_SEN',
    name: 'Orange Money',
    color: '#FF6600',
    country: 'SEN',
    currency: 'XOF',
    flag: '🇸🇳',
  },
  // Wave Sénégal : 70x, 76x (indicatif 221) — REDIRECT_AUTH
  {
    pattern: /^221(70|76)\d{7}$/,
    provider: 'WAVE_SEN',
    name: 'Wave',
    color: '#009FE3',
    country: 'SEN',
    currency: 'XOF',
    flag: '🇸🇳',
  },
  // Free Sénégal : 76x, 78x
  {
    pattern: /^221(76|78)\d{7}$/,
    provider: 'FREE_SEN',
    name: 'Free Money',
    color: '#E30613',
    country: 'SEN',
    currency: 'XOF',
    flag: '🇸🇳',
  },

  // ─── GHANA (GHS) ─────────────────────────────────────────────────────────
  // MTN Ghana : 024, 054, 055, 059 (indicatif 233)
  {
    pattern: /^233(24|54|55|59)\d{7}$/,
    provider: 'MTN_MOMO_GHA',
    name: 'MTN MoMo',
    color: '#FFCC00',
    country: 'GHA',
    currency: 'GHS',
    flag: '🇬🇭',
  },
  // Vodafone Cash Ghana : 020, 050 (indicatif 233)
  {
    pattern: /^233(20|50)\d{7}$/,
    provider: 'VODAFONE_GHA',
    name: 'Vodafone Cash',
    color: '#E60000',
    country: 'GHA',
    currency: 'GHS',
    flag: '🇬🇭',
  },
  // AirtelTigo Ghana : 026, 056, 027, 057 (indicatif 233)
  {
    pattern: /^233(26|56|27|57)\d{7}$/,
    provider: 'AIRTEL_TIGO_GHA',
    name: 'AirtelTigo',
    color: '#FF0000',
    country: 'GHA',
    currency: 'GHS',
    flag: '🇬🇭',
  },

  // ─── KENYA (KES) ─────────────────────────────────────────────────────────
  // M-Pesa Kenya : 07xx, 01xx (indicatif 254)
  {
    pattern: /^254(7[0-9]{2}|1[0-9]{2})\d{6}$/,
    provider: 'MPESA_KEN',
    name: 'M-Pesa',
    color: '#00A651',
    country: 'KEN',
    currency: 'KES',
    flag: '🇰🇪',
  },
  // Airtel Money Kenya : 073x, 074x (indicatif 254)
  {
    pattern: /^254(73|74)\d{7}$/,
    provider: 'AIRTEL_KEN',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'KEN',
    currency: 'KES',
    flag: '🇰🇪',
  },

  // ─── RWANDA (RWF) ────────────────────────────────────────────────────────
  // MTN Rwanda : 078, 079 (indicatif 250)
  {
    pattern: /^250(78|79)\d{7}$/,
    provider: 'MTN_MOMO_RWA',
    name: 'MTN MoMo',
    color: '#FFCC00',
    country: 'RWA',
    currency: 'RWF',
    flag: '🇷🇼',
  },
  // Airtel Rwanda : 073 (indicatif 250)
  {
    pattern: /^25073\d{7}$/,
    provider: 'AIRTEL_RWA',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'RWA',
    currency: 'RWF',
    flag: '🇷🇼',
  },

  // ─── OUGANDA (UGX) ───────────────────────────────────────────────────────
  // MTN Uganda : 077, 078, 076 (indicatif 256)
  {
    pattern: /^256(77|78|76)\d{7}$/,
    provider: 'MTN_MOMO_UGA',
    name: 'MTN MoMo',
    color: '#FFCC00',
    country: 'UGA',
    currency: 'UGX',
    flag: '🇺🇬',
  },
  // Airtel Uganda : 070, 075 (indicatif 256)
  {
    pattern: /^256(70|75)\d{7}$/,
    provider: 'AIRTEL_UGA',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'UGA',
    currency: 'UGX',
    flag: '🇺🇬',
  },

  // ─── TANZANIE (TZS) ──────────────────────────────────────────────────────
  // Vodacom (M-Pesa) Tanzania : 075, 076 (indicatif 255)
  {
    pattern: /^255(75|76)\d{7}$/,
    provider: 'VODACOM_TZA',
    name: 'M-Pesa',
    color: '#E60000',
    country: 'TZA',
    currency: 'TZS',
    flag: '🇹🇿',
  },
  // Airtel Tanzania : 078 (indicatif 255)
  {
    pattern: /^25578\d{7}$/,
    provider: 'AIRTEL_TZA',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'TZA',
    currency: 'TZS',
    flag: '🇹🇿',
  },

  // ─── ZAMBIE (ZMW) ────────────────────────────────────────────────────────
  // MTN Zambia : 096 (indicatif 260)
  {
    pattern: /^26096\d{7}$/,
    provider: 'MTN_MOMO_ZMB',
    name: 'MTN MoMo',
    color: '#FFCC00',
    country: 'ZMB',
    currency: 'ZMW',
    flag: '🇿🇲',
  },
  // Airtel Zambia : 097 (indicatif 260)
  {
    pattern: /^26097\d{7}$/,
    provider: 'AIRTEL_ZMB',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'ZMB',
    currency: 'ZMW',
    flag: '🇿🇲',
  },

  // ─── MOZAMBIQUE (MZN) ────────────────────────────────────────────────────
  // Vodacom Mozambique (M-Pesa) : 084, 085 (indicatif 258)
  {
    pattern: /^258(84|85)\d{7}$/,
    provider: 'MPESA_MOZ',
    name: 'M-Pesa',
    color: '#E60000',
    country: 'MOZ',
    currency: 'MZN',
    flag: '🇲🇿',
  },

  // ─── MALAWI (MWK) ────────────────────────────────────────────────────────
  // Airtel Malawi : 099 (indicatif 265)
  {
    pattern: /^26599\d{7}$/,
    provider: 'AIRTEL_MWI',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'MWI',
    currency: 'MWK',
    flag: '🇲🇼',
  },
  // TNM Malawi : 088 (indicatif 265)
  {
    pattern: /^26588\d{7}$/,
    provider: 'TNM_MWI',
    name: 'TNM Mpamba',
    color: '#0066CC',
    country: 'MWI',
    currency: 'MWK',
    flag: '🇲🇼',
  },

  // ─── SIERRA LEONE (SLE) ──────────────────────────────────────────────────
  // Orange Sierra Leone : 076, 077 (indicatif 232)
  {
    pattern: /^232(76|77)\d{6}$/,
    provider: 'ORANGE_SLE',
    name: 'Orange Money',
    color: '#FF6600',
    country: 'SLE',
    currency: 'SLE',
    flag: '🇸🇱',
  },

  // ─── CONGO RDC (CDF) ─────────────────────────────────────────────────────
  // Airtel Congo : 099 (indicatif 243)
  {
    pattern: /^24399\d{7}$/,
    provider: 'AIRTEL_COD',
    name: 'Airtel Money',
    color: '#FF0000',
    country: 'COD',
    currency: 'CDF',
    flag: '🇨🇩',
  },
  // Orange Congo RDC : 084 (indicatif 243)
  {
    pattern: /^24384\d{7}$/,
    provider: 'ORANGE_COD',
    name: 'Orange Money',
    color: '#FF6600',
    country: 'COD',
    currency: 'CDF',
    flag: '🇨🇩',
  },
];

/**
 * Détecte l'opérateur Mobile Money d'un numéro de téléphone.
 * Accepte les formats : international (+237...), avec indicatif (237...), ou local (6...).
 * Retourne null si le numéro est inconnu ou trop court pour être identifié.
 */
export function detectOperator(phone) {
  if (!phone) return null;

  // Normaliser : supprimer tout sauf les chiffres
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length < 9) return null;

  for (const op of OPERATORS) {
    if (op.pattern.test(digits)) {
      return {
        provider: op.provider,
        name: op.name,
        color: op.color,
        country: op.country,
        currency: op.currency,
        flag: op.flag,
      };
    }
  }

  return null;
}

/**
 * Retourne uniquement la currency correspondant au numéro, ou 'XAF' par défaut.
 * Utilisé pour remplir automatiquement le champ currency dans les appels API.
 */
export function getCurrencyForPhone(phone) {
  const op = detectOperator(phone);
  return op?.currency || 'XAF';
}
