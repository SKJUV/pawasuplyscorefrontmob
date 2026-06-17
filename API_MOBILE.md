# PawaSupply-Score — Documentation API pour l'App Mobile React Native CLI

> Base URL configurable dans `src/config.js`  
> En développement : `http://10.0.2.2:3000` (émulateur Android) ou `http://192.168.x.x:3000` (device physique)

---

## Sommaire

1. [Configuration](#1-configuration)
2. [Socket.io — Score en temps réel](#2-socketio--score-en-temps-réel)
3. [Authentification (login par téléphone)](#3-authentification-login-par-téléphone)
4. [Dashboard boutiquier](#4-dashboard-boutiquier)
5. [Initier un dépôt (achat stock)](#5-initier-un-dépôt-achat-stock)
6. [Initier un crédit (payout)](#6-initier-un-crédit-payout)
7. [Rembourser un crédit](#7-rembourser-un-crédit)
8. [Détection opérateur (ProviderBadge)](#8-détection-opérateur-providerbadge)
9. [Flux complets par écran](#9-flux-complets-par-écran)
10. [Référence des types](#10-référence-des-types)

---

## 1. Configuration

```javascript
// src/config.js
const DEV_HOST = '10.0.2.2';        // émulateur Android
// const DEV_HOST = '192.168.1.x';  // device physique → mettre ton IP locale

export const API_URL    = `http://${DEV_HOST}:3000`;
export const SOCKET_URL = `http://${DEV_HOST}:3000`;
```

### Client HTTP

```javascript
// src/api.js
import { API_URL } from './config';

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error || 'Erreur'), { status: res.status, data });
  return data;
}
```

---

## 2. Socket.io — Score en temps réel

### Installation

```bash
npm install socket.io-client
```

### Connexion

```javascript
// src/socket.js
import { io } from 'socket.io-client';
import { SOCKET_URL } from './config';

let socket;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, { transports: ['websocket'] });
  }
  return socket;
}

export function joinBoutiquier(boutiquierId) {
  getSocket().emit('join:boutiquier', boutiquierId);
}
```

### Événement `score:updated`

S'abonner dans le `DashboardScreen` pour animer la jauge en temps réel.

```javascript
// Dans DashboardScreen.js
useEffect(() => {
  const socket = getSocket();
  joinBoutiquier(boutiquierId);

  socket.on('score:updated', ({ finalScore, category, creditLimit }) => {
    // Animer Animated.Value vers finalScore
    Animated.timing(scoreAnim, {
      toValue:  finalScore,
      duration: 800,
      useNativeDriver: false,
    }).start();
    setCategory(category);
    setCreditLimit(creditLimit);
  });

  return () => socket.off('score:updated');
}, [boutiquierId]);
```

---

## 3. Authentification (login par téléphone)

Il n'y a pas d'auth JWT. Le login consiste à retrouver le boutiquier par son numéro de téléphone.

### `GET /boutiquiers/:phone`

`:phone` peut être le numéro de téléphone directement (ex: `237653456789`).

```javascript
// LoginScreen.js
async function handleLogin(phoneNumber) {
  const phone = phoneNumber.replace(/\D/g, ''); // nettoyer
  try {
    const boutiquier = await apiFetch(`/boutiquiers/${phone}`);
    // Stocker en AsyncStorage
    await AsyncStorage.setItem('boutiquier', JSON.stringify(boutiquier));
    navigation.navigate('Dashboard', { boutiquierId: boutiquier.id });
  } catch (err) {
    if (err.status === 404) {
      setError('Numéro non trouvé. Contactez votre grossiste.');
    }
  }
}
```

**Réponse `200`**
```json
{
  "id":            "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  "name":          "Amadou Diallo",
  "phone_number":  "237653456789",
  "category":      "Platine",
  "credit_limit":  "250000.00",
  "current_score": "88.07",
  "activeCredit": {
    "id":          "uuid-credit",
    "amount":      "150000.00",
    "status":      "ACTIVE",
    "due_date":    "2026-06-30T09:54:03.983Z",
    "grossiste_name": "Socada MTN"
  }
}
```

---

## 4. Dashboard boutiquier

### `GET /boutiquiers/:id`

Même endpoint — utiliser l'UUID stocké après login pour les appels suivants.

```javascript
// DashboardScreen.js — rafraîchir au focus
useFocusEffect(
  useCallback(() => {
    apiFetch(`/boutiquiers/${boutiquierId}`).then(setBoutiquier);
  }, [boutiquierId])
);
```

### `GET /boutiquiers/:id/score-history`

Pour un mini-graphique de tendance (optionnel).

```javascript
const history = await apiFetch(`/boutiquiers/${boutiquierId}/score-history?limit=10`);
// history = [{ score, category, recorded_at }, ...]
```

---

## 5. Initier un dépôt (achat stock)

Le boutiquier paie son achat en Mobile Money depuis l'app.

### `POST /deposits`

```javascript
// ActionScreen.js — mode "deposit"
async function handleDeposit({ amount, phoneRaw }) {
  const res = await apiFetch('/deposits', {
    method: 'POST',
    body: JSON.stringify({
      boutiquierId: boutiquierId,
      phoneRaw:     phoneRaw,    // numéro saisi par le boutiquier
      amount:       amount,
      currency:     'XAF',
    }),
  });
  // res.status = "ACCEPTED" → afficher "Validez votre PIN"
  // Le score se mettra à jour via socket.io après confirmation
}
```

**Body**
| Champ | Type | Description |
|-------|------|-------------|
| `boutiquierId` | UUID | ID du boutiquier connecté |
| `phoneRaw` | string | Numéro Mobile Money (peut différer du login) |
| `amount` | number | Montant en XAF |
| `currency` | string | `XAF` |

**Réponse `202`**
```json
{
  "depositId": "uuid",
  "status":    "ACCEPTED",
  "nextStep":  "En attente de confirmation"
}
```

**Réponse `422`**
```json
{
  "depositId": "uuid",
  "status":    "REJECTED",
  "reason":    "INSUFFICIENT_BALANCE",
  "message":   "Solde insuffisant"
}
```

> Après ACCEPTED, attendre l'événement `score:updated` via Socket.io pour confirmer la validation et animer la jauge.

---

## 6. Initier un crédit (payout)

Le grossiste envoie des marchandises, le système initie un payout vers son compte.

### `GET /grossistes`

D'abord récupérer la liste des grossistes pour le sélecteur.

```javascript
const grossistes = await apiFetch('/grossistes');
// [{ id, name, mmo_provider }, ...]
```

### `POST /payouts`

```javascript
// ActionScreen.js — mode "credit"
async function handleCredit({ grossisteId, amount }) {
  const res = await apiFetch('/payouts', {
    method: 'POST',
    body: JSON.stringify({
      boutiquierId: boutiquierId,
      grossisteId:  grossisteId,
      amount:       amount,
      currency:     'XAF',
    }),
  });
  // res.status = "ACCEPTED" → crédit en PENDING_DELIVERY
}
```

**Body**
| Champ | Type | Description |
|-------|------|-------------|
| `boutiquierId` | UUID | ID du boutiquier |
| `grossisteId` | UUID | ID du grossiste choisi |
| `amount` | number | Montant ≤ `credit_limit` du boutiquier |
| `currency` | string | `XAF` |

**Erreurs métier à gérer dans l'UI**
```json
{ "error": "Montant 80000 XAF dépasse la limite de crédit 50000.00 XAF" }
{ "error": "Un crédit est déjà actif ou en cours pour ce boutiquier" }
```

---

## 7. Rembourser un crédit

### `POST /repayments`

Disponible uniquement si `boutiquier.activeCredit.status === 'ACTIVE'`.

```javascript
// ActionScreen.js — mode "repayment"
async function handleRepayment({ phoneRaw }) {
  const credit = boutiquier.activeCredit;
  const res = await apiFetch('/repayments', {
    method: 'POST',
    body: JSON.stringify({
      boutiquierId: boutiquierId,
      creditId:     credit.id,
      amount:       credit.amount,
      currency:     'XAF',
      phoneRaw:     phoneRaw,
    }),
  });
  // res.status = "ACCEPTED" → "Validez votre PIN"
  // Après validation PIN → webhook → crédit REPAID → score:updated
}
```

**Body**
| Champ | Type | Description |
|-------|------|-------------|
| `boutiquierId` | UUID | ID du boutiquier |
| `creditId` | UUID | `boutiquier.activeCredit.id` |
| `amount` | number | Montant du crédit |
| `currency` | string | `XAF` |
| `phoneRaw` | string | Numéro Mobile Money pour le prélèvement |

---

## 8. Détection opérateur (ProviderBadge)

Appeler dès que le numéro a 9+ chiffres pour afficher le badge MTN/Orange en temps réel.

### Via le backend — `POST /deposits` préview

Le backend appelle `/v2/predict-provider` en interne. Pour détecter l'opérateur **avant** de soumettre, utiliser un debounce sur la saisie + un appel deposit "dry-run" n'est pas possible directement.

**Alternative recommandée** : détecter par préfixe côté client.

```javascript
// src/utils/detectOperator.js
export function detectOperator(phone) {
  const digits = phone.replace(/\D/g, '');
  if (!digits.startsWith('237')) return null;
  const local = digits.slice(3); // enlever indicatif Cameroun

  // MTN Cameroun : 65, 67, 68
  if (/^(65|67|68)/.test(local)) return { provider: 'MTN_MOMO_CMR', name: 'MTN', color: '#FFCC00' };
  // Orange Cameroun : 69, 655, 656
  if (/^(69|655|656)/.test(local)) return { provider: 'ORANGE_CMR', name: 'Orange', color: '#FF6600' };

  return { provider: null, name: 'Inconnu', color: '#9CA3AF' };
}
```

```javascript
// ProviderBadge.js
import { detectOperator } from '../utils/detectOperator';

export function ProviderBadge({ phoneNumber }) {
  const op = detectOperator(phoneNumber);
  if (!op?.provider) return null;
  return (
    <View style={[styles.badge, { backgroundColor: op.color }]}>
      <Text style={styles.label}>{op.name}</Text>
    </View>
  );
}
```

---

## 9. Flux complets par écran

### LoginScreen

```
Saisie numéro
  → GET /boutiquiers/:phone
  → 200 : stocker AsyncStorage, naviguer vers Dashboard
  → 404 : "Numéro non enregistré"
```

### DashboardScreen

```
Montage
  → GET /boutiquiers/:id  (profil + activeCredit)
  → Socket.io emit 'join:boutiquier'
  → Afficher ScoreGauge(current_score), badge category, credit_limit
  → Si activeCredit.status = 'ACTIVE' et due_date < TODAY → badge "En retard"

Temps réel
  → socket.on('score:updated') → animer ScoreGauge

Bouton "Acheter du Stock"
  → navigate('Action', { mode: 'deposit' })

Bouton "Crédit Urgence"  (disabled si activeCredit non null)
  → navigate('Action', { mode: 'credit' })

Bouton "Rembourser"  (visible si activeCredit.status = 'ACTIVE')
  → navigate('Action', { mode: 'repayment', creditId: activeCredit.id })
```

### ActionScreen — mode `deposit`

```
Saisie montant + numéro
  → Au fur et à mesure : ProviderBadge (détection préfixe)
  → Soumission : POST /deposits
  → ACCEPTED : "Validez votre PIN sur votre téléphone"
    → Afficher USSD fallback après 30s : "Composer *126#" (MTN) ou "#150*50#" (Orange)
    → Écouter socket 'score:updated' → confirmer succès + animer jauge
  → REJECTED : afficher reason
```

### ActionScreen — mode `credit`

```
Sélecteur grossiste (GET /grossistes)
Slider montant (0 → boutiquier.credit_limit)
  → Soumission : POST /payouts
  → ACCEPTED : "Votre commande est en cours de préparation"
  → 422 : afficher message d'erreur
```

### ActionScreen — mode `repayment`

```
Afficher montant du crédit (lecture seule)
Saisie numéro Mobile Money
  → Soumission : POST /repayments
  → ACCEPTED : "Validez votre PIN pour rembourser"
    → Écouter socket 'score:updated' → "Crédit remboursé, votre score a été mis à jour"
```

---

## 10. Référence des types

### Catégories et couleurs jauge

```javascript
export const CATEGORY_COLORS = {
  Observation: '#ef4444',  // rouge   — score < 25
  Standard:    '#f97316',  // orange  — score 25-49
  Or:          '#eab308',  // jaune   — score 50-74
  Platine:     '#22c55e',  // vert    — score ≥ 75
};

export function getScoreColor(score) {
  if (score >= 75) return CATEGORY_COLORS.Platine;
  if (score >= 50) return CATEGORY_COLORS.Or;
  if (score >= 25) return CATEGORY_COLORS.Standard;
  return CATEGORY_COLORS.Observation;
}
```

### ScoreGauge — animation

```javascript
// ScoreGauge.js — demi-cercle animé
import Animated from 'react-native-reanimated'; // ou Animated de react-native

export function ScoreGauge({ score }) {
  const animVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animVal, {
      toValue:         score,
      duration:        1000,
      useNativeDriver: false,
    }).start();
  }, [score]);

  const rotation = animVal.interpolate({
    inputRange:  [0, 100],
    outputRange: ['-90deg', '90deg'],  // demi-cercle
  });

  const color = getScoreColor(score);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.needle, { transform: [{ rotate: rotation }], backgroundColor: color }]} />
      <Text style={[styles.scoreText, { color }]}>{score.toFixed(1)}</Text>
    </View>
  );
}
```

### Statuts crédit

| Valeur | Affichage recommandé |
|--------|---------------------|
| `PENDING_DELIVERY` | 🟡 "En cours de livraison" |
| `ACTIVE` | 🟢 "Crédit actif" |
| `ACTIVE` + due_date dépassée | 🔴 "En retard !" |
| `REPAID` | ✅ "Remboursé" |
| `DEFAULT` | ❌ "Impayé" |
| `CANCELLED` | ⚫ "Annulé" |

### Codes USSD fallback par opérateur

```javascript
export const USSD_FALLBACK = {
  MTN_MOMO_CMR:  { code: '*126#',    label: 'Composer *126# pour valider' },
  ORANGE_CMR:    { code: '#150*50#', label: 'Composer #150*50# pour valider' },
};
```

Afficher ce fallback dans `ActionScreen` après 30 secondes d'attente sans confirmation.
