# Décisions

## Technique

**Zéro dépendance d'exécution hors React.** Les composants utilisent transitions CSS, Web Animations et WebGL2. Rien à installer en plus, rien qui casse à la prochaine version majeure d'une bibliothèque d'animation. Prix : quelques lignes de plus par composant.

**`light-dark()` natif, navigateurs de mars 2024 et après.** Un seul jeu de variables, et un aperçu clair peut vivre dans une page noire. L'optimiseur de Tailwind réécrit cette fonction et fige le mode à la racine : le site le coupe, Vite compresse ensuite.

**Mouvement réduit traité dans les tokens.** Les distances sont multipliées par `--sr-travel`, qui tombe à zéro. Un composant écrit avec les tokens est conforme sans une ligne de plus.

**TypeScript 6.0 et non 7.1.** `typescript-eslint` 8.77 exige une version inférieure à 6.1. Les deux passeront ensemble à une prochaine session.

**Pas de greffon d'accessibilité ESLint.** `eslint-plugin-jsx-a11y` ne déclare pas de compatibilité avec ESLint 10. Compensé par des parcours clavier réels dans le navigateur.

**Deux langues, une seule source.** Le français est écrit d'abord, commentaires compris ; le code, les props, les adresses et les noms de fichiers sont en anglais. L'anglais du reste vient des dictionnaires de `en/`, lus à la construction : aucun fichier n'existe en double, rien ne se traduit au vol, et une phrase sans anglais arrête le contrôle. Les skills et les documents se réécrivent à la main, parce qu'une méthode traduite phrase à phrase se lit mal. Chacun porte l'empreinte du français qu'il traduit : un français retouché se voit aussitôt.

**Le banc d'essai.** Même demande, même modèle (Claude Haiku 5.5), sans puis avec le skill, trois fois. Un autre modèle (Claude Sonnet 5.6) juge chaque réponse seule, sans savoir qu'il y en a deux. 31 skills sur 84 : 358 critères satisfaits sur 525 sans, 501 avec. Le premier relevé a été écarté : une partie des cas reprenait l'exemple de leur propre skill. Toutes les réponses, les ratés et les limites sont dans [`bench/`](../bench/README.md), et la première est que les critères ont été écrits par l'auteur des skills.

**Deux façons de prendre une pièce, une seule source.** `packages/ui` est la seule source écrite à la main. « Copy Code » en tire un fichier unique : outils partagés recopiés, classes du thème traduites en Tailwind standard, variables embarquées sous `:where(:root)` pour que celles du projet l'emportent toujours. La CLI shadcn, elle, installe le fichier d'origine et les variables communes.

**Ce qui est copié est contrôlé.** `pnpm check:copies` passe par le code même du site, copie chaque pièce à chaque réglage prêt, la compile en mode strict et l'affiche dans un projet neuf. À son premier passage, il a trouvé du code mort dans les copies, un exemple sans prop obligatoire et une photo appelée sur un site tiers.

**Une pièce s'installe depuis GitHub, sans site à héberger.** `npx shadcn@latest add compte/dépôt/nom` lit `registry.json` à la racine du dépôt, et `#v0.1.0` fixe une version. Le site sert les mêmes fiches en fichiers, pour qui préfère une adresse. Les deux s'inscrivent avec `pnpm catalog --repo … --site …`.

**Les robots des modèles sont les bienvenus.** Un catalogue fait pour être copié par des agents se laisse lire par eux : `robots.txt` ne ferme rien, et `llms.txt` leur évite de lire les pages une à une.

**Une page se dit de la même façon à une personne et à une machine.** Chaque adresse est une page HTML complète, écrite d'avance, avec son titre, sa description, ses deux langues et ses données structurées. Ces données reprennent mot pour mot ce qui est à l'écran, et `pnpm check:pages` le vérifie. Pas de note, pas d'avis, pas de nombre d'étoiles : nous n'en avons pas.

**Une seule version du code par fiche.** Le site envoyait trois copies du même code : brute, colorée, et déjà écrite dans la page. Il ne garde que la version colorée, et la copie s'en déduit à la lettre près. Un test compare chaque copie au fichier du dépôt, dans les deux langues. Le code d'une page entière et le moteur de recherche n'arrivent que si l'on s'en approche. Une fiche de page pèse 62 Ko au lieu de 415.

**Les variables, en trois formes.** La feuille CSS, la même avec son pont vers Tailwind, et du JSON au format du Design Tokens Community Group (version 2025.10), validé avec son schéma officiel. Ce format ne connaît pas les modes : il y a un fichier pour le sombre et un pour le clair. Le ressort écrit en `linear()` n'y a pas d'équivalent, il reste dans la feuille.

**Des pages 3D, mesurées sur une petite carte graphique.** Celle d'un ordinateur portable sans carte dédiée. Tenir 60 images par seconde y a demandé six choses : dessiner d'abord ce qui est devant, compiler les programmes à côté de la page, ne refaire que deux ombres par image, réserver les matières coûteuses à ce que l'on voit de près, remplacer une boucle de points par un champ de distance, et ne rien allouer pendant qu'on dessine.

**Des adresses en anglais, les mêmes dans les deux langues.** `/en` devant, rien d'autre ne change : passer d'une langue à l'autre garde la page et ses réglages.

