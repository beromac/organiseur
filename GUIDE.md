# Installer « Mon organiseur » (environ 20 minutes, une seule fois)

Décompresse d'abord `organiseur.zip` sur ton PC. Tout se fait depuis le PC sur github.com.

## 1. Publier l'application
1. Sur github.com : **+** > **New repository**. Nom exact : `organiseur`. Choisis **Public**. Crée-le.
   (Public = seul le code est visible, jamais tes données.)
2. Clique **uploading an existing file**, glisse tous les fichiers du dossier `application`, puis **Commit changes**.
3. **Settings** > **Pages** > Source : **Deploy from a branch**, branche `main`, dossier `/ (root)` > **Save**.
4. Après 1 à 3 minutes, ton application est à l'adresse `https://TON-PSEUDO.github.io/organiseur/`

## 2. Créer le coffre privé des données
1. **New repository**, nom `organiseur-donnees`, choisis **Private**, coche **Add a README**.
2. Dedans : **Add file** > **Create new file**. Nom : `.github/workflows/rappels.yml`
3. Colle le contenu du fichier `depot-donnees/rappels.yml`, puis **Commit changes**.

## 3. Créer la clé d'accès
1. Ta photo > **Settings** > **Developer settings** > **Personal access tokens** > **Fine-grained tokens** > **Generate new token**.
2. Nom : `organiseur`. Expiration : 1 an (note la date, il faudra la renouveler).
3. **Repository access** : **Only select repositories** > `organiseur-donnees` uniquement.
4. **Permissions** > **Contents** : **Read and write**.
5. Génère et copie la clé. Ne la partage avec personne (ne me l'envoie pas non plus).

## 4. Installer et relier
**PC** : ouvre l'adresse de l'étape 1 dans Chrome ou Edge, puis clique l'icône d'installation dans la barre d'adresse.

**Android** : ouvre la même adresse dans Chrome, menu ⋮ > **Installer l'application** (ou **Ajouter à l'écran d'accueil**).

Sur **chaque appareil** : onglet **Réglages**, saisis `TON-PSEUDO/organiseur-donnees` et la clé, puis **Relier**.
Relie d'abord le PC, attends « À jour », puis relie le téléphone.

## 5. Activer les alertes (application fermée)
1. Sur Android, installe l'application gratuite **ntfy** (Play Store).
2. Dans ton organiseur, **Réglages** : copie le sujet d'alerte.
3. Dans ntfy : **+** > colle le sujet > **S'abonner**. Autorise les notifications.
4. Dans les paramètres Android, autorise ntfy à fonctionner sans restriction de batterie.
5. Sur PC : ouvre `https://ntfy.sh/app`, abonne-toi au même sujet et autorise les notifications.
   Sur PC, les alertes demandent que le navigateur reste ouvert (ou en arrière-plan).
6. Bouton **Tester une alerte** : tu dois la recevoir.

## 6. Vérifier la tâche automatique
Dans `organiseur-donnees` : **Actions** > **Alertes** > **Run workflow**. Une coche verte = tout va bien.

## Test final
Crée un rappel dans 5 minutes sur le PC, attends « À jour », ferme tout : le téléphone doit sonner.

## À savoir
- **Délai de synchro** : quelques secondes après une modification ; l'autre appareil se met à jour à l'ouverture ou sous 30 secondes.
- **Hors ligne** : tu peux saisir ; l'envoi se fait au retour du réseau. Une alerte n'est programmée qu'après « À jour ».
- **Rappels lointains** : ntfy n'accepte que 3 jours à l'avance. GitHub programme la suite trois fois par jour. GitHub peut avoir du retard : évite d'en dépendre pour une échéance critique.
- **Confidentialité** : le texte des rappels transite par le service public ntfy.sh. Le sujet fait office de mot de passe. Pour des informations de travail sensibles, coche **Mode discret** et vérifie que ton employeur l'autorise.
- **Conflits** : si le même élément est modifié sur deux appareils avant synchro, la dernière modification gagne (pour une liste : la liste entière).
- **Limite gratuite** : ntfy.sh limite le nombre de messages par jour, largement suffisant pour un usage personnel normal.
