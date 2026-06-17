# 🏆 Guide de Présentation — PawaSupply-Score Hackathon

> Document de référence pour le pitch et la démo live devant le jury.

---

## 1. Le Pitch en 30 Secondes

> **"PawaSupply-Score est une plateforme de crédit fléché pour les boutiquiers d'Afrique subsaharienne.
> Le boutiquier achète son stock via Mobile Money. Chaque transaction réussie améliore son score financier.
> Quand sa trésorerie est à sec, il demande un crédit d'urgence — l'argent part instantanément
> vers le grossiste via pawaPay, sans banque traditionnelle, sans garantie."**

---

## 2. Les 3 Acteurs du Modèle Tripartite

| Acteur | Rôle | Interface |
|--------|------|-----------|
| 🛒 **Boutiquier** | Achète son stock, rembourse le crédit | App Mobile React Native |
| 🏭 **Grossiste** | Reçoit les paiements, prépare les livraisons | Dashboard Web React |
| 🏦 **Banque** | Finance les crédits, consulte le risque | Dashboard Web React |

---

## 3. Flux de Démo — Scénario Principal (5 minutes)

### Étape 1 : Connexion
- Ouvrir l'app → saisir `237653456789` (Amadou Diallo, Profil Platine)
- **Montrer** : score 88/100, graphique d'évolution sur 30 jours, limite 250 000 XAF

### Étape 2 : Achat de Stock (Dépôt)
- Appuyer sur **"Acheter du Stock"**
- Sélectionner **Socada MTN** comme fournisseur
- Entrer **50 000 XAF** → appuyer sur "Initier le dépôt"
- **Point clé** : aucun numéro à saisir — le système utilise le numéro stocké
- Attendre le push PIN (Sandbox : automatic, pas de vrai PIN requis)
- **Montrer en direct** : la jauge de score s'anime et monte après confirmation webhook

### Étape 3 : Crédit d'Urgence (Payout)
- Retour au dashboard → appuyer sur **"Crédit Urgence"**
- Sélectionner **Congelcam Orange** → montant **50 000 XAF**
- **Point clé** : l'argent part directement chez le grossiste, pas chez le boutiquier
- Statut passe à "En cours de livraison" puis "Crédit actif" après webhook

### Étape 4 : Remboursement
- Appuyer sur **"Rembourser"** (bouton vert)
- **Point clé** : aucune saisie requise, confirmation PIN uniquement
- Après validation : crédit passe en "Remboursé", score recalculé en temps réel

---

## 4. Numéros Sandbox à Utiliser

### Boutiquiers (Dépôt / Remboursement)

| Profil | Numéro | Comportement Sandbox |
|--------|--------|---------------------|
| Amadou Diallo (Platine) | `237653456789` | ✅ Toujours COMPLETED |
| Marie Ngo (Or) | `237653456779` | ✅ Toujours COMPLETED |
| Jean-Pierre Mboma (Observation) | `237653456049` | ❌ INSUFFICIENT_BALANCE |
| Test Boutiquier | `237653456788` | ✅ Toujours COMPLETED |

### Grossistes (Payout / Crédit Fléché)

| Fournisseur | Numéro | Comportement Sandbox |
|-------------|--------|---------------------|
| Socada MTN | `237693456789` | ✅ Payout COMPLETED |
| Congelcam Orange | `237693456780` | ✅ Payout COMPLETED |

> **Note Sandbox** : pawaPay détecte le suffixe du numéro pour simuler le résultat.
> Suffixe `789` = succès. Suffixe `049` = solde insuffisant. Aucun vrai opérateur n'est contacté.

---

## 5. Le Moteur de Scoring — Explication Jury

### Formule

```
Score = (Volume × 0.4) + (Fréquence × 0.6)
```

- **Volume** = somme des dépôts COMPLETED sur 30 jours / plafond 1 000 000 XAF
- **Fréquence** = dépôts réussis / (réussis + échecs imputables au client)

### Catégories de crédit

| Score | Catégorie | Limite de crédit |
|-------|-----------|-----------------|
| ≥ 75 | 🥇 Platine | 250 000 XAF |
| ≥ 50 | 🥈 Or | 100 000 XAF |
| ≥ 25 | 🥉 Standard | 50 000 XAF |
| < 25 | 👁 Observation | 0 XAF |

### Point fort à souligner
> Les pannes opérateur (`PROVIDER_TEMPORARILY_UNAVAILABLE`) **ne pénalisent pas** le score.
> Seuls les échecs comportementaux du client comptent (`INSUFFICIENT_BALANCE`, `PAYMENT_NOT_APPROVED`).
> C'est une décision délibérée de justice algorithmique.

---

## 6. Architecture Technique — Pour le Jury Tech

```
App Mobile (React Native)
    ↓ HTTPS via ngrok
Backend Express.js (Node.js)
    ↓ API pawaPay v2
pawaPay Sandbox
    ↓ Webhook asynchrone
Backend → Socket.io → App Mobile (score en temps réel)
    ↓
PostgreSQL (transactions, scores, crédits)
```