## Artistique

**Noir, sans accent.** Fond `#050505`, surfaces `#0B0B0D` et `#111114`, traits blancs à 8 % (18 % au survol). Boutons, sélection et focus sont blancs. Aucune couleur n'appartient à l'interface.

**La couleur est une température.** Les effets émettent de la lumière : elle va de la braise à la glace (`ember`, `amber`, `day`, `ice`). Une teinte dit donc quelque chose, et deux effets côte à côte restent dans le même monde.

**Polices.** Sofia Sans pour tout le texte : dessin d'instrument, chiffres de même largeur, titres serrés à −0,04 em. Commit Mono pour les données techniques, en capitales de 11,5 px. Commissioner a été écartée après mesure : ses chiffres ne s'alignent pas dans un tableau.

**Trois séries de données, pas quatre.** Le vert prévu en quatrième se confondait avec l'ocre pour une personne daltonienne (écart de 1,4 pour un seuil de 8). Retiré plutôt que toléré.

**Une pièce au centre.** L'accueil montre une seule scène à la fois, réglable et copiable sur place. Le reste de la page est calme.

## Passes de direction artistique

### Transitions et scènes
- **Encore générique :** les démos de transitions utilisent des contrôles volontairement neutres ; seules, elles ressemblent à n'importe quel formulaire soigné. L'identité vient de l'orbe, de la mosaïque et de la grille de données.
- **Retiré :** le halo prévu autour de l'orbe et la pointe brillante du faisceau. La forme (relief, cercles, faille) porte l'état sans eux. `border-beam` n'a pas de shader : un trait de 1,5 px coûte moins cher en 2D.
- **Vérifié :** 32 montages et démontages par scène, aucun contexte vivant, aucune image au repos ni hors écran, tampon plafonné à 2. Le premier passage de ce test était un faux vert (la scène ne se remontait pas) : il exige désormais la preuve du montage.

### Interface d'agent, graphiques, interactions
- **Encore générique :** la zone de dépôt au repos et la carte d'appel d'outil restent proches de ce qui se fait ailleurs. Leur différence est dans le comportement (refus pendant le geste, chemin coupé au milieu), invisible sur une capture.
- **Retiré :** les infobulles des graphiques. Avant, après et écart sont écrits ; la cohorte se lit en phrase sous le titre. L'icône de fichier et le contour pointillé de la zone de dépôt ont disparu au profit de quatre équerres.
- **Vérifié :** 65 comportements dans le navigateur, 14 tests unitaires. Ils ont trouvé deux vrais défauts, corrigés à la source : un `.zip` n'était pas refusé avant le lâcher, et la recherche classait « Ré**gl**ages » devant « **G**rand **L**ivre ».

### Skills
- **Encore générique :** le plan commun (activer, procédure, exemples, limites) rend les 31 skills reconnaissables de loin. C'est voulu pour un agent ; à la lecture humaine, seules les dernières sections les distinguent.
- **Retiré :** trois statistiques sans source écrites de mémoire (part des bugs de produit derrière un test instable, part des appels à disqualifier, une moyenne de secteur). Un skill qui interdit les chiffres inventés ne peut pas en contenir.
- **Vérifié :** 7 scripts testés contre des valeurs publiées (Wilson, Newcombe, loi normale) et contre les chiffres cités dans les skills ; article 28 relu dans le texte. Les tests ont refusé un exemple de palette et une durée fausse avant qu'ils ne soient publiés.

### Première version du site
- **Encore générique :** les pages de liste (sommaire à gauche, aperçu à droite) suivent un plan connu. Leur force est l'aperçu vivant, pas la mise en page.
- **Retiré :** le « 95 % » géant du graphique de preuve (« 162 sur 171 critères satisfaits » dit la même chose sans crier), douze citations tronquées sous la preuve d'accueil, les barres de couleur sur le côté des citations.
- **Vérifié :** 42 étapes de parcours, 146 visites de page, 24 éléments seuls à 320 px. Défauts trouvés et corrigés : quatre composants élargissaient un petit écran, l'onglet animé flashait en noir au chargement, l'indicateur « en cours » recalculait la page à chaque image (140 ms de mise en page toutes les 1,2 s, 1 ms après correction), et les valeurs se retournaient dans une page de droite à gauche (`+87` devenait `87+`).

### Refonte noire et dépôt public (22 décembre 2026)
- **Encore générique :** le plan d'une page de pièce (scène, réglages à droite, onglets de code) est celui de tous les bons studios. Il est gardé parce qu'on le comprend sans l'apprendre. La liste des skills reste une liste.
- **Retiré :** les trois thèmes et leur menu, l'accent magenta, deux polices, la grille de papier, le globe comme sommaire (devenu une pièce parmi d'autres), la colonne d'icônes et la rangée d'états sous la scène, que les réglages prêts remplacent. Le menu ou l'interrupteur qui répétait ces mêmes réglages a disparu aussi. Dans la goutte de liquide, un reflet ajouté qui dessinait un cône.
- **Vérifié :** le compte exact des contrôles est écrit par `pnpm check` dans `docs/STATUS.json`. Ils ont trouvé neuf vrais défauts, corrigés à la source : deux shaders trop chers sur un écran dense (le globe calculait trois fois son relief, Voice Glow recalculait 24 couleurs par pixel), un shader qui ne compilait pas, des pourcentages retournés de droite à gauche dans deux graphiques, un contraste à 4,16 pour 4,5 demandés, une option coupée au bord des réglages, et les trois défauts des copies cités plus haut.

