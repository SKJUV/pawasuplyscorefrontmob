// src/config.js

// ─── NGROK (prioritaire) ──────────────────────────────────────────────────────
// Colle ici ton URL ngrok statique (sans slash final).
// Exemple : 'https://pawasupply-demo.ngrok-free.app'
// Laisser vide ('') pour retomber sur l'IP locale (développement sans ngrok).
const NGROK_URL = 'https://structure-relic-affidavit.ngrok-free.dev';

// ─── Fallback IP locale ───────────────────────────────────────────────────────
// Utilisé uniquement si NGROK_URL est vide.
// Sur émulateur Android : '10.0.2.2'  |  Sur device physique : IP LAN du PC
const LOCAL_IP = '10.18.2.25';
const LOCAL_PORT = 3000;

// ─── Résolution finale ────────────────────────────────────────────────────────
export const API_URL = NGROK_URL
  ? NGROK_URL                          // HTTPS ngrok — fonctionne sur device physique + émulateur
  : `http://${LOCAL_IP}:${LOCAL_PORT}`; // HTTP local — uniquement sur le réseau LAN

export const SOCKET_URL = API_URL;

// Utilitaire de debug : log l'URL effective au démarrage
if (__DEV__) {
  console.log(`[config] API_URL = ${API_URL}`);
}