### Endpoints pawaPay utilisés

| Endpoint | Usage |
|----------|-------|
| `POST /v2/predict-provider` | Validation du numéro avant dépôt |
| `POST /v2/deposits` | Dépôt (achat stock / remboursement) |
| `GET /v2/deposits/{id}` | Réconciliation si webhook manqué |
| `POST /v2/payouts` | Crédit fléché vers le grossiste |
| `GET /v2/payouts/{id}` | Réconciliation payout |
| `GET /v2/active-conf` | Règles devises au démarrage |
| `POST /v2/statements` | Rapports CSV fin de journée |
| `POST /v2/webhook` | Réception callbacks asynchrones |

---

## 7. Résilience Système — Points à Mentionner

### Idempotence
- L'UUID du dépôt/payout est généré **avant** l'appel API et persisté en base
- Si le réseau plante, la transaction reste `PENDING` — jamais dupliquée

### Cron de Réconciliation (toutes les 5 minutes)
- Interroge pawaPay pour toute transaction restée `PENDING` > 15 min
- Protège contre les pannes webhook

### Cron Défaut de Crédit (toutes les heures)
- Détecte les crédits `ACTIVE` dont la `due_date` est dépassée
- Passe automatiquement en `DEFAULT`

---

## 8. Commandes de Démarrage

### Backend
```bash
cd pawasupply-score-backend
npm run dev
# → Port 3000, TZ=UTC, cron jobs actifs
```

### Tunnel ngrok
```bash
ngrok http 3000 --url=structure-relic-affidavit.ngrok-free.dev
# → URL publique fixe pour le webhook pawaPay
```

### App Mobile
```bash
cd pawasuplyscorefrontmob
npx react-native start --reset-cache
# Autre terminal :
npx react-native run-android
```

### Base de Données (reset complet)
```bash
psql -U skjuv -h localhost -d pawasupply_dev -f seed.sql
```

---

## 9. Variables d'Environnement Backend

```env
PAWAPAY_TOKEN=your_sandbox_token
DATABASE_URL=postgresql://skjuv@localhost:5432/pawasupply_dev
PORT=3000
NODE_ENV=development
```

---

## 10. Profils de Démo Recommandés

### Pour montrer la progression de score
Connectez-vous avec **Amadou Diallo** (`237653456789`) :
- Score 88/100, Platine, graphique en hausse sur 30 jours
- 2 crédits remboursés dans l'historique → preuve de fiabilité

### Pour montrer le risque / cas d'échec
Connectez-vous avec **Jean-Pierre Mboma** (`237653456049`) :
- Score 15/100, Observation, limite 0 XAF
- Tentative de dépôt → INSUFFICIENT_BALANCE → score ne bouge pas
- Explique pourquoi il n'a pas accès au crédit

### Pour une démo complète en live
1. Amadou : dépôt réussi → score monte en direct (Socket.io)
2. Amadou : crédit urgence → argent part chez Socada MTN
3. Amadou : remboursement → crédit clôturé, score stabilisé

---

## 11. Questions Jury Anticipées

**Q : Comment évitez-vous les doubles débits ?**
> L'UUID est généré localement et persisté avant l'appel pawaPay. Si l'appel échoue, la transaction reste `PENDING` et le cron de réconciliation la résout. pawaPay garantit l'idempotence sur les IDs.

**Q : Que se passe-t-il si le grossiste ne livre pas ?**
> Le crédit est géré côté plateforme. Le remboursement est dû indépendamment de la livraison. C'est le contrat entre grossiste et boutiquier. La plateforme assure le flux financier, pas logistique.

**Q : Comment passez-vous en production ?**
> 1. Token pawaPay production dans les env vars. 2. Numéros réels remplacent les numéros sandbox. 3. Validation de signature webhook RFC 9421 activée. 4. IP du serveur ajoutée à la whitelist pawaPay.

**Q : Pourquoi React Native et pas une appli web ?**
> 80% des commerçants en Afrique subsaharienne accèdent à Internet uniquement via smartphone. L'app native permet aussi d'appeler directement les codes USSD en cas d'échec du push PIN.

**Q : Comment gérez-vous les devises dans d'autres pays ?**
> `detectOperator` identifie le pays via le préfixe du numéro. La devise est déduite automatiquement (XAF Cameroun, XOF Sénégal/CI, KES Kenya, GHS Ghana...). pawaPay gère 13 devises, toutes supportées.

---

## 12. Messages Clés pour le Jury FinTech

- **Inclusion financière** : des commerçants sans compte bancaire accèdent au crédit via Mobile Money
- **Zéro papier** : tout le scoring est automatique, basé sur l'historique de transactions réelles
- **Temps réel** : le score se recalcule en secondes après chaque paiement confirmé
- **Équité algorithmique** : les pannes opérateurs ne pénalisent pas le commerçant
- **Scalabilité** : le modèle fonctionne sur 13 pays pawaPay sans modification de l'architecture