### Le hub (22 décembre 2026)

**Effets et 3D**
- **Encore générique :** la bille de chrome est un motif courant. La sienne se justifie par ce qu'on en fait : elle monte vers le pointeur, et ses lampes se règlent.
- **Retiré :** une bonne part de l'irisation de la carte à reflet, qui tournait à l'arc-en-ciel.
- **Vérifié :** vingt effets montés et démontés quinze fois, aucun contexte vivant, aucune image calculée au repos, démontée ou cachée.

**Trente démonstrations**
- **Encore générique :** la grille de cartes. Elle sert à comparer, donc elle reste.
- **Retiré :** des phrases de fiches qui promettaient plus que ce que font les composants.
- **Vérifié :** chaque fiche dit pourquoi le geste marche et quand ne pas l'employer. Le générateur refuse une fiche dont le composant n'existe pas.

**Quatre-vingt-onze composants, trente-trois transitions**
- **Encore générique :** l'interrupteur, le menu et la bulle d'aide ressemblent à ceux des autres. C'est ce que l'on attend d'eux.
- **Retiré :** les graduations de 2,5 en 2,5. Arrondies, elles s'écrivaient 3, 5, 8 : une échelle fausse, dans tous les graphiques.
- **Vérifié :** 139 gestes au clavier et à la souris, 364 mises en page de droite à gauche. Ces dernières ont trouvé une vingtaine de pièces où une valeur se retournait.

**Quatorze moteurs**
- **Encore générique :** la fiche licence, poids, version. Elle répond à la question que l'on se pose.
- **Retiré :** une limite fausse sur la fiche de Shifty, qui sait interpoler les couleurs et les unités. Essayer chaque moteur a corrigé ce que sa documentation laissait croire.
- **Vérifié :** les licences, dépendances indirectes comprises. Lume, sous MIT, amène un paquet sous LGPL-3.0 : c'est écrit sur sa fiche et dans `THIRD_PARTY_LICENSES.md`, et la génération s'arrête si un autre arrive.

**Soixante-six skills**
- **Encore générique :** le plan commun, pour la même raison qu'avant.
- **Vérifié :** le format, les cinq cas de chacun et les scripts. **Pas l'effet :** dix skills seulement ont été essayés avec et sans.

**Cinq kits**
- **Encore générique :** le tableau de bord d'abonnements. Ses filtres recalculent tout, et ses états vide, en attente et en panne existent : c'est là qu'il se distingue.
- **Écarté :** l'export en projet Vite autonome prévu au plan. Un kit s'installe par la CLI shadcn dans le projet que l'on a déjà.
- **Vérifié :** chaque situation, sur ordinateur et téléphone, puis un parcours complet. Un vrai défaut trouvé : juste après un accord, l'écran sautait à une autre tâche.

**Globe et compteur**
- **Encore générique :** un globe de points. Le sien montre où il fait jour, et chaque onde est une vraie arrivée quand le compteur est branché.
- **Retiré :** le resserrement des points vers les pôles : ils sont maintenant à distance égale. En panne, le chiffre « en ligne » disparaît au lieu de rester périmé.
- **Vérifié :** quarante faux navigateurs contre le Worker, sur cette machine. Jamais déployé sur un vrai compte Cloudflare.

**Serveur MCP**
- **Encore générique :** trois outils de lecture, comme beaucoup de serveurs de catalogue.
- **Retiré :** un tiers de `llms.txt`, trop long pour un index. Les détails sont dans `llms-full.txt`.
- **Vérifié :** huit tests, et une vraie session de Claude Code qui a trouvé la bonne pièce en deux appels.

**Finition**
- **Encore générique :** la barre latérale en arbre. On la comprend sans l'apprendre.
- **Retiré :** les phrases coupées par « … » sur les cartes, le filet sous les compteurs en direct, et un tiers du poids chargé à l'arrivée (222 puis 149 Ko compressés) : une page ne charge plus le code des autres.
- **Vérifié :** le site entier dans Chrome, Firefox et WebKit. Les copies ont montré six composants qui ne passaient pas le typage strict une fois collés ailleurs : corrigés à la source.
- **Appris :** un contrôle rouge seulement quand la machine est lente n'est pas forcément un faux. Trois de ces échecs montraient de vrais défauts : le globe repartait avec l'élan du lancer après être venu de face, il ne tournait pas au clavier sans WebGL, et la carte de plan perdait la souris quand React déplaçait la ligne tenue.
- **Adresses :** le registre du site renvoie au site, celui du dépôt à GitHub. `pnpm catalog --repo … --site …` inscrit les deux, et un test vérifie qu'aucune copie ne renvoie à l'autre.

