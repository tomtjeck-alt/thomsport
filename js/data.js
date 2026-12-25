window.THOMSPORT_DATA = (function () {
  const WHATSAPP_NUMBER = "237698100782";
  const PROMO_CODES = { THOM15: 0.15 };

  const MARKING_OPTIONS = [
    { id: "standard", label: "Standard (Sans marquage)", extra: 0 },
    { id: "flocage", label: "Flocage Flex Pro", extra: 1500 },
    { id: "broderie", label: "Broderie Haute Densité", extra: 2500 },
    { id: "both", label: "Broderie + Flocage", extra: 3500 }
  ];

  const CATEGORIES = [
    { id: "all", label: "Toutes les collections" },
    { id: "travail", label: "Tenues de travail (Tissu Grim)" },
    { id: "entreprise", label: "Entreprise & Atelier" },
    { id: "chapeaux", label: "Chapeaux & Casquettes" },
    { id: "hauts", label: "Hauts, Maillots & Polos" },
    { id: "bas", label: "Pantalons & Shorts" },
    { id: "ensembles", label: "Ensembles & Sacs" }
  ];

  const INITIAL_FABRICS = [
    {
      id: "grim",
      name: "Tissu Grim",
      alias: "Tissu lourd travail / Drill sergé renforcé",
      group: "travail",
      extra: 0,
      color: "#1a2c4e",
      image: "assets/images/fabrics/grim.jpg",
      description: "Tissu épais à tissage sergé diagonal ultra-résistant, conçu pour les chantiers et ateliers. Utilisé pour les tenues de travail, salopettes, chasubles et blouses.",
      uses: ["Tenue de travail", "Salopette", "Chasuble (Choisible)", "Blouse", "Tablier"],
      metersAvailable: 145,
      minAlertMeters: 30,
      rolls: 5
    },
    {
      id: "coton-jogging",
      name: "Coton Jogging",
      alias: "Molleton épais & doux",
      group: "coton",
      extra: 2000,
      color: "#2a3548",
      image: "assets/images/fabrics/coton-jogging.jpg",
      description: "Coton molletonné épais, chaud et confortable, idéal pour les pantalons jogging, vestes et ensembles survêtements.",
      uses: ["Pantalon Jogging", "Veste Survêtement", "Ensemble Jogging"],
      metersAvailable: 92,
      minAlertMeters: 25,
      rolls: 3
    },
    {
      id: "coton-sous-vetement",
      name: "Coton Sous-Vêtements",
      alias: "Jersey fin 100 % coton léger",
      group: "coton",
      extra: 0,
      color: "#e0e6ee",
      image: "assets/images/fabrics/coton-sous-vetement.jpg",
      description: "Coton très doux, souple et respirant à maille fine adapté aux t-shirts légers, sous-maillots et climats chauds.",
      uses: ["T-Shirt léger", "Sous-maillot", "Doublures"],
      metersAvailable: 110,
      minAlertMeters: 25,
      rolls: 4
    },
    {
      id: "maillot-pique",
      name: "Maillot Piqué",
      alias: "Tissu maillot piqué / alvéolé",
      group: "sport",
      extra: 0,
      color: "#143468",
      image: "assets/images/fabrics/maillot-pique.jpg",
      description: "Maille sport alvéolée micro-aérée très respirante qui évacue rapidement la transpiration sur le terrain.",
      uses: ["Maillot match", "Short de sport", "Ensemble Match"],
      metersAvailable: 130,
      minAlertMeters: 30,
      rolls: 4
    },
    {
      id: "maillot-lisse",
      name: "Maillot Lisse",
      alias: "Tissu sport lisse / fluide",
      group: "sport",
      extra: 0,
      color: "#204a9c",
      image: "assets/images/fabrics/maillot-lisse.jpg",
      description: "Surface douce, lisse et fluide à séchage rapide, parfaite pour le flocage précis et les maillots d'entraînement.",
      uses: ["Maillot Victoire", "T-Shirt Sport", "Short"],
      metersAvailable: 88,
      minAlertMeters: 25,
      rolls: 3
    },
    {
      id: "maillot-moulant",
      name: "Maillot Moulant",
      alias: "Lycra / Stretch compression",
      group: "sport",
      extra: 1500,
      color: "#161f34",
      image: "assets/images/fabrics/maillot-moulant.jpg",
      description: "Tissu extensible effet seconde peau qui épouse le corps et accompagne tous les mouvements sportifs.",
      uses: ["Maillot ajusté", "Short compression", "Ensemble Match"],
      metersAvailable: 54,
      minAlertMeters: 20,
      rolls: 2
    },
    {
      id: "tissu-polo",
      name: "Tissu Polo",
      alias: "Maille piquée Lacoste / Corporate",
      group: "coton",
      extra: 1000,
      color: "#1c2e5e",
      image: "assets/images/fabrics/tissu-polo.jpg",
      description: "Maille piquée structurée au tombé élégant pour les polos brodés et les chemises d'entreprise respirantes.",
      uses: ["Polo Sport Brodé", "Chemise d'entreprise", "Tenue bureau"],
      metersAvailable: 104,
      minAlertMeters: 25,
      rolls: 4
    },
    {
      id: "coton-simple",
      name: "Coton Simple",
      alias: "Jersey 100 % coton standard",
      group: "coton",
      extra: 0,
      color: "#ecf0f6",
      image: "assets/images/fabrics/coton-simple.jpg",
      description: "Jersey coton polyvalent et agréable au quotidien, idéal pour les t-shirts personnalisés et blouses légères.",
      uses: ["T-Shirt Atelier", "Blouse", "Chemise d'entreprise"],
      metersAvailable: 120,
      minAlertMeters: 30,
      rolls: 4
    },
    {
      id: "interlock",
      name: "Interlock",
      alias: "Maille double face survêtement",
      group: "sport",
      extra: 1500,
      color: "#3a465c",
      image: "assets/images/fabrics/interlock.jpg",
      description: "Maille double face souple et stable, offrant une belle tenue sans froisser pour les survêtements.",
      uses: ["Veste", "Pantalon", "Ensemble Jogging"],
      metersAvailable: 65,
      minAlertMeters: 20,
      rolls: 2
    },
    {
      id: "scuba",
      name: "Scuba",
      alias: "Tissu ferme & lisse premium",
      group: "sport",
      extra: 2000,
      color: "#1c2436",
      image: "assets/images/fabrics/scuba.jpg",
      description: "Tissu structuré au rendu moderne et net, très apprécié pour les vestes de représentation de club.",
      uses: ["Veste Survêtement", "Ensemble Jogging"],
      metersAvailable: 42,
      minAlertMeters: 20,
      rolls: 2
    },
    {
      id: "toile-sac",
      name: "Toile Sac (Nylon 600D)",
      alias: "Toile ripstop imperméable & renforcée",
      group: "travail",
      extra: 0,
      color: "#363c48",
      image: "assets/images/fabrics/toile-sac.jpg",
      description: "Toile quadrillée très solide et résistante à l'eau pour les sacs pochons, chapeaux chantier et tabliers renforcés.",
      uses: ["Sac Pochon", "Tablier renforcé", "Chapeau chantier"],
      metersAvailable: 75,
      minAlertMeters: 20,
      rolls: 3
    }
  ];

  // ALL COLLECTIONS (New Workwear/Corporate/Hats + Original Sport Collections — ZERO cartoon SVGs!)
  const INITIAL_PRODUCTS = [
    {
      id: "TS-TR-010",
      name: "Tenue de Travail Haute Visibilité",
      category: "travail",
      badge: "TISSU GRIM · PRO",
      isPro: true,
      image: "assets/images/tenue-travail.jpg?v=33",
      simplePrice: 18000,
      complexExtra: 6000,
      simpleDesc: "Combinaison coupe standard en tissu Grim, zip frontal et 2 poches poitrine.",
      complexDesc: "Finition Haute Visibilité Thom'Sport avec bandes rétroréfléchissantes cousues, poches cargo passepoilées et renforts genoux.",
      fabrics: ["grim", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Bleu Royal / Fluo", "Bleu Ciel / Marine", "Noir / Orange", "Kaki / Noir", "Gris Anthracite / Fluo", "Blanc / Marine", "Vert Forêt / Or", "Rouge / Noir", "Bordeaux / Or"],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: { S: 8, M: 14, L: 16, XL: 10, XXL: 6 }
    },
    {
      id: "TS-TR-011",
      name: "Tenue de Travail Salopette",
      category: "travail",
      badge: "TISSU GRIM",
      isPro: true,
      image: "assets/images/salopette.jpg",
      simplePrice: 15000,
      complexExtra: 4500,
      simpleDesc: "Salopette coupe droite tissu Grim avec bretelles réglables et poche bavette.",
      complexDesc: "Salopette renforcée multipoches cargo, liserés orange et bandes réfléchissantes bas de jambes.",
      fabrics: ["grim", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Bleu Royal / Fluo", "Bleu Ciel / Marine", "Noir / Orange", "Kaki / Noir", "Gris Anthracite / Fluo", "Blanc / Marine", "Vert Forêt / Or", "Rouge / Noir", "Bordeaux / Or"],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: { S: 6, M: 12, L: 14, XL: 9, XXL: 5 }
    },
    {
      id: "TS-TR-012",
      name: "Chasuble Haute Visibilité (Choisible)",
      category: "travail",
      badge: "HAUTE VISIBILITÉ",
      isPro: true,
      image: "assets/images/chasuble.jpg",
      simplePrice: 4500,
      complexExtra: 2500,
      simpleDesc: "Chasuble standard sans manches à fermeture velcro ou zip simple.",
      complexDesc: "Chasuble pro en tissu Grim ou maille fluo avec bandes réfléchissantes ISO, porte-badge et poches.",
      fabrics: ["grim", "maillot-pique"],
      colors: ["Jaune Fluo / Bandes Gris", "Orange Fluo / Bandes Gris", "Vert Fluo / Bandes Gris", "Bleu Royal / Bandes Gris", "Rouge / Bandes Gris", "Bleu Nuit / Bandes Gris", "Noir / Bandes Gris"],
      sizes: ["M", "L", "XL", "XXL"],
      stock: { M: 20, L: 25, XL: 18, XXL: 12 }
    },
    {
      id: "TS-TR-013",
      name: "Blouse de Travail Professionnelle",
      category: "travail",
      badge: "TISSU GRIM",
      isPro: true,
      image: "assets/images/blouse.jpg",
      simplePrice: 10000,
      complexExtra: 3500,
      simpleDesc: "Blouse manches longues boutonnée, 3 poches droites en tissu Grim ou coton.",
      complexDesc: "Blouse pro bicolore, fermeture sous patte cachée, passepoils contrastés et poches stylos/outils.",
      fabrics: ["grim", "coton-simple", "tissu-polo"],
      colors: ["Bleu Nuit / Orange", "Bleu Royal / Fluo", "Bleu Ciel / Marine", "Noir / Orange", "Kaki / Noir", "Gris Anthracite / Fluo", "Blanc / Marine", "Vert Forêt / Or", "Rouge / Noir", "Bordeaux / Or"],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: { S: 9, M: 15, L: 14, XL: 10, XXL: 4 }
    },
    {
      id: "TS-TR-014",
      name: "Tablier de Travail & Atelier",
      category: "entreprise",
      badge: "ATELIER & PRO",
      isPro: true,
      image: "assets/images/tablier.jpg?v=33",
      simplePrice: 5500,
      complexExtra: 2500,
      simpleDesc: "Tablier bavette coupe classique avec attache cou et taille, 1 poche centrale.",
      complexDesc: "Tablier renforcé tissu Grim ou Toile 600D, double poche outils avec rivets, boucles métal et liseré orange.",
      fabrics: ["grim", "toile-sac", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Bleu Royal / Fluo", "Bleu Ciel / Marine", "Noir / Orange", "Kaki / Noir", "Gris Anthracite / Fluo", "Blanc / Marine", "Vert Forêt / Or", "Rouge / Noir", "Bordeaux / Or"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 32 }
    },
    {
      id: "TS-TR-015",
      name: "Chemise pour Entreprise",
      category: "entreprise",
      badge: "TISSU POLO & PRO",
      isPro: true,
      image: "assets/images/chemise-entreprise.jpg?v=33",
      simplePrice: 11000,
      complexExtra: 3500,
      simpleDesc: "Chemise corporate unie manches longues ou courtes, col classique, poche poitrine.",
      complexDesc: "Chemise cintrée finition premium : liserés aux couleurs de l'entreprise, col contrasté et broderie.",
      fabrics: ["tissu-polo", "coton-simple", "coton-sous-vetement"],
      colors: ["Bleu Nuit / Orange", "Bleu Royal / Fluo", "Bleu Ciel / Marine", "Noir / Orange", "Kaki / Noir", "Gris Anthracite / Fluo", "Blanc / Marine", "Vert Forêt / Or", "Rouge / Noir", "Bordeaux / Or"],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: { S: 7, M: 16, L: 18, XL: 11, XXL: 6 }
    },
    {
      id: "TS-CH-016",
      name: "Chapeau Bob de Travail",
      category: "chapeaux",
      badge: "CHAPEAU",
      isPro: false,
      image: "assets/images/chapeau-bob.jpg?v=33",
      simplePrice: 4000,
      complexExtra: 2000,
      simpleDesc: "Chapeau bob coton ou tissu Grim uni avec surpiqûre simple.",
      complexDesc: "Chapeau doublé avec œillets brodés, surpiqûre orange contrastée et logo brodé relief.",
      fabrics: ["grim", "coton-simple", "toile-sac"],
      colors: ["Bleu Nuit / Orange", "Noir / Or", "Blanc / Marine", "Rouge / Blanc", "Vert Cameroun / Or", "Kaki / Orange", "Bleu Royal / Blanc", "Jaune Or / Noir", "Gris Anthracite / Orange", "Bordeaux / Blanc"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 28 }
    },
    {
      id: "TS-CH-017",
      name: "Chapeau de Chantier / Brousse",
      category: "chapeaux",
      badge: "LARGE BORD",
      isPro: false,
      image: "assets/images/chapeau-brousse.jpg?v=33",
      simplePrice: 4500,
      complexExtra: 2000,
      simpleDesc: "Chapeau à large bord anti-soleil en tissu Grim ou coton épais.",
      complexDesc: "Large bord avec passepoil orange, œillets d'aération métal, cordon réglable et broderie frontale.",
      fabrics: ["grim", "toile-sac", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Noir / Or", "Blanc / Marine", "Rouge / Blanc", "Vert Cameroun / Or", "Kaki / Orange", "Bleu Royal / Blanc", "Jaune Or / Noir", "Gris Anthracite / Orange", "Bordeaux / Blanc"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 24 }
    },
    {
      id: "TS-CH-018",
      name: "Casquette Classique Brodée",
      category: "chapeaux",
      badge: "CASQUETTE PRO",
      isPro: false,
      image: "assets/images/casquette.jpg?v=33",
      simplePrice: 4000,
      complexExtra: 2000,
      simpleDesc: "Casquette structurée 6 panneaux unie avec réglage arrière.",
      complexDesc: "Visière sandwich bicolore orange, œillets brodés contrastés et broderie haute densité.",
      fabrics: ["grim", "coton-simple", "tissu-polo"],
      colors: ["Bleu Nuit / Orange", "Noir / Or", "Blanc / Marine", "Rouge / Blanc", "Vert Cameroun / Or", "Kaki / Orange", "Bleu Royal / Blanc", "Jaune Or / Noir", "Gris Anthracite / Orange", "Bordeaux / Blanc"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 34 }
    },
    {
      id: "TS-CH-019",
      name: "Casquette Sport Filet (Trucker)",
      category: "chapeaux",
      badge: "RESPIRANTE",
      isPro: false,
      image: "assets/images/casquette-filet.jpg?v=33",
      simplePrice: 4500,
      complexExtra: 2000,
      simpleDesc: "Casquette avant coton et arrière filet respirant unie.",
      complexDesc: "Passepoils contrastés orange sur la calotte et visière sandwich + broderie frontale.",
      fabrics: ["coton-simple", "grim", "tissu-polo"],
      colors: ["Bleu Nuit / Orange", "Noir / Or", "Blanc / Marine", "Rouge / Blanc", "Vert Cameroun / Or", "Kaki / Orange", "Bleu Royal / Blanc", "Jaune Or / Noir", "Gris Anthracite / Orange", "Bordeaux / Blanc"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 26 }
    },
    {
      id: "TS-HT-001",
      name: "Maillot T-Shirt Victoire",
      category: "hauts",
      badge: "BEST-SELLER",
      isPro: false,
      image: "assets/images/maillot-victoire.jpg?v=33",
      simplePrice: 7500,
      complexExtra: 2500,
      simpleDesc: "Maillot sport coupe standard uni en maillot piqué, lisse ou moulant.",
      complexDesc: "Découpes raglan bicolores, col V renforcé, empiècements latéraux et finitions match.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 6, S: 12, M: 18, L: 20, XL: 14, XXL: 8 }
    },
    {
      id: "TS-HT-002",
      name: "T-Shirt Sport Atelier",
      category: "hauts",
      badge: "SPÉCIAL FLOCAGE",
      isPro: false,
      image: "assets/images/tshirt-atelier.jpg",
      simplePrice: 4500,
      complexExtra: 2000,
      simpleDesc: "T-shirt léger col rond uni idéal flocage, événements et écoles.",
      complexDesc: "T-shirt bicolore avec bandes contrastées manches/ourlet et coupe sport ajustée.",
      fabrics: ["coton-sous-vetement", "coton-simple", "maillot-lisse", "maillot-pique"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 10, S: 18, M: 26, L: 24, XL: 15, XXL: 10 }
    },
    {
      id: "TS-HT-009",
      name: "Polo Sport Brodé (Tissu Polo)",
      category: "hauts",
      badge: "TISSU POLO",
      isPro: false,
      image: "assets/images/polo-brode.jpg",
      simplePrice: 8500,
      complexExtra: 2500,
      simpleDesc: "Polo classique en tissu polo maille piquée avec patte 3 boutons.",
      complexDesc: "Polo bicolore avec col et bas de manches contrastés, poche stylo et finition entreprise.",
      fabrics: ["tissu-polo", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 5, S: 11, M: 16, L: 16, XL: 12, XXL: 6 }
    },
    {
      id: "TS-HT-003",
      name: "Veste Survêtement (Haut Seul)",
      category: "hauts",
      badge: "COTON JOGGING",
      isPro: false,
      image: "assets/images/veste-survetement.jpg",
      simplePrice: 14000,
      complexExtra: 4000,
      simpleDesc: "Veste zippée coupe droite en coton jogging avec 2 poches simples.",
      complexDesc: "Veste de représentation avec bandes manches contrastées, poches zippées et col doublé.",
      fabrics: ["coton-jogging", "interlock", "scuba"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 3, S: 8, M: 10, L: 12, XL: 8, XXL: 4 }
    },
    {
      id: "TS-BS-004",
      name: "Pantalon Jogging (Bas Seul)",
      category: "bas",
      badge: "COTON JOGGING",
      isPro: false,
      image: "assets/images/pantalon-jogging.jpg",
      simplePrice: 11000,
      complexExtra: 3000,
      simpleDesc: "Pantalon jogging coupe standard taille élastique et cordon.",
      complexDesc: "Coupe fuselée avec bandes latérales contrastées, poches zippées et chevilles resserrées.",
      fabrics: ["coton-jogging", "interlock", "scuba"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 4, S: 9, M: 12, L: 14, XL: 9, XXL: 5 }
    },
    {
      id: "TS-BS-005",
      name: "Short de Sport (Bas Seul)",
      category: "bas",
      badge: "MULTI-SPORTS",
      isPro: false,
      image: "assets/images/short-sport.jpg",
      simplePrice: 5000,
      complexExtra: 1500,
      simpleDesc: "Short léger coupe standard taille élastique.",
      complexDesc: "Short match avec bandes latérales, poches zippées et fentes d'aisance renforcées.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant", "interlock"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 6, S: 14, M: 18, L: 18, XL: 12, XXL: 6 }
    },
    {
      id: "TS-EN-007",
      name: "Ensemble Jogging Complet",
      category: "ensembles",
      badge: "ENSEMBLE 2 PCS",
      isPro: false,
      image: "assets/images/ensemble-jogging.jpg",
      simplePrice: 22000,
      complexExtra: 5000,
      simpleDesc: "Ensemble veste + pantalon coupe standard unie.",
      complexDesc: "Ensemble club complet avec bandes contrastées, poches zippées et finitions bicolores.",
      fabrics: ["coton-jogging", "interlock", "scuba"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 3, S: 7, M: 11, L: 12, XL: 8, XXL: 4 }
    },
    {
      id: "TS-EN-008",
      name: "Ensemble Maillot + Short",
      category: "ensembles",
      badge: "ENSEMBLE MATCH",
      isPro: false,
      image: "assets/images/ensemble-match.jpg",
      simplePrice: 11500,
      complexExtra: 3000,
      simpleDesc: "Ensemble maillot + short coupe standard en tissu piqué ou lisse.",
      complexDesc: "Tenue match complète bicolore avec découpes techniques en maillot piqué, lisse ou moulant.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 6, S: 12, M: 16, L: 18, XL: 12, XXL: 6 }
    },
    {
      id: "TS-SC-006",
      name: "Sac Pochon Sport Simple",
      category: "ensembles",
      badge: "TOILE 600D",
      isPro: false,
      image: "assets/images/sac-pochon.jpg?v=33",
      simplePrice: 3500,
      complexExtra: 1500,
      simpleDesc: "Sac pochon 14L léger à cordons coulissants.",
      complexDesc: "Sac renforcé coins œillets métal, poche zippée extérieure et toile imperméable 600D.",
      fabrics: ["toile-sac", "grim"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 38 }
    },
    {
      id: "TS-BK-020",
      name: "Ensemble Maillot de Basket (Débardeur + Short)",
      category: "ensembles",
      badge: "BASKET PRO",
      isPro: false,
      image: "assets/images/maillot-basket.jpg?v=33",
      simplePrice: 12500,
      complexExtra: 3500,
      simpleDesc: "Ensemble débardeur + short basket en maille respirante coupe standard unie.",
      complexDesc: "Tenue basket compétition avec col V contrasté, bandes latérales orange, flocage nom et numéro avant/arrière.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 5, S: 10, M: 16, L: 16, XL: 12, XXL: 6 }
    },
    {
      id: "TS-HB-021",
      name: "Ensemble Maillot de Handball Pro",
      category: "ensembles",
      badge: "HANDBALL PRO",
      isPro: false,
      image: "assets/images/maillot-handball.jpg?v=33",
      simplePrice: 12000,
      complexExtra: 3500,
      simpleDesc: "Maillot manches courtes renforcé + short handball en tissu sport résistant aux tractions.",
      complexDesc: "Tenue handball compétition à coutures renforcées, empiècements épaules contrastés et flocage club complet.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant", "interlock"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert Cameroun / Jaune", "Rouge / Blanc", "Jaune Or / Vert", "Bleu Royal / Blanc", "Bleu Ciel / Marine", "Orange / Noir", "Bordeaux / Or", "Violet / Blanc", "Gris Anthracite / Orange"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 5, S: 10, M: 16, L: 16, XL: 12, XXL: 6 }
    }
  ];

  const PACKS = [
    {
      id: "pack-chantier",
      title: "Pack Chantier & Sécurité (-15%)",
      desc: "L'équipement complet haute visibilité pour vos techniciens et chefs d'équipe sur site.",
      productIds: ["TS-TR-010", "TS-TR-012", "TS-CH-017"],
      discount: 0.15
    },
    {
      id: "pack-entreprise",
      title: "Pack Entreprise & Bureau (-15%)",
      desc: "Tenue soignée pour l'accueil, le bureau et l'encadrement technique.",
      productIds: ["TS-TR-015", "TS-TR-013", "TS-CH-018"],
      discount: 0.15
    },
    {
      id: "pack-club",
      title: "Pack Club Basket & Handball (-15%)",
      desc: "Ensemble basket ou handball, ensemble jogging complet et sac pochon aux couleurs de votre club.",
      productIds: ["TS-BK-020", "TS-EN-007", "TS-SC-006"],
      discount: 0.15
    }
  ];

  const INITIAL_ORDERS = [];

  const AUTH_HASHES = {
    admin: "d9a9e4e938780b5e6a89f1c315ba4bd3959e49c3da1ca32dce3d90061781f45f",
    production: "df72bf00d9cb6d842d3b105b31142f7e2d73a4ceb9c12610d8b1ddda4f7700af"
  };

  const ORDER_STATUSES = [
    "Reçue",
    "En couture",
    "Flocage / Broderie",
    "En livraison",
    "Livrée"
  ];

  const EMPLOYEE_ROLES = [
    "Couturier / Couturière",
    "Brodeur / Brodeuse",
    "Opérateur Flocage",
    "Coupeur / Patronnier",
    "Finition & Contrôle Qualité",
    "Livreur / Coursier",
    "Chef d'Atelier",
    "Apprenti(e)",
    "Autre poste"
  ];

  const PAY_FREQUENCIES = [
    "Par semaine",
    "Par mois",
    "Par jour",
    "À la pièce"
  ];

  const INITIAL_EMPLOYEES = [];

  return {
    WHATSAPP_NUMBER,
    PROMO_CODES,
    MARKING_OPTIONS,
    CATEGORIES,
    INITIAL_FABRICS,
    INITIAL_PRODUCTS,
    PACKS,
    INITIAL_ORDERS,
    AUTH_HASHES,
    ORDER_STATUSES,
    EMPLOYEE_ROLES,
    PAY_FREQUENCIES,
    INITIAL_EMPLOYEES
  };
})();
