# Mon inflation à moi

**L'inflation officielle mesure la hausse des prix pour un ménage moyen. Mais personne n'est un ménage moyen.** Ce projet calcule l'inflation personnelle de chacun à partir de son propre budget et des indices de prix officiels de l'INSEE.

[**Essayer le calculateur**](https://amar-ga.github.io/mon-inflation/)

![Aperçu du calculateur](docs/apercu.png)

## La question de départ

Entre 2021 et 2023, la France a connu sa plus forte inflation depuis les années 1980. Pourtant, autour de moi, tout le monde ne l'a pas ressentie de la même façon. Je voulais comprendre pourquoi l'inflation « ressentie » peut s'éloigner autant du chiffre officiel publié chaque mois.

## Ce que montrent les données

Avec les indices de l'INSEE, de janvier 2020 à novembre 2026, et quatre budgets d'exemple&nbsp;:

| Profil | Inflation depuis 2020 | Écart avec la France | Ce qui pèse le plus |
|---|---|---|---|
| France (indice officiel) | +18,8 % | | |
| Retraité propriétaire | +24,3 % | +5,5 points | Alimentation, énergie |
| Famille avec voiture | +20,0 % | +1,1 point | Alimentation, loyer |
| Étudiant en colocation | +17,3 % | −1,5 point | Alimentation, loyer |

Trois enseignements&nbsp;:

1. **L'énergie et l'alimentation font toute la différence.** L'électricité et le gaz ont augmenté de 64 % depuis 2020, l'alimentation de 27 %. Un ménage qui y consacre une grande part de son budget subit une inflation nettement plus forte.
2. **Certains prix baissent.** Les services de téléphonie, d'internet et le matériel informatique ont baissé de 14 % depuis 2020. Ils compensent un peu la hausse pour les budgets où ils pèsent lourd, comme celui d'un étudiant.
3. **Le loyer protège un peu.** Les loyers ont augmenté de 11 % seulement depuis 2020, en partie grâce au plafonnement de la hausse des loyers entre 2022 et 2024. Un locataire dont le loyer pèse lourd a donc une inflation un peu plus faible.

> Les budgets d'exemple sont des ordres de grandeur illustratifs, pas des statistiques officielles. Le calculateur permet d'entrer le sien.

## La méthode

**Les données.** Les indices des prix à la consommation de l'INSEE ([base 2025](https://www.insee.fr/fr/metadonnees/source/serie/s1211), ensemble des ménages, France), mensuels depuis janvier 2015, téléchargés depuis la [Banque de données macroéconomiques](https://www.insee.fr/fr/information/2868055) de l'INSEE. Ils sont mis à jour automatiquement chaque mois.

**Le découpage.** Le budget est découpé en 17 postes (loyer, énergie, courses, carburant…). Chacun correspond à un ou plusieurs postes de la nomenclature européenne COICOP 2018. Ensemble, ils couvrent 100 % du panier de l'INSEE. Quand un poste regroupe plusieurs indices, ils sont combinés selon les pondérations officielles de l'INSEE.

**Le calcul.** C'est un indice de Laspeyres à panier fixe&nbsp;: chaque poste pèse sa part du budget et évolue comme son indice INSEE.

$$\text{Inflation personnelle} = \sum_i s_i \times \frac{I_i(\text{fin})}{I_i(\text{début})} - 1$$

où $s_i$ est la part du poste $i$ dans le budget et $I_i$ son indice de prix.

**La vérification.** Avec les pondérations officielles de l'INSEE, le calculateur retrouve l'inflation officielle à moins d'un point près sur toutes les périodes testées. L'écart restant vient du fait que l'INSEE met à jour son panier chaque année (indice chaîné), alors qu'ici le panier reste fixe.

## Les limites

- Les indices sont des moyennes nationales. Un loyer à Paris ou un contrat d'énergie à prix fixe peuvent évoluer très différemment.
- Le panier fixe suppose qu'on achète la même chose qu'au départ. En réalité, quand un prix monte, on en achète souvent moins (effet de substitution), ce qui surestime un peu l'inflation sur longue période.
- Les budgets d'exemple sont illustratifs.

## Ce que j'ai appris

<!-- À écrire avec tes propres mots : c'est la partie que le jury lira avec le plus d'attention.
     Quelques pistes :
     - Qu'est-ce qui t'a surpris dans les résultats ?
     - Qu'as-tu compris sur la façon dont l'INSEE construit l'indice des prix (pondérations, panier, nomenclature) ?
     - Quelle difficulté as-tu rencontrée, et comment l'as-tu résolue ?
     - Quel lien avec ce que tu veux étudier ensuite ? -->

*Section en cours de rédaction.*

## Lancer le projet sur son ordinateur

Le site n'a aucune dépendance. Il suffit d'un serveur web local&nbsp;:

```bash
python -m http.server 8000
# puis ouvrir http://localhost:8000
```

Mettre à jour les données (Python 3.9 ou plus, bibliothèque standard uniquement)&nbsp;:

```bash
python scripts/fetch_insee.py
```

Lancer les tests (Node.js 20 ou plus)&nbsp;:

```bash
npm test
```

## Organisation du code

```
index.html, styles.css     la page
src/categories.js          les 17 postes du budget et les profils d'exemple
src/calc.js                le calcul de l'inflation personnelle
src/chart.js               le graphique (SVG, sans bibliothèque)
src/app.js                 l'interface
scripts/fetch_insee.py     le téléchargement des données INSEE
data/ipc.json              les indices de prix
tests/calc.test.js         les tests du calcul
```

## Licence

Code sous licence MIT. Données&nbsp;: INSEE, réutilisables librement en citant la source.