**Reprise des fondations**
- **Encore générique :** rien de visible. Ce lot ne change presque pas l'allure des pièces, seulement leur tenue chez les autres.
- **Retiré :** les couleurs, l'arrondi et les polices que l'installation imposait au projet d'accueil. Chaque pièce arrive dans `components/sillage/`, avec les seules variables qu'elle emploie, et une règle du projet passe toujours devant.
- **Vérifié :** quatre-vingt-dix situations limites dans un navigateur, et une installation complète par la CLI shadcn sous Vite puis sous Next.js. Vrais défauts trouvés ainsi : un effet posé en fond de section ne s'affichait pas, le carrousel s'arrêtait à dix-sept pixels du centre, le ruban lumineux disparaissait sur fond clair.
- **Appris :** une classe Tailwind de la pièce peut battre celle de l'utilisateur, selon l'ordre de la feuille de style. `[:where(&)]:` règle la question, et un test le garde.

**Pièces d'agent : code, réponse, conversation, terminal, appel, schéma**
- **Encore générique :** la conversation en deux colonnes de bulles. On la reconnaît, et c'est voulu.
- **Retiré :** la coloration à huit teintes. Le langage s'efface, ce que l'auteur a écrit ressort : deux couleurs. Dans le schéma, aucune position à donner : il se range seul, et la vue suit le travail.
- **Vérifié :** une réponse coupée au milieu d'un tableau ou d'un bloc de code ne saute jamais. Terminal et code restent de gauche à droite dans une page arabe.

**Formulaires, pages et tableau de cartes**
- **Encore générique :** le champ de texte. Il se distingue par ce qu'il ne fait pas : juger pendant que l'on tape, couper un texte trop long.
- **Retiré :** le calendrier où l'on doit cliquer. On écrit « 12 au 18 mars » ou « lundi », il comprend dans neuf langues ; le calendrier suit.
- **Vérifié :** à la souris, au doigt et au clavier, trente-quatre situations. Un défaut trouvé partout dans la bibliothèque : sous 16 px, un champ fait zoomer l'iPhone. Corrigé partout, et un test le garde.

**Graphiques : parts, jauge, répartition, points**
- **Encore générique :** la jauge en arc. Ses deux repères, que la valeur pousse et ne ramène jamais, viennent du thermomètre à minima et maxima.
- **Écarté :** le camembert. Comparer des angles, l'œil le fait mal : les parts d'une barre descendent sur une même ligne, sans changer de longueur.
- **Vérifié :** des pourcentages arrondis qui font toujours 100, dix mesures géantes qui n'écrasent pas les autres, des noms qui ne se touchent jamais.

**Effets de texte**
- **Encore générique :** le nombre qui roule. Le sien ne revient jamais en arrière : de 9 à 0, il passe la dizaine.
- **Retiré :** le texte découpé en lettres. Le vrai texte reste en place, seules des copies bougent : il se lit, se copie et garde ses retours à la ligne.
- **Vérifié :** les lettres copiées arrivent à moins d'un pixel des vraies ; une écriture liée, comme l'arabe, passe mot par mot.

**Chercher, ranger, choisir**
- **Encore générique :** la barre de recherche. Elle range ses réponses par pertinence, corrige une faute et dit quand un mot ne donne rien, au lieu d'afficher autre chose.
- **Retiré :** le code, les props et les prompts de `registry/index.json`. L'index passe de 768 à 323 Ko, chaque fiche garde les siens.
- **Vérifié :** le poids, les besoins et le nombre de vérifications de chaque fiche sont calculés, jamais écrits à la main. Sans WebGL, les quatorze effets concernés gardent une image ou disent pourquoi.

**Votre marque, votre sélection, vos textes**
- **Encore générique :** le panneau où l'on donne sa couleur. Il en fait plus qu'un sélecteur : une couleur trop pâle ou trop sombre est ajustée jusqu'à se lire, dans chaque mode, et il le dit.
- **Retiré :** l'encre des états choisis, dans trente pièces. Elle ne serait jamais devenue la couleur de personne ; `mark` dit ce que l'on tient, `ink` ce que l'on lit.
- **Vérifié :** le code copié, le code affiché, le prompt et la commande portent la même marque et la même langue. Les textes anglais de quatre-vingt-deux pièces vivent dans un seul fichier, et un test refuse celle qui n'en a pas.

**Pages écrites d'avance et partage**
- **Encore générique :** la page d'une pièce garde le même plan pour toutes. C'est ce qui permet d'en comparer deux.
- **Retiré :** la page vide en attendant le script. Chaque adresse a son titre, sa description et son contenu dans le fichier, et l'image de partage montre la vraie pièce.
- **Vérifié :** chaque page des deux langues, sans navigateur : titres, liens, images, langue, poids. Une pièce qui ne sait pas se dessiner sans navigateur arrête la construction.

**Kits : une porte, un échantillon**
- **Encore générique :** la liste à gauche et le détail à droite de la salle de contrôle. Une personne qui surveille ne veut pas être surprise.
- **Retiré :** les données d'exemple mêlées au code. Elles tiennent dans `sample.ts`, que l'on supprime une fois la porte du kit écrite ; TypeScript montre les lignes qui restent.
- **Vérifié :** les cinq kits branchés sur des serveurs qui échouent une fois, répondent tard ou parlent sans prévenir.

