window.THOMSPORT_DATA = (function () {
  const WHATSAPP_NUMBER = "237698100782";
  const PROMO_CODES = {
    THOM15: 0.15
  };

  const MARKING_OPTIONS = [
    { id: "standard", label: "Standard (Sans marquage)", extra: 0 },
    { id: "flocage", label: "Flocage Flex Pro", extra: 1500 },
    { id: "broderie", label: "Broderie Haute Densité", extra: 2500 },
    { id: "both", label: "Broderie + Flocage", extra: 3500 }
  ];

  const CATEGORIES = [
    { id: "all", label: "Tous les articles" },
    { id: "travail", label: "Tenues de travail & Pro" },
    { id: "chapeaux", label: "Chapeaux & Casquettes" },
    { id: "hauts", label: "Hauts, T-Shirts & Polos" },
    { id: "bas", label: "Pantalons & Shorts" },
    { id: "ensembles", label: "Ensembles & Sacs" }
  ];

  const INITIAL_FABRICS = [
    {
      id: "grim",
      name: "Tissu Grim",
      alias: "Tissu lourd travail / Drill renforcé",
      group: "travail",
      extra: 0,
      color: "#162644",
      description: "Tissu épais, solide et résistant à l'usure, conçu pour les chantiers et ateliers. Utilisé pour les tenues de travail, salopettes, chasubles et blouses.",
      uses: ["Tenue de travail", "Salopette", "Chasuble", "Blouse", "Tablier"],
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
      color: "#1e293b",
      description: "Coton molletonné épais et confortable à l'intérieur, idéal pour les pantalons jogging, vestes et ensembles complets.",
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
      color: "#e2e8f0",
      description: "Coton très doux, fin et respirant adapté aux peaux sensibles, t-shirts légers, sous-maillots et climats chauds.",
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
      color: "#0f2c59",
      description: "Maille sport micro-aérée très respirante qui évacue rapidement la transpiration sur le terrain.",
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
      color: "#1d4ed8",
      description: "Surface douce, fluide et brillante idéale pour le flocage haute précision et les maillots d'entraînement.",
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
      color: "#0c172b",
      description: "Tissu extensible effet seconde peau qui épouse le corps et accompagne chaque mouvement sportif.",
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
      color: "#172554",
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
      color: "#f8fafc",
      description: "Jersey coton polyvalent et agréable au quotidien, parfait pour les t-shirts personnalisés et blouses légères.",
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
      color: "#334155",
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
      color: "#0f172a",
      description: "Tissu structuré au rendu moderne et net, très apprécié pour les vestes de représentation de club.",
      uses: ["Veste Survêtement", "Ensemble Jogging"],
      metersAvailable: 42,
      minAlertMeters: 20,
      rolls: 2
    },
    {
      id: "toile-sac",
      name: "Toile Sac (Nylon 600D)",
      alias: "Toile imperméable & renforcée",
      group: "travail",
      extra: 0,
      color: "#3f3f46",
      description: "Toile très solide et résistante à l'eau pour les sacs pochons de sport et tabliers d'atelier lourds.",
      uses: ["Sac Pochon", "Tablier renforcé", "Chapeau chantier"],
      metersAvailable: 75,
      minAlertMeters: 20,
      rolls: 3
    }
  ];

  const INITIAL_PRODUCTS = [
    {
      id: "TS-TR-010",
      name: "Tenue de Travail Haute Visibilité",
      category: "travail",
      badge: "NOUVEAU PRO",
      isPro: true,
      image: "assets/images/tenue-travail.jpg",
      simplePrice: 18000,
      complexExtra: 6000,
      simpleDesc: "Combinaison coupe standard en tissu Grim, zip frontal et 2 poches poitrine.",
      complexDesc: "Norme ISO 20471 avec bandes rétroréfléchissantes cousues, poches cargo passepoilées et renforts genoux.",
      fabrics: ["grim", "coton-simple"],
      colors: ["Bleu Nuit / Fluo", "Bleu Royal / Fluo", "Kaki / Orange", "Gris Anthracite / Fluo"],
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
      colors: ["Bleu Nuit / Orange", "Bleu de Travail", "Noir / Orange", "Gris / Fluo"],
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
      colors: ["Jaune Fluo / Bleu Nuit", "Orange Fluo / Bleu Nuit", "Bleu Nuit / Bandes Gris"],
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
      colors: ["Bleu Nuit / Orange", "Blanc / Bleu Nuit", "Bleu Ciel / Marine", "Gris / Orange"],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: { S: 9, M: 15, L: 14, XL: 10, XXL: 4 }
    },
    {
      id: "TS-TR-014",
      name: "Tablier de Travail & Atelier",
      category: "travail",
      badge: "ATELIER & PRO",
      isPro: true,
      image: "assets/images/tablier.jpg",
      simplePrice: 5500,
      complexExtra: 2500,
      simpleDesc: "Tablier bavette coupe classique avec attache cou et taille, 1 poche centrale.",
      complexDesc: "Tablier renforcé tissu Grim ou Toile 600D, double poche outils avec rivets, boucles métalliques et liseré orange.",
      fabrics: ["grim", "toile-sac", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Noir / Orange", "Bordeaux / Noir", "Blanc / Marine"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 32 }
    },
    {
      id: "TS-TR-015",
      name: "Chemise pour Entreprise",
      category: "travail",
      badge: "CORPORATE",
      isPro: true,
      image: "assets/images/chemise-entreprise.jpg",
      simplePrice: 11000,
      complexExtra: 3500,
      simpleDesc: "Chemise corporate unie manches longues ou courtes, col classique, poche poitrine.",
      complexDesc: "Chemise cintrée finition premium : liserés aux couleurs de l'entreprise, intérieur col contrasté et broderie.",
      fabrics: ["tissu-polo", "coton-simple", "coton-sous-vetement"],
      colors: ["Bleu Nuit / Orange", "Blanc / Marine", "Bleu Ciel / Marine", "Noir / Or"],
      sizes: ["S", "M", "L", "XL", "XXL"],
      stock: { S: 7, M: 16, L: 18, XL: 11, XXL: 6 }
    },
    {
      id: "TS-CH-016",
      name: "Chapeau de Travail & Chantier",
      category: "chapeaux",
      badge: "2 STYLES",
      isPro: true,
      image: "assets/images/chapeau-bob.jpg",
      styles: [
        { label: "Chapeau Bob", image: "assets/images/chapeau-bob.jpg" },
        { label: "Chapeau Chantier", image: "assets/images/chapeau-brousse.jpg" }
      ],
      simplePrice: 4000,
      complexExtra: 2000,
      simpleDesc: "Chapeau bob ou chantier uni avec surpiqûre simple.",
      complexDesc: "Large bord renforcé, œillets d'aération métalliques, cordon réglable bicolore et broderie frontale.",
      fabrics: ["grim", "toile-sac", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Kaki / Noir", "Noir / Orange", "Bleu Royal / Blanc"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 40 }
    },
    {
      id: "TS-CH-017",
      name: "Casquette Pro & Sport",
      category: "chapeaux",
      badge: "2 STYLES",
      isPro: true,
      image: "assets/images/casquette.jpg",
      styles: [
        { label: "Classique", image: "assets/images/casquette.jpg" },
        { label: "Filet Sport", image: "assets/images/casquette-filet.jpg" }
      ],
      simplePrice: 4000,
      complexExtra: 2000,
      simpleDesc: "Casquette 6 panneaux coton uni avec réglage arrière.",
      complexDesc: "Casquette structurée sandwich bicolore, œillets brodés ou dos filet respirant + broderie relief.",
      fabrics: ["grim", "coton-simple", "tissu-polo"],
      colors: ["Bleu Nuit / Orange", "Noir / Or", "Blanc / Marine", "Rouge / Noir"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 46 }
    },
    {
      id: "TS-HT-001",
      name: "Maillot T-Shirt Victoire",
      category: "hauts",
      badge: "BEST-SELLER",
      isPro: false,
      image: "assets/images/maillot-victoire.svg",
      simplePrice: 7500,
      complexExtra: 2500,
      simpleDesc: "Maillot sport coupe standard uni ou bicolore simple.",
      complexDesc: "Découpes raglan, empiècements latéraux contrastés, col V renforcé et finitions match.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Noir / Or", "Vert / Or", "Rouge / Blanc"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 6, S: 12, M: 18, L: 20, XL: 14, XXL: 8 }
    },
    {
      id: "TS-HT-002",
      name: "T-Shirt Sport Atelier",
      category: "hauts",
      badge: "SPÉCIAL FLOCAGE",
      isPro: false,
      image: "assets/images/tshirt-atelier.svg",
      simplePrice: 4500,
      complexExtra: 2000,
      simpleDesc: "T-shirt col rond uni idéal pour événements, écoles et flocage rapide.",
      complexDesc: "T-shirt bicolore avec bandes manches/ourlet et coupe sport ajustée.",
      fabrics: ["coton-sous-vetement", "coton-simple", "maillot-lisse", "maillot-pique"],
      colors: ["Blanc / Bleu Nuit", "Bleu Nuit / Orange", "Noir / Orange", "Vert Sport / Or"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 10, S: 18, M: 26, L: 24, XL: 15, XXL: 10 }
    },
    {
      id: "TS-HT-009",
      name: "Polo Sport Brodé (Tissu Polo)",
      category: "hauts",
      badge: "TISSU POLO",
      isPro: false,
      image: "assets/images/polo-brode.svg",
      simplePrice: 8500,
      complexExtra: 2500,
      simpleDesc: "Polo classique en tissu polo maille piquée avec patte 3 boutons.",
      complexDesc: "Polo bicolore avec col et bas de manches contrastés, poche stylo et finition entreprise.",
      fabrics: ["tissu-polo", "coton-simple"],
      colors: ["Bleu Nuit / Orange", "Blanc / Marine", "Noir / Orange", "Vert Sport / Blanc"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 5, S: 11, M: 16, L: 16, XL: 12, XXL: 6 }
    },
    {
      id: "TS-HT-003",
      name: "Veste Survêtement (Haut Seul)",
      category: "hauts",
      badge: "COTON JOGGING",
      isPro: false,
      image: "assets/images/veste-survetement.svg",
      simplePrice: 14000,
      complexExtra: 4000,
      simpleDesc: "Veste zippée coupe droite avec 2 poches simples.",
      complexDesc: "Veste de représentation avec bandes contrastées manches, poches zippées et col montant doublé.",
      fabrics: ["coton-jogging", "interlock", "scuba"],
      colors: ["Bleu Nuit / Orange", "Noir / Orange", "Gris Anthracite / Blanc", "Vert / Or"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 3, S: 8, M: 10, L: 12, XL: 8, XXL: 4 }
    },
    {
      id: "TS-BS-004",
      name: "Pantalon Jogging (Bas Seul)",
      category: "bas",
      badge: "COTON JOGGING",
      isPro: false,
      image: "assets/images/pantalon-jogging.svg",
      simplePrice: 11000,
      complexExtra: 3000,
      simpleDesc: "Pantalon jogging coupe standard taille élastique et cordon.",
      complexDesc: "Coupe fuselée avec bandes latérales contrastées, poches zippées et chevilles resserrées.",
      fabrics: ["coton-jogging", "interlock", "scuba"],
      colors: ["Bleu Nuit / Orange", "Noir / Orange", "Gris Anthracite / Blanc", "Vert / Or"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 4, S: 9, M: 12, L: 14, XL: 9, XXL: 5 }
    },
    {
      id: "TS-BS-005",
      name: "Short de Sport (Bas Seul)",
      category: "bas",
      badge: "MULTI-SPORTS",
      isPro: false,
      image: "assets/images/short-sport.svg",
      simplePrice: 5000,
      complexExtra: 1500,
      simpleDesc: "Short léger coupe standard taille élastique.",
      complexDesc: "Short match avec bandes latérales, poches zippées et fentes d'aisance renforcées.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant", "interlock"],
      colors: ["Bleu Nuit / Orange", "Noir Sport", "Rouge Sport", "Vert Cameroun"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 6, S: 14, M: 18, L: 18, XL: 12, XXL: 6 }
    },
    {
      id: "TS-EN-007",
      name: "Ensemble Jogging Complet",
      category: "ensembles",
      badge: "ENSEMBLE 2 PCS",
      isPro: false,
      image: "assets/images/ensemble-jogging.svg",
      simplePrice: 22000,
      complexExtra: 5000,
      simpleDesc: "Ensemble veste + pantalon coupe standard unie.",
      complexDesc: "Ensemble club complet avec bandes contrastées, poches zippées et finitions bicolores.",
      fabrics: ["coton-jogging", "interlock", "scuba"],
      colors: ["Bleu Nuit / Orange", "Noir / Orange", "Vert / Or", "Rouge / Blanc"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 3, S: 7, M: 11, L: 12, XL: 8, XXL: 4 }
    },
    {
      id: "TS-EN-008",
      name: "Ensemble Maillot + Short",
      category: "ensembles",
      badge: "ENSEMBLE MATCH",
      isPro: false,
      image: "assets/images/ensemble-match.svg",
      simplePrice: 11500,
      complexExtra: 3000,
      simpleDesc: "Ensemble maillot + short coupe standard en tissu piqué ou lisse.",
      complexDesc: "Tenue match complète bicolore avec découpes techniques et tissu moulant ou alvéolé.",
      fabrics: ["maillot-pique", "maillot-lisse", "maillot-moulant"],
      colors: ["Bleu Nuit / Orange", "Blanc / Orange", "Vert / Or", "Rouge / Noir"],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      stock: { XS: 6, S: 12, M: 16, L: 18, XL: 12, XXL: 6 }
    },
    {
      id: "TS-SC-006",
      name: "Sac Pochon Sport Simple",
      category: "ensembles",
      badge: "PRATIQUE",
      isPro: false,
      image: "assets/images/sac-pochon.svg",
      simplePrice: 3500,
      complexExtra: 1500,
      simpleDesc: "Sac pochon 14L léger à cordons coulissants.",
      complexDesc: "Sac renforcé coins œillets métal, poche zippée extérieure et tissu imperméable 600D.",
      fabrics: ["toile-sac", "grim"],
      colors: ["Bleu Nuit / Orange", "Noir / Orange", "Gris Anthracite / Blanc", "Vert / Or"],
      sizes: ["UNIQUE"],
      stock: { UNIQUE: 38 }
    }
  ];

  const PACKS = [
    {
      id: "pack-chantier",
      title: "Pack Chantier & Sécurité (-15%)",
      desc: "L'équipement complet pour équiper un technicien ou un chef d'équipe sur site.",
      productIds: ["TS-TR-010", "TS-TR-012", "TS-CH-016"],
      discount: 0.15
    },
    {
      id: "pack-entreprise",
      title: "Pack Entreprise & Atelier (-15%)",
      desc: "Tenue soignée pour l'accueil, le bureau et l'atelier technique.",
      productIds: ["TS-TR-015", "TS-TR-013", "TS-CH-017"],
      discount: 0.15
    },
    {
      id: "pack-club",
      title: "Pack Club Sportif Complet (-15%)",
      desc: "Maillot match, ensemble jogging et sac pochon aux couleurs de votre équipe.",
      productIds: ["TS-HT-001", "TS-EN-007", "TS-SC-006"],
      discount: 0.15
    }
  ];

  const INITIAL_ORDERS = [
    {
      id: "CMD-2026-104",
      date: "2026-12-21",
      customer: "SOCA BTP Douala",
      phone: "+237 699 42 18 05",
      profile: "Entreprise",
      productId: "TS-TR-010",
      productName: "Tenue de Travail Haute Visibilité",
      complexity: "complex",
      fabricId: "grim",
      fabricName: "Tissu Grim",
      marking: "broderie",
      qty: 20,
      sizeNotes: "5x M, 8x L, 5x XL, 2x XXL",
      color: "Bleu Nuit / Fluo",
      total: 530000,
      status: "En couture",
      notes: "Logo SOCA brodé poitrine + dos, bandes ISO 20471."
    },
    {
      id: "CMD-2026-105",
      date: "2026-12-22",
      customer: "Clinique Espoir Yaoundé",
      phone: "+237 677 15 90 33",
      profile: "Entreprise",
      productId: "TS-TR-013",
      productName: "Blouse de Travail Professionnelle",
      complexity: "simple",
      fabricId: "grim",
      fabricName: "Tissu Grim",
      marking: "broderie",
      qty: 15,
      sizeNotes: "4x S, 6x M, 5x L",
      color: "Bleu Nuit / Orange",
      total: 187500,
      status: "Reçue",
      notes: "Modèle simple + broderie nom clinique sur poche poitrine."
    },
    {
      id: "CMD-2026-106",
      date: "2026-12-22",
      customer: "FC Lionceaux Bafoussam",
      phone: "+237 655 88 12 40",
      profile: "Club Sportif",
      productId: "TS-EN-008",
      productName: "Ensemble Maillot + Short",
      complexity: "complex",
      fabricId: "maillot-pique",
      fabricName: "Maillot Piqué",
      marking: "flocage",
      qty: 25,
      sizeNotes: "Numéros 1 à 25, tailles S à XL",
      color: "Vert / Or",
      total: 400000,
      status: "Flocage / Broderie",
      notes: "Tissu maillot piqué + flocage numéros dos et short."
    }
  ];

  // SHA-256 digests of the two private access codes (no plaintext secret in code)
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
    ORDER_STATUSES
  };
})();
