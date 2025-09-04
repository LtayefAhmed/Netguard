# NetGuard - Outil de Reconnaissance Réseau Avancé

NetGuard est une application web complète de reconnaissance réseau qui combine tous les outils essentiels de cybersécurité dans une interface moderne et intuitive. Cette application intègre les fonctionnalités de découverte d'hôtes, de scan de ports, et de banner grabbing dans un tableau de bord professionnel.

## 🚀 Fonctionnalités

### 1. Découverte d'Hôtes Actifs
- Scan multi-threadé pour une performance optimale
- Support des sous-réseaux CIDR (ex: 192.168.1.0/24)
- Détection rapide des appareils actifs sur le réseau
- Interface cliquable pour passer directement au scan de ports

### 2. Scanner de Ports Avancé
- Scan personnalisable avec plage de ports configurable
- Détection automatique des services (HTTP, SSH, FTP, etc.)
- Banner grabbing intégré pour identifier les versions
- Affichage détaillé dans un tableau professionnel
- Modal popup pour examiner les bannières complètes

### 3. Scan Rapide du Réseau
- Combinaison de découverte d'hôtes + scan des ports communs
- Test automatique des ports critiques (21, 22, 23, 25, 53, 80, 135, 139, 443, 445, 3389, 8080)
- Vue d'ensemble rapide de la sécurité du réseau
- Cartes interactives pour chaque hôte découvert

## 🛠️ Technologies Utilisées

### Backend
- **Flask** - Framework web Python
- **Threading** - Scan multi-threadé pour les performances
- **Socket** - Connexions TCP pour le scan de ports
- **Subprocess** - Commandes ping système
- **ipaddress** - Gestion des réseaux et adresses IP

### Frontend
- **HTML5** - Structure moderne
- **CSS3** - Design responsive avec variables CSS
- **JavaScript ES6** - Interface interactive
- **Font Awesome** - Icônes professionnelles

## 📋 Prérequis

- Python 3.7+
- Système d'exploitation : Windows, Linux, ou macOS
- Accès réseau pour les scans

## 🔧 Installation

### 1. Cloner le projet
```bash
git clone <url-du-repo>
cd netguard
```

### 2. Créer l'environnement virtuel
```bash
python -m venv venv
```

### 3. Activer l'environnement virtuel

**Sur Linux/macOS :**
```bash
source venv/bin/activate
```

**Sur Windows :**
```bash
venv\Scripts\activate
```

### 4. Installer les dépendances
```bash
pip install -r requirements.txt
```

## 🚀 Utilisation

### Démarrer l'application
```bash
python src/main.py
```

L'application sera accessible à l'adresse : `http://localhost:5001`

### Interface utilisateur

1. **Onglet "Découverte d'Hôtes"**
   - Entrez un sous-réseau (ex: 192.168.1.0/24)
   - Cliquez sur "Découvrir les Hôtes"
   - Cliquez sur une IP trouvée pour la scanner

2. **Onglet "Scan de Ports"**
   - Entrez une adresse IP cible
   - Configurez la plage de ports (défaut: 1-1024)
   - Cliquez sur "Scanner les Ports"
   - Examinez les résultats dans le tableau

3. **Onglet "Scan Rapide"**
   - Entrez un sous-réseau
   - Cliquez sur "Lancer le Scan Rapide"
   - Obtenez une vue d'ensemble complète du réseau

## 🔧 Configuration

### Paramètres par défaut
- **Threads** : 50 (configurable dans `src/routes/netguard.py`)
- **Timeout ping** : 0.5 secondes
- **Timeout socket** : 0.5 secondes
- **Port par défaut** : 5001

### Personnalisation
Vous pouvez modifier ces paramètres dans le fichier `src/routes/netguard.py` :

```python
NUMBER_OF_THREADS = 50  # Nombre de threads
PING_TIMEOUT = 0.5      # Timeout pour les pings
SOCKET_TIMEOUT = 0.5    # Timeout pour les connexions
```

## 📁 Structure du Projet

```
netguard/
├── src/
│   ├── main.py              # Point d'entrée de l'application
│   ├── routes/
│   │   ├── netguard.py      # Routes API principales
│   │   └── user.py          # Routes utilisateur (template)
│   ├── models/
│   │   └── user.py          # Modèles de base de données
│   ├── static/
│   │   ├── index.html       # Interface utilisateur
│   │   ├── style.css        # Styles CSS
│   │   └── script.js        # Logique JavaScript
│   └── database/
│       └── app.db           # Base de données SQLite
├── venv/                    # Environnement virtuel
├── requirements.txt         # Dépendances Python
└── README.md               # Documentation
```

## 🔌 API Endpoints

### Découverte d'hôtes
```
GET /api/discover?subnet=192.168.1.0/24
```

### Scan de ports
```
GET /api/scan/<ip>?start_port=1&end_port=1024
```

### Banner grabbing
```
GET /api/banner/<ip>/<port>
```

### Scan rapide
```
POST /api/quick-scan
Content-Type: application/json
{"subnet": "192.168.1.0/24"}
```

## 🛡️ Considérations de Sécurité

- **Usage éthique** : Utilisez uniquement sur vos propres réseaux ou avec autorisation
- **Respect de la loi** : Respectez les lois locales sur la cybersécurité
- **Environnement contrôlé** : Testez d'abord dans un environnement isolé

## 🐛 Dépannage

### Problèmes courants

1. **Port déjà utilisé**
   ```bash
   # Changer le port dans src/main.py
   app.run(host='0.0.0.0', port=5002, debug=True)
   ```

2. **Permissions insuffisantes**
   ```bash
   # Sur Linux, certains scans peuvent nécessiter sudo
   sudo python src/main.py
   ```

3. **Firewall bloque les scans**
   - Vérifiez les paramètres de votre firewall
   - Autorisez Python dans les exceptions

## 📈 Performances

- **Scan de 254 IPs** : ~2-5 secondes (selon le réseau)
- **Scan de 1024 ports** : ~3-10 secondes (selon la cible)
- **Scan rapide complet** : ~5-15 secondes

## 🤝 Contribution

Les contributions sont les bienvenues ! Pour contribuer :

1. Forkez le projet
2. Créez une branche feature (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add AmazingFeature'`)
4. Poussez vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

## 📝 Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 👨‍💻 Auteur

Développé dans le cadre d'un projet d'apprentissage en cybersécurité et développement web.

## 🙏 Remerciements

- Flask pour le framework web
- Font Awesome pour les icônes
- La communauté Python pour les outils de réseau

---

**⚠️ Avertissement** : Cet outil est destiné à des fins éducatives et de test sur vos propres réseaux. L'utilisation non autorisée sur des réseaux tiers peut être illégale.