**Skills : soixante-dix-sept, dont trente et un mesurés**
- **Encore générique :** le plan commun, toujours pour la même raison.
- **Écarté :** un script d'accompagnement à chaque skill. Il n'y en a que là où un calcul fait à la main se trompe.
- **Vérifié :** onze skills corrigés d'après leurs échecs, puis mesurés sur un cas neuf. Quatre n'apportent rien de mesurable, et leur page le dit.
- **Appris :** un skill peut faire pire que rien. Avant sa correction, `data-breach-first-day` satisfaisait douze critères là où le modèle seul en satisfaisait quinze. Seul un essai sans, puis avec, pouvait le montrer.

**Entrer, commencer, régler : huit pièces de produit**
- **Encore générique :** la page de connexion et le pouce levé. On doit les reconnaître sans réfléchir : la surprise y ferait perdre des gens.
- **Écarté :** la seconde page des cookies, le pourcentage d'avancement et l'illustration des pages vides. À la place : tous les choix au même niveau, « 3 sur 5 », et le filtre qui cache tout.
- **Vérifié :** vingt-sept situations, au clavier, avec un serveur lent, muet ou qui refuse. Les cookies suivent la recommandation de la CNIL : refuser aussi simplement qu'accepter, les usages dès le premier écran, le choix redemandé après six mois.
- **Appris :** deux avis donnés coup sur coup pouvaient se croiser sur le serveur, et le mauvais rester. Ils partent maintenant l'un après l'autre.

**Demander, retenir, retoucher : onze pièces**
- **Encore générique :** le nuancier carré, que tout le monde reconnaît. Le sien trace la limite de lecture dans le carré : on la voit avant de la franchir.
- **Écarté :** le cadre de sélection au doigt, qui bloquerait le défilement ; la réponse cochée d'avance dans la question d'un agent ; une couleur par ruban dans un schéma de flux.
- **Vérifié :** quarante-quatre situations, dont un envoi refusé, une photo illisible et deux doigts sur l'écran. Les copies ont montré deux pièces qui ne compilaient plus une fois collées ailleurs : une constante partagée arrivait sous celle qui la lit. L'assemblage la remonte.
- **Appris :** Safari lit le WebP et ne l'écrit pas. Il rend un PNG à la place, cinq à huit fois plus lourd pour une photo, sans le dire. Le recadreur passe alors en JPEG, sauf si la photo a du transparent.

**Régler et commencer : deux kits de plus**
- **Encore générique :** la liste des pages à gauche des réglages. On y vient une fois par mois : on doit s'y retrouver sans rien apprendre.
- **Écarté :** la visite guidée, le compte demandé à l'entrée et le formulaire en trois écrans. À la place : une phrase à compléter, la vraie page à côté, et une adresse mail demandée au moment où elle sert.
- **Vérifié :** treize situations avec un serveur qui refuse une fois, puis accepte. Un code déjà utilisé n'est pas redemandé parce que l'étape suivante a échoué, et le clavier garde sa place quand une ligne disparaît.
- **Appris :** monter une application trouve ce qu'une démo ne montre pas. Une fenêtre et un panneau en train de se fermer répondaient encore à Entrée, et lançaient l'action deux fois. Le crayon du texte corrigé sur place tombait sous la ligne. Les trois composants sont corrigés.

**Calmer ce qui tremblait**
- **Encore générique :** des barres qui montent avec la voix. On les reconnaît sans explication, et c'est ce qu'on leur demande.
- **Écarté :** suivre le son au plus près. Le volume d'une voix change cent fois par seconde ; dessiné tel quel, il donnait quarante inversions par seconde sur le composeur. Il est maintenant lissé en secondes, donc pareil à 30, 60 ou 120 images par seconde, et une barre passée ne bouge plus.
- **Vérifié :** les 129 composants, mesurés image par image avant et après. Treize scènes devenaient vides à chaque pas quand la fenêtre changeait de taille, vingt et une l'étaient à leur première image : aucune aujourd'hui. Chaque pièce a aussi été quittée en pleine action, quatre fois : aucun écouteur, minuteur, son ou contexte 3D ne reste.
- **Appris :** changer la taille d'un canvas l'efface, et l'image suivante arrive trop tard ; il faut redessiner tout de suite. Des traits plus serrés que six pixels scintillent dès qu'ils tournent. Et quand React écrit la position d'arrivée avant que l'animation ne parte, on la voit une image.

**Sillage Research : le nom, l'en-tête et le serveur MCP**
- **Encore générique :** l'étoile de GitHub en haut à droite. On la cherche là, on la reconnaît sans lire.
- **Écarté :** un anneau et un point pour le signe, qui faisaient un œil. Il a maintenant trois cercles qui se touchent à l'avant, comme les ondes devant ce qui avance. Écarté aussi : un nombre d'étoiles tant que le dépôt n'a pas d'adresse. Le bouton le dit au lieu de l'inventer.
- **Vérifié :** le serveur MCP dans le moteur de Cloudflare, sur cette machine. Il parle les deux langues, rend du code, et refuse une page web qu'il ne connaît pas. Le compteur, avec un GitHub imité : en ligne, à zéro, qui refuse, muet. Une seule demande par demi-heure.
- **Appris :** ChatGPT et Claude, dans un navigateur, ne savent brancher qu'une adresse publique. D'où un serveur servi par le site lui-même. Les index de recherche sont dans le fichier du serveur, et prêts avant la première demande : les lire à ce moment-là aurait pris plus que les dix millisecondes du plan gratuit. Et des onglets trop serrés coupaient leurs noms à deux lettres : la rangée défile maintenant, dans tous les sites qui copient la pièce.

