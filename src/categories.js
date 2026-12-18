// Les postes de dépenses proposés à l'utilisateur, regroupés comme dans un budget.
// Chaque poste correspond à un ou plusieurs postes de la nomenclature COICOP 2018 de l'INSEE.
// Ensemble, ils couvrent tout le panier de l'indice des prix.

export const GROUPS = [
  {
    name: "Se loger",
    items: [
      { id: "loyer", label: "Loyer", hint: "Hors charges", codes: ["041"] },
      { id: "energie", label: "Électricité, gaz, chauffage", codes: ["045"] },
      { id: "logement", label: "Eau, entretien, petits travaux", codes: ["043", "044"] },
      { id: "maison", label: "Meubles, électroménager, ménage", codes: ["05"] },
    ],
  },
  {
    name: "Se nourrir",
    items: [
      { id: "courses", label: "Courses alimentaires", codes: ["01"] },
      { id: "restos", label: "Restaurants, cafés, hôtels", codes: ["11"] },
      { id: "tabac", label: "Alcool et tabac", codes: ["02"] },
    ],
  },
  {
    name: "Se déplacer",
    items: [
      { id: "carburant", label: "Carburant", codes: ["0722"] },
      { id: "voiture", label: "Voiture : achat, entretien, parking", codes: ["071", "0721", "0723", "0724"] },
      { id: "transports", label: "Train, bus, métro, avion", codes: ["073", "074"] },
    ],
  },
  {
    name: "Vivre",
    items: [
      { id: "telecom", label: "Téléphone, internet, appareils", codes: ["08"] },
      { id: "loisirs", label: "Loisirs, sport, culture, vacances", codes: ["09"] },
      { id: "vetements", label: "Vêtements et chaussures", codes: ["03"] },
      { id: "sante", label: "Santé", hint: "Ce qui reste à votre charge", codes: ["06"] },
      { id: "soins", label: "Coiffeur, beauté, divers", codes: ["13"] },
      { id: "assurances", label: "Assurances et banque", codes: ["12"] },
      { id: "etudes", label: "Études", codes: ["10"] },
    ],
  },
];

export const ITEMS = GROUPS.flatMap((g) => g.items);

// Budgets d'exemple, en euros par mois. Ce sont des ordres de grandeur
// illustratifs, pas des statistiques officielles.
export const PROFILES = [
  { id: "moyen", label: "Moyenne", budget: null }, // calculé à partir des pondérations INSEE
  {
    id: "etudiant",
    label: "Étudiant",
    budget: {
      loyer: 450, energie: 30, logement: 10, maison: 15, courses: 220, restos: 70, tabac: 0,
      carburant: 0, voiture: 0, transports: 35, telecom: 30, loisirs: 60, vetements: 35,
      sante: 10, soins: 25, assurances: 12, etudes: 20,
    },
  },
  {
    id: "famille",
    label: "Famille",
    budget: {
      loyer: 1050, energie: 160, logement: 60, maison: 120, courses: 750, restos: 120, tabac: 30,
      carburant: 220, voiture: 230, transports: 60, telecom: 90, loisirs: 220, vetements: 150,
      sante: 70, soins: 80, assurances: 150, etudes: 40,
    },
  },
  {
    id: "retraite",
    label: "Retraité",
    budget: {
      loyer: 0, energie: 190, logement: 90, maison: 90, courses: 480, restos: 90, tabac: 20,
      carburant: 120, voiture: 110, transports: 30, telecom: 60, loisirs: 160, vetements: 50,
      sante: 140, soins: 70, assurances: 160, etudes: 0,
    },
  },
];
