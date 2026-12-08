# PLPH · Annuaire numérique

Carte de visite numérique trilingue de PIERRE Lorvensky Philippe. Le site est statique et ne requiert aucun compte, aucune clé API, aucune police distante ni aucun service de collecte. Les liens WhatsApp et Google Maps ouvrent leurs services respectifs à la demande du visiteur.

## Prévisualisation locale

Avec Node.js 22+ et Python 3, à la racine du projet.

```sh
node scripts/build.mjs
node scripts/build.mjs /tmp/plph-demo/plph-contact
python3 -m http.server 3100 --bind 127.0.0.1 --directory /tmp/plph-demo
```

Ouvrir `http://localhost:3100/plph-contact/`. Une fois le service worker installé, la page et la vCard restent disponibles hors connexion. Les actions qui dépendent d’un réseau ou d’une application externe nécessitent la connectivité ou l’application correspondante. Chrome et Edge peuvent proposer l’installation. Sur iOS, utiliser le menu Partager de Safari puis **Sur l’écran d’accueil**.

## Maintenance

- Modifier les informations dans [data/profile.json](data/profile.json). Le script régénère le HTML, la vCard et la révision du service worker. Conserver les champs académiques dans la forme validée par le propriétaire. Les libellés de l’interface sont traduits dans [locales](locales). Si l’identité change, mettre aussi à jour les descriptions de partage des trois langues et [manifest.json](manifest.json).
- Le logo provisoire est situé dans [assets/images/logo.png](assets/images/logo.png). Remplacer ce fichier par le PNG original. Si nécessaire, rogner uniquement les marges vides pour cadrer le logo circulaire sans changer ses proportions ni ses couleurs. Mettre aussi à jour les icônes PNG dans `assets/icons/` aux dimensions 192 × 192 et 512 × 512. Garder le motif de l’icône 512 × 512 dans le cercle central de diamètre 80 % pour l’affichage masquable.
- Le modèle HTML est dans [scripts/page.html](scripts/page.html). Éditer ce modèle plutôt que le fichier généré. Relancer `node scripts/build.mjs` pour actualiser les fichiers de la racine après toute modification.
- Sur un appareil réel, vérifier Appel, SMS, WhatsApp, e-mail, l’import de la vCard et la recherche Maps. Pour contrôler le mode hors connexion, ouvrir le site en ligne, attendre la fin de l’installation du service worker, désactiver le réseau, puis rouvrir le site.
- Icônes Lucide et encodeur QR de Kazuhiko Arase embarqués localement avec leurs licences dans `assets/`.

## Publication sur GitHub Pages

1. Obtenir l’accord du propriétaire pour publier publiquement les coordonnées et le logo, puis lui faire confirmer leurs valeurs. Un dépôt public rend ses fichiers et son historique consultables.
2. Créer le dépôt public `plph-contact` sur le compte convenu et pousser ce dossier sur la branche `main`.
3. Dans **Settings → Pages → Build and deployment**, choisir **GitHub Actions** comme source.
4. Dans **Settings → Secrets and variables → Actions → Variables**, créer `PLPH_PUBLICATION_APPROVED` avec la valeur `yes`. Le workflow ignore les déploiements tant que cette variable est absente.
5. Lancer **GitHub Pages · PLPH** depuis l’onglet **Actions**, ou pousser un nouveau commit. Le workflow compile les métadonnées Open Graph, les URL de partage et la vCard avec l’adresse fournie par Pages. Il publie uniquement le contenu statique destiné au public.
6. Après vérification de la réponse publique, le workflow produit l’artefact **plph-contact-qr-impression**. Il contient l’URL réelle, un PNG haute résolution et un SVG vectoriel. Les deux images sont décodées pendant l’exécution pour vérifier l’URL. Utiliser le SVG pour l’impression, préserver la marge blanche et faire un essai avec un téléphone sur le bon à tirer.

Si l’adresse publique change, régénérer les QR et remplacer le fichier d’impression. Le QR de prévisualisation pointe vers l’URL locale de l’annuaire.