**Vingt-quatre pages, vingt-quatre mises en scène**
- **Encore générique :** le bouton d'appel et le pied de page. On doit savoir où cliquer, même sur une page qui surprend.
- **Écarté :** la même page noire, vingt-quatre fois. Chacune part d'un objet du métier : le mouvement d'une montre, la gravure d'un billet, un disque qui sort de sa pochette, la carte de Minard. Écartées aussi, six variations de plus : vingt-quatre pages finies valent mieux que trente à moitié.
- **Vérifié :** plus de cinquante vérifications par page et par langue : ordinateur, petit portable, tablette droite et couchée, téléphone droit, court et couché, 320 px, clavier, mouvement réduit, puis les images par seconde, section par section. Une page au repos ne dessine plus rien.
- **Appris :** sur un téléphone, une page trop large se dézoome, et le débordement mesuré tombe à zéro. Une page dépassait de 27 pixels sans que rien ne le dise : la mesure part maintenant de la largeur demandée. Et deux tailles Tailwind sur le même élément se départagent selon la feuille de style, jamais selon l'ordre où on les écrit. Quinze textes, sur dix pages, n'avaient pas la taille voulue. Enfin, un titre réglé sur la largeur ne suffit pas : un petit portable ne laisse que 650 pixels de haut, un téléphone couché 390, et un iPhone droit perd 180 pixels quand Safari montre ses barres. Seize pages y serraient, coupaient ou mêlaient leurs textes. Un contrôle compare maintenant l'encre des lettres, écran après écran, et la scène mesure la place que le texte lui laisse. Sur un grand titre, la queue d'un « y » descend plus bas que l'interligne : la marge se compte dans sa taille, pas en pixels. Sur sept pages, un interligne trop serré faisait fondre une ligne du titre dans la suivante : le même contrôle le voit.
- **Appris, en regardant de vrais formats de téléphone :** l'objet et le texte se partagent l'écran, ils ne se superposent pas. Couchés, ils se tiennent côte à côte ; debout, l'objet se loge dans la bande que le texte laisse libre, mesurée sur la page et mesurée de nouveau quand la police arrive. Une scène doit aussi compter en pixels de mise en page, pas en points de l'écran : à trois points par pixel, un seuil de largeur ne se déclenchait jamais, et l'essai à un point par pixel n'en disait rien. Le contrôle tourne donc à la densité d'un vrai téléphone.
- **Appris, barre du navigateur comprise :** sur un vrai téléphone, l'écran change de hauteur pendant qu'on lit. Le texte se posait sur l'écran court, la scène sur l'écran long : jusqu'à 82 pixels d'écart, et sur quinze pages des étiquettes à côté de leur pièce ou un titre sur la scène. Un navigateur d'essai à taille fixe n'en disait rien. Tout se compose maintenant sur l'écran court, et la scène continue de se dessiner sous la barre. Ailleurs, ce qui est dans le fil de la page se mesure en `svh` : en `dvh`, la suite sautait à chaque repli. Même piège avec un seuil `@media (max-height)` : dix pages en avaient un que le repli pouvait franchir. La norme ne dit pas si ces seuils suivent la barre ; plutôt que de parier, ils sont devenus des formules en `svh`, et un test refuse les suivants. Le contrôle garde désormais la barre, et passe aussi sur le plus petit iPhone.
- **Appris, dans le moteur de Safari :** `text-wrap: pretty` n'y veut pas dire la même chose. Chrome retouche les quatre dernières lignes d'un paragraphe ; WebKit [les retravaille toutes](https://webkit.org/blog/16547/better-typography-with-text-wrap-pretty/), et en ajoute parfois une. Sur un téléphone couché, cette ligne pousse un bouton hors de l'écran. La règle venait du site, pas des pages : une page copiée ne se coupait donc pas comme son aperçu. Chaque page porte maintenant `text-balance` à sa racine, que [la norme](https://www.w3.org/TR/css-text-4/#text-wrap-style) empêche d'ajouter une ligne, et le site ne déteint plus sur elle. Le contrôle des pages tourne aussi dans WebKit, avec `--safari`.

**L'accueil, la première seconde**
- **Encore générique :** un titre, une phrase, deux boutons. En trois secondes, on doit savoir ce que c'est, que c'est gratuit, et comment le prendre.
- **Écarté :** la bande de vignettes de plus en plus petites, la scène bord à bord, la rangée de grands chiffres, et un tableau comparatif de trente et une lignes. Il en reste cinq, avec la date de lecture des prix et leurs adresses. Un concurrent en est absent : ses prix ne se lisent qu'une fois connecté.
- **Vérifié :** sur un téléphone lent, le plus grand élément s'affiche en 1,3 seconde au lieu de 3,4, sans que rien ne bouge ensuite.
- **Appris :** une ligne qui remplit presque sa largeur passe à la ligne tant que la vraie police n'est pas là, puis la page remonte d'un coup. Il lui faut un peu de marge.

**Des aperçus qui jouent tout seuls**
- **Encore générique :** la flèche blanche du pointeur. On doit comprendre en une seconde que quelqu'un se sert de la pièce.
- **Écarté :** l'image fixe, qui ne dit rien d'une transition ; la vidéo de chaque petite pièce, lourde et périmée à la première retouche ; l'animation au survol, que personne ne devine sur un téléphone. Dans une carte, la vraie pièce tourne, et une main dessinée s'en sert : elle appuie, écrit, glisse, apporte un fichier. Les pages, les kits et les moteurs sont filmés : vingt-quatre scènes 3D à la fois ne tiennent sur aucune machine.
- **Vérifié :** `pnpm check:alive` regarde chaque carte jouer pendant que quelqu'un écrit dans la page. Elle doit bouger, aller au bout de son geste, et ne prendre au visiteur ni son focus, ni ses lettres, ni sa place, ni son presse-papiers. En mouvement réduit, tout est immobile et aucun film n'est téléchargé.
- **Appris, sur les pièces :** les voir toutes jouer en même temps a trouvé ce que trois mille vérifications ne disaient pas. Plusieurs écoutaient la page entière, et répondaient au geste d'une voisine. Deux graphiques n'avaient jamais joué leur entrée. Le reflet d'un bouton était une ombre en thème sombre. Un plan dessiné par anime.js perdait ses étiquettes : sur un texte SVG, `y` y désigne l'attribut, pas le déplacement.
- **Appris, sur le navigateur :** dans une zone inerte, un clic envoyé agit, un focus non. `dialog.show()` y retire quand même le focus au champ où la personne écrit, dans Chrome. Une carte qui change de hauteur fait glisser la page, parce que le navigateur s'en sert de repère : `overflow-anchor: none` l'en empêche. Et `starting:` ne peut rien contre une valeur écrite dans `style` : il lui faut `!`.
- **Appris, sur les films :** l'horloge de la page est tenue, donc une machine lente rend le même film qu'une rapide. Encore faut-il partir du même point : compté en secondes depuis le chargement, le départ a donné neuf affiches sans leur scène, un jour où la machine était occupée. Il se compte en images, à partir de la première que la scène dessine. Le moteur de Safari, lui, télécharge un film dès qu'il a une adresse, même avec `preload="none"` : elle attend donc dans `data-film`. Une application entière ne se lit pas dans une carte : la caméra s'approche de ce que fait la main, et le navigateur redessine cette partie-là, sans la flouter. Et le mur de l'accueil ne lit qu'un film pour ses vingt-quatre pages : vingt-quatre vidéos, sur un téléphone, n'auraient jamais démarré.

**Sept skills de plus : opérations, support, juridique**
- **Encore générique :** la trame commune, de « quand l'activer » aux limites. D'un skill à l'autre, on doit retrouver la même chose au même endroit.
- **Écarté :** rédiger une politique de confidentialité ou des conditions générales. C'est le travail d'un juriste. Regarder ce qu'un site pose avant tout clic, ou préparer une annonce honnête, non.
- **Vérifié :** les règles de droit, lues dans les textes de la CNIL, la directive et le règlement européens et la fiche du service public ; Légifrance refuse la lecture automatique, ses articles sont donc cités d'après ces sources. Les deux scripts donnent les mêmes nombres dans les deux langues, et celui des traceurs a lu une vraie capture de navigateur. Pas mesurés avec et sans : la mesure consomme un abonnement.
- **Appris :** la CNIL sépare ce qu'elle exige de ce qu'elle recommande. Tout ranger sous « interdit » donne de faux verdicts, et cache le vrai : ce qui part avant le premier clic.

**Cent sites, cent métiers**
- **Encore générique :** les neuf parties. Un visiteur cherche ce que fait le produit, qui s'en sert, ce que ça coûte, une réponse à sa question et où cliquer. Elles y sont toutes, dans un ordre qui change.
- **Écarté :** un gabarit recoloré cent fois. Chaque site part d'un objet de son métier, et cet objet fait le travail du produit : la marée monte jusqu'à la réponse, un chat dort sur les journaux du serveur, une tour juge onze lignes sales. Écartés aussi : les logos, les phrases et les captures des références, les chiffres de clients sans source, et la rangée de marques célèbres. Une référence se lit sur la fiche, jamais dans le site. Les textes des sites ont été comparés mot à mot à ceux des cent pages de référence, dans les deux langues : dix phrases trop proches ont été réécrites.
- **Vérifié :** chaque site est ouvert sur un ordinateur, une tablette couchée, un téléphone et à 320 px, puis au clavier, en mouvement réduit et en anglais. Rien ne déborde, rien n'est coupé, aucun titre n'a deux lignes qui se touchent de 320 à 1 920 px, la démonstration répond et va au bout toute seule, le menu du téléphone s'atteint même couché. Un test compare les cent entre eux : deux voisins n'ouvrent jamais de la même façon, aucun ne reprend les couleurs et les polices d'un autre, et dans un même métier, aucun n'enchaîne les mêmes sections.
- **Appris, sur les grilles :** une colonne sans `minmax(0, 1fr)` s'élargit jusqu'à son plus long mot, et un cadre qui coupe le cache. Rien ne déborde, il manque un bout de phrase. Le contrôle mesure donc aussi ce qui est coupé. Et dans Tailwind 4, `outline-none` éteint jusqu'au contour demandé pour le clavier : un test le refuse.
- **Appris, sur les deux langues :** un mot affiché qui sert aussi d'étiquette au code se traduit à un endroit et pas à l'autre. La démonstration s'arrête alors en anglais, et en anglais seulement. Les étiquettes sont donc en anglais dès la source, un séparateur de milliers se demande à la langue de la page, et chaque site est joué dans les deux langues.
- **Appris, sur la typographie :** un nombre se sépare de son unité dès que la phrase passe à la ligne. Dans les sites, `pnpm check:typo` lie les deux, sauf dans un dessin ou une police.
- **Appris, sur le poids :** cent sites dans la feuille de style commune l'auraient alourdie pour tout le monde. Chacun apporte la sienne avec son code, au moment où on l'ouvre.
- **Appris, sur le téléphone :** un tableau qui glisse de côté cache sa dernière colonne, et rien ne le dit. Les tarifs se lisent donc sans glisser : la question passe au-dessus de ses réponses, et les offres restent côte à côte.
- **Accueil :** les cent sites tiennent sur un mur, avec une seule image et un seul film. Celui où la souris s'arrête sort du mur et joue le sien. Au clavier et au lecteur d'écran, on passe par « Tous les sites » : cent arrêts avant la suite de la page seraient une punition.

**La version anglaise**
- **Encore générique :** le mot « English » en haut de la page. On le cherche là.
- **Écarté :** deux copies du site, et la traduction par le navigateur. La première vieillit mal, la seconde traduit aussi le code.
- **Vérifié :** les textes, les commentaires du code copié, les kits, les films, les images et les skills. Le code traduit compile, les scripts anglais donnent les mêmes nombres que les français, et le site anglais a ses propres parcours.
- **Appris :** traduire relit la source. Une vingtaine d'exemples gardaient des identifiants en français : ils sont corrigés à la source, donc dans les deux langues. Un mot court change aussi de sens avec l'endroit : « Entrée » est une touche ici, une prise sur un synthétiseur là. Et un outil qui trie ce qui se lit se trompe en silence : il prenait pour un chemin tout commentaire commençant par une barre. Un mot seul et sans accent, comme « composants », passait aussi pour une étiquette de code : l'outil connaît maintenant le vocabulaire français du dépôt. Et un contrôle relit ce que la version anglaise fait copier, à la recherche de français.

## Références

**Ce qui rend `libraries.dev` agréable, observé sur captures :** tout vit dès le premier regard ; un nom court et cinq mots par pièce ; les réglages et la copie à portée de main. Repris comme principes, dans notre dessin.

**Rien n'a été copié** des neuf sites de référence : ni code, ni textes, ni images. Quand un site ne précise pas sa licence, il n'a été que regardé.

## Sources étudiées

**Cinq catalogues, regardés le 25 décembre 2026.** Pages publiques lues, principes retenus, rien d'autre. Aucun n'affiche de licence qui autorise la reprise : ni code, ni image, ni texte, ni nom de pièce n'en vient. Les 26 pièces ajoutées sont écrites ici, sans dépendance.

| Référence | Principe retenu | Ce qui en est sorti |
|---|---|---|
| motionin.design | Une section entière, avec son mouvement, se copie d'un geste | Neuf sections web, au défilement et au survol |
| cta.gallery | Un appel à l'action se juge en situation | Six CTA. Chacun porte une note UX avec sa source, obligatoire dans la fiche |
| grainient.supply | Un fond se règle au lieu de se télécharger | Six fonds réglables dans le Studio, définition plafonnée à 2, figés en mouvement réduit |
| reelfolio.io | Montrer des projets en mouvement, pas en grille | Cinq blocs de présentation, faits de vrais composants et non de captures |
| mobbin.com | Comparer des parcours réels avant de dessiner le sien | Un lien et une méthode dans le guide Open-UI, sans capture |

**14 dépôts de motion design.** Transformés en skill `motion-tool-choice`, avec poids mesurés et licences lues. Aucune de ces bibliothèques n'entre dans les composants : la règle « zéro dépendance » tient. Remotion est payant au-delà de 3 salariés.

**10 bibliothèques d'interface.** Neuf étaient déjà les références du projet. La dixième, horizonx.so, laisse un agent chercher dans son catalogue par un serveur MCP : idée retenue pour la suite.

**8 skills de design.** Lus comme des textes de référence : rien n'a été installé ni exécuté. Ce qui en a été tiré : relance de la confirmation à chaque copie, défilement qui ne déborde pas des panneaux, cibles tactiles agrandies, couleur de barre du navigateur, retours à la ligne équilibrés, sept règles de rejet de plus dans `craft/anti-slop.md`. Le reste était déjà en place ou contredisait la direction artistique.

| Source | Licence |
|---|---|
| jakubkrehel/make-interfaces-feel-better | MIT |
| vercel-labs/web-interface-guidelines | MIT |
| emilkowalski/skills | MIT |
| Leonxlnx/taste-skill | MIT |
| pbakaus/impeccable | Apache-2.0 |
| uizze.com, thinkui.xyz | non indiquée : lecture seule |
| AffectUI | 75 éléments gratuits en MIT ; aucun skill de règles trouvé |

L'adresse `skill.recordmee.com` ne répondait pas ; Taste Skill a été lu dans son dépôt.
