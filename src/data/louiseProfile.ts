export type Lang = "fr" | "en";

export type ExperienceCategory = "all" | "marketing" | "events";

export interface ExperienceItem {
  id: string;
  category: Exclude<ExperienceCategory, "all">;
  period: { fr: string; en: string };
  role: { fr: string; en: string };
  organization: { fr: string; en: string };
  location: { fr: string; en: string };
  summary: { fr: string; en: string };
  highlights: { fr: string[]; en: string[] };
  tools: { fr: string[]; en: string[] };
  askPrompt: { fr: string; en: string };
}

export interface EducationItem {
  id: string;
  period: { fr: string; en: string };
  institution: string;
  location: { fr: string; en: string };
  degree: { fr: string; en: string };
  details: { fr: string[]; en: string[] };
}

export interface CertificateItem {
  id: string;
  title: { fr: string; en: string };
  issuer: string;
  issued: { fr: string; en: string };
}

export interface HonorAwardItem {
  id: string;
  title: { fr: string; en: string };
  issued: { fr: string; en: string };
  description: { fr: string; en: string };
}

export interface EngagementSubRole {
  period: { fr: string; en: string };
  role: { fr: string; en: string };
  description: { fr: string; en: string };
}

export interface EngagementItem {
  id: string;
  period: { fr: string; en: string };
  role?: { fr: string; en: string };
  organization: { fr: string; en: string };
  description?: { fr: string; en: string };
  roles?: EngagementSubRole[];
}

export interface RecommendationItem {
  id: string;
  author: string;
  role: { fr: string; en: string };
  organization: string;
  relationship: { fr: string; en: string };
  quote: { fr: string; en: string };
}

export const LOUISE_CONTACT = {
  name: "Louise Bediou",
  phone: "+33 7 71 78 48 45",
  email: "louise.bediou@efap.com",
  linkedin: "https://www.linkedin.com/in/louise-bediou",
  linkedinLabel: "linkedin.com/in/louise-bediou",
  location: "75015 Paris",
  cvUrl: "/assets/aistudio/CV_LouiseBEDIOU_5A-_25170838.pdf",
  photoUrl: "/assets/aistudio/IMG_2490_d43eab14.JPG",
};

export const VOICE_OPTIONS = [
  { id: "Zephyr", label: "Zephyr", note: { fr: "Naturelle & fluide", en: "Warm & natural" } },
  { id: "Kore", label: "Kore", note: { fr: "Claire & posée", en: "Clear & poised" } },
  { id: "Puck", label: "Puck", note: { fr: "Dynamique", en: "Energetic" } },
  { id: "Charon", label: "Charon", note: { fr: "Posée & grave", en: "Deep & steady" } },
  { id: "Fenrir", label: "Fenrir", note: { fr: "Directe & affirmée", en: "Direct & crisp" } },
] as const;

export const KEY_METRICS = [
  {
    value: "150K+",
    label: { fr: "Destinataires emailings", en: "Email campaign recipients" },
    context: { fr: "La Croix · Groupe Bayard", en: "La Croix · Groupe Bayard" },
  },
  {
    value: "60+",
    label: { fr: "Briefs graphistes pilotés", en: "Creative briefs managed" },
    context: {
      fr: "Campagnes 360° & acquisition à La Croix",
      en: "360° acquisition & retention at La Croix",
    },
  },
  {
    value: "374",
    label: { fr: "Projets documentés", en: "Foundation projects" },
    context: {
      fr: "Dans le rapport annuel de la Fondation pour la Mémoire de la Shoah",
      en: "In the annual report of the Shoah Memorial Foundation",
    },
  },
  {
    value: "4",
    label: { fr: "Langues pratiquées", en: "Working languages" },
    context: {
      fr: "Français & Anglais courant · Allemand et Espagnol intermédiaire",
      en: "French & English fluent · German & Spanish intermediate",
    },
  },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: "la-croix",
    category: "marketing",
    period: { fr: "Jan – Juin 2026", en: "Jan – Jun 2026" },
    role: {
      fr: "Stagiaire assistante marketing",
      en: "Marketing Assistant Intern",
    },
    organization: {
      fr: "La Croix · Groupe Bayard",
      en: "La Croix · Groupe Bayard",
    },
    location: { fr: "Paris", en: "Paris" },
    summary: {
      fr: "Pilotage de campagnes marketing 360° d'acquisition et de fidélisation, optimisation data-driven des offres et coordination e-commerce.",
      en: "Led 360° acquisition and retention campaigns, data-driven offer optimization, and e-commerce coordination.",
    },
    highlights: {
      fr: [
        "Campagnes 360° : emailings à 150K+ destinataires, print, partenariats, pop-ins, bannières web et réseaux sociaux ; rédaction de 60+ briefs graphistes.",
        "Marketing piloté par la donnée : ciblage prospects, abonnés et churners ; A/B tests sur offres, prix et messages ; optimisation des landing pages et paywalls.",
        "E-commerce : argumentaires de vente, mise à jour des fiches produits, plannings publicitaires et liens de redirection.",
        "Animation des réunions mensuelles avec les équipes commerciales et expérience client.",
      ],
      en: [
        "360° campaigns: emailings to 150K+ recipients, print, partnerships, pop-ins, web banners, and social; 60+ creative briefs authored.",
        "Data-driven marketing: segmentation across prospects, subscribers, and churners; A/B testing on offers, pricing, and copy; landing page & paywall optimization.",
        "E-commerce operations: sales copywriting for the online shop, product sheet updates, ad calendars, and tracking links.",
        "Led monthly alignment meetings with sales and customer experience teams.",
      ],
    },
    tools: {
      fr: ["Mailrose", "Adobe Campaign", "Tableau", "Poool", "Sylius"],
      en: ["Mailrose", "Adobe Campaign", "Tableau", "Poool", "Sylius"],
    },
    askPrompt: {
      fr: "Peux-tu détailler le rôle de Louise chez La Croix (Groupe Bayard) et ses résultats en marketing data-driven ?",
      en: "Can you walk me through Louise's role at La Croix (Groupe Bayard) and her data-driven marketing work?",
    },
  },
  {
    id: "wind-support",
    category: "events",
    period: { fr: "Jan – Avr 2024", en: "Jan – Apr 2024" },
    role: {
      fr: "Stagiaire assistante marketing et événementiel",
      en: "Marketing & Events Assistant Intern",
    },
    organization: { fr: "Wind Support", en: "Wind Support" },
    location: { fr: "New York", en: "New York" },
    summary: {
      fr: "Organisation de courses nautiques transatlantiques, prospection et communication digitale dans un contexte franco-américain.",
      en: "Transatlantic sailing event management, partnerships, and digital communications in a Franco-American setting.",
    },
    highlights: {
      fr: [
        "Organisation et promotion d'événements, dont l'accueil de deux courses nautiques transatlantiques.",
        "Partenariats, prospection et initiatives marketing dans un environnement bilingue franco-américain.",
        "Gestion des réseaux sociaux, du site internet et diffusion de la newsletter.",
      ],
      en: [
        "Organized and promoted major events, including hosting two transatlantic sailing races.",
        "Built partnerships, prospecting, and marketing initiatives in a Franco-American business environment.",
        "Managed social media channels, website updates, and newsletter distribution.",
      ],
    },
    tools: {
      fr: ["Gestion événementielle", "Partenariats B2B", "Réseaux sociaux", "Newsletters"],
      en: ["Event Operations", "B2B Partnerships", "Social Media", "Newsletters"],
    },
    askPrompt: {
      fr: "Raconte-moi l'expérience de Louise à New York chez Wind Support.",
      en: "Tell me about Louise's experience in New York with Wind Support.",
    },
  },
  {
    id: "fondation-shoah",
    category: "marketing",
    period: { fr: "Avr – Juin 2023", en: "Apr – Jun 2023" },
    role: {
      fr: "Stagiaire assistante communication",
      en: "Communications Assistant Intern",
    },
    organization: {
      fr: "Fondation pour la Mémoire de la Shoah",
      en: "Shoah Memorial Foundation",
    },
    location: { fr: "Paris", en: "Paris" },
    summary: {
      fr: "Déploiement d'un nouveau CRM, communication institutionnelle et contribution au rapport d'activité annuel.",
      en: "CRM deployment, institutional communications, and contribution to the annual activity report.",
    },
    highlights: {
      fr: [
        "Création d'un nouveau système de gestion de la relation client (CRM) sur la plateforme Ohme.",
        "Communication interne et externe autour de l'histoire de la Shoah et du devoir de mémoire.",
        "Participation à la rédaction du rapport d'activité présentant les 374 projets soutenus par la fondation.",
      ],
      en: [
        "Built a new Customer Relationship Management (CRM) system on the Ohme platform.",
        "Managed internal and external communications around Holocaust history and remembrance.",
        "Co-authored the annual activity report showcasing the 374 projects supported by the foundation.",
      ],
    },
    tools: {
      fr: ["CRM Ohme", "Communication institutionnelle", "Rédactionnel"],
      en: ["Ohme CRM", "Institutional Comms", "Editorial"],
    },
    askPrompt: {
      fr: "Qu'a accompli Louise lors de son stage à la Fondation pour la Mémoire de la Shoah ?",
      en: "What did Louise accomplish during her internship at the Shoah Memorial Foundation?",
    },
  },
];

export const EDUCATION: EducationItem[] = [
  {
    id: "efap-5a",
    period: { fr: "2022 – 2027", en: "2022 – 2027" },
    institution: "EFAP École de Communication",
    location: {
      fr: "Paris · Parcours 100 % en anglais",
      en: "Paris · 100% English Track",
    },
    degree: {
      fr: "5ème année : Spécialisation en Communication et Marketing Stratégique",
      en: "5th Year: Specialization in Communication and Strategic Marketing",
    },
    details: {
      fr: [
        "Cours principaux : Marketing, Budget & KPIs, Événementiel, Partenariats, Marketing Digital, Communication Interne, Communication de Crise, Planification Stratégique, Storytelling, Art Oratoire.",
        "Activités et associations : Bureau des étudiants (BDE) · Déléguée de promotion (2ème, 3ème, 4ème et 5ème années).",
      ],
      en: [
        "Relevant courses: Marketing, Budget & KPIs, Event Management, Partnerships, Digital Marketing, Internal Communication, Crisis Communication, Strategic Planning, Storytelling, Public Speaking.",
        "Activities and societies: Student Office (BDE) · Class Representative (2nd, 3rd, 4th & 5th year).",
      ],
    },
  },
  {
    id: "elche",
    period: { fr: "3ème année", en: "3rd Year" },
    institution: "Universidad Miguel Hernández",
    location: { fr: "Elche, Espagne", en: "Elche, Spain" },
    degree: {
      fr: "Échange Erasmus · Parcours 100 % en espagnol",
      en: "Erasmus Exchange · 100% Spanish Track",
    },
    details: {
      fr: [
        "Cours principaux : Gestion de bases de données, Théorie de la communication, Anthropologie sociale, Communication de crise.",
      ],
      en: [
        "Relevant courses: Database Management, Communication Theory, Social Anthropology, Crisis Communication.",
      ],
    },
  },
  {
    id: "milan",
    period: { fr: "2ème année", en: "2nd Year" },
    institution: "Università IULM",
    location: { fr: "Milan, Italie", en: "Milan, Italy" },
    degree: {
      fr: "Lauréate du programme intensif européen « Blended Intensive Program »",
      en: "Laureate, Erasmus+ Blended Intensive Program",
    },
    details: {
      fr: [
        "Programme européen intensif en communication et collaboration internationale.",
      ],
      en: [
        "Selective European intensive program in communication and cross-border collaboration.",
      ],
    },
  },
  {
    id: "lycee",
    period: { fr: "2022", en: "2022" },
    institution: "Lycée Sainte Thérèse",
    location: { fr: "Rambouillet, France", en: "Rambouillet, France" },
    degree: {
      fr: "Baccalauréat général · Mention Très Bien",
      en: "French Baccalauréat · Highest Honors (Mention Très Bien)",
    },
    details: {
      fr: ["Spécialités : Mathématiques, Économie, Géopolitique."],
      en: ["Specialties: Mathematics, Economics, Geopolitics."],
    },
  },
];

export const CERTIFICATES: CertificateItem[] = [
  {
    id: "columbia-ai",
    title: {
      fr: "AI for Business (L'IA au service de l'entreprise)",
      en: "AI for Business",
    },
    issuer: "Columbia University",
    issued: { fr: "Délivré en oct. 2026", en: "Issued Oct 2026" },
  },
  {
    id: "inside-lvmh",
    title: {
      fr: "Certificat Inside LVMH | Création & Image de marque, Retail & Expérience client",
      en: "Inside LVMH Certificate | Creation & Branding, Retail & Customer Experience",
    },
    issuer: "LVMH",
    issued: { fr: "Délivré en juin 2025", en: "Issued Jun 2025" },
  },
];

export const HONORS_AWARDS: HonorAwardItem[] = [
  {
    id: "parolo-2024",
    title: {
      fr: "Programme intensif Erasmus — Milan (Italie) — Università IULM",
      en: "Erasmus Blended Intensive Program — Milan (Italy) — IULM University",
    },
    issued: { fr: "Décerné en mai 2024", en: "Issued May 2024" },
    description: {
      fr: "Lauréate du programme intensif Erasmus+ PAROLO 2024 à l'Università IULM (Milan) : élaboration avec des étudiants italiens, britanniques et néerlandais d'une stratégie RP et de communication pour développer la notoriété de la marque italienne Autentico.",
      en: "Winner of the Erasmus+ Blended Intensive Programme PAROLO 2024 at Università IULM (Milan): worked with students from Italy, the UK, and the Netherlands on a PR and communication strategy to boost the brand visibility of Italian brand Autentico.",
    },
  },
];

export const ENGAGEMENTS: EngagementItem[] = [
  {
    id: "chance-collective",
    period: { fr: "2026", en: "2026" },
    role: { fr: "Ambassadrice EMEA", en: "EMEA Ambassador" },
    organization: {
      fr: "Chance Collective · Google.org",
      en: "Chance Collective · Google.org",
    },
    description: {
      fr: "Initiative mondiale en faveur de l'égalité des chances.\nSélectionnée comme étudiante ambassadrice du projet NewFutures, soutenu par Google.org. À la tête d'une mission visant à combler le fossé des opportunités en créant un réseau professionnel de haut niveau et en facilitant les initiatives de reconversion professionnelle pour mes pairs dans toute la région EMEA (24 pays).\n\nCompétences acquises : sensibilisation communautaire, réseautage stratégique, leadership, développement de partenariats.",
      en: "Global initiative for equal opportunities.\nSelected as a Student Ambassador for the NewFutures project, supported by Google.org. Leading a mission to bridge the opportunity gap by building a high-level professional network and facilitating career-transition initiatives for peers across the EMEA region (24 countries).\n\nSkills acquired: community outreach, strategic networking, leadership, partnership development.",
    },
  },
  {
    id: "escal",
    period: { fr: "2025", en: "2025" },
    role: { fr: "Membre active", en: "Active Member" },
    organization: {
      fr: "Association Escal · Maroc",
      en: "Association Escal · Morocco",
    },
    description: {
      fr: "Séjour solidaire au Maroc, animations socio-éducatives et travail interculturel en équipe pour le développement local.",
      en: "Solidarity mission in Morocco, socio-educational workshops, and intercultural teamwork for local development.",
    },
  },
  {
    id: "bde-asap",
    period: { fr: "2022 – 2024", en: "2022 – 2024" },
    organization: {
      fr: "ASAP (BDE) · Bureau des étudiants du groupe d'écoles EDH",
      en: "ASAP (BDE) · Student Office of the EDH Group of Schools",
    },
    roles: [
      {
        period: { fr: "2022 – 2024", en: "2022 – 2024" },
        role: { fr: "Vice-présidente", en: "Vice President" },
        description: {
          fr: "Organisation d'événements pour les étudiants de quatre écoles, supervision des membres et des budgets de l'association, et développement de partenariats pour dynamiser la vie étudiante.",
          en: "Organized events for students from four schools, oversaw association members and budgets, and developed partnerships to strengthen campus life.",
        },
      },
      {
        period: { fr: "Déc. 2023 – Avr. 2024", en: "Dec 2023 – Apr 2024" },
        role: {
          fr: "Responsable du pôle partenariats",
          en: "Head of Partnership Department",
        },
        description: {
          fr: "Direction de l'équipe partenariats. Négociation de partenariats avec les entreprises, de la prospection à la signature des accords, pour offrir des avantages aux étudiants et financer l'association.",
          en: "Led the partnership team. Negotiated partnerships with companies, from first meetings to signed agreements, to offer students discounts and raise funds for the student association.",
        },
      },
      {
        period: { fr: "Avr. 2023 – Jan. 2024", en: "Apr 2023 – Jan 2024" },
        role: { fr: "Secrétaire", en: "Secretary" },
        description: {
          fr: "Rédaction des comptes rendus de réunions et des procès-verbaux assurant la coordination du bureau. Lien direct entre l'équipe étudiante et la direction de l'école.",
          en: "Wrote the meeting reports and official minutes that kept the student office aligned. Served as the direct link between the student team and school management.",
        },
      },
      {
        period: { fr: "2022 – Jan. 2024", en: "2022 – Jan 2024" },
        role: { fr: "Coordinatrice événementielle", en: "Events Coordinator" },
        description: {
          fr: "Conception et organisation d'événements étudiants (masterclasses, speed-datings stages, afterworks, soirées bateau…) et gestion des budgets.",
          en: "Planned and ran student events (masterclasses, internship speed dating, afterworks, boat parties…) while managing funds.",
        },
      },
    ],
  },
  {
    id: "fdnu",
    period: { fr: "2023", en: "2023" },
    role: { fr: "Chargée de communication", en: "Communications Officer" },
    organization: {
      fr: "Fédération pour le Développement et les Nations Unies",
      en: "Federation for Development and the United Nations",
    },
    description: {
      fr: "Communication sur les réseaux sociaux de l'association nationale pour rendre les relations internationales accessibles aux jeunes.",
      en: "Managed national social media channels to make international relations accessible to young audiences.",
    },
  },
  {
    id: "resistance",
    period: { fr: "Depuis 2021", en: "Since 2021" },
    role: { fr: "Membre", en: "Member" },
    organization: {
      fr: "Association des Descendants des Médaillés de la Résistance",
      en: "Association of Descendants of Medalists of the Resistance",
    },
    description: {
      fr: "Engagement mémoriel et transmission citoyenne.",
      en: "Civic engagement and historical remembrance.",
    },
  },
];

export const SKILLS_GROUPS = [
  {
    title: { fr: "Emailing & CRM", en: "Emailing & CRM" },
    items: "Mailrose (Adobe Campaign) · Brevo · Ohme · Nimble",
  },
  {
    title: { fr: "Data, Analytics & Web", en: "Data, Analytics & Web" },
    items: {
      fr: "Tableau · Poool · Sylius · A/B Testing · Optimisation de paywalls",
      en: "Tableau · Poool · Sylius · A/B Testing · Paywall Optimization",
    },
  },
  {
    title: { fr: "Langues", en: "Languages" },
    items: {
      fr: "Français & Anglais courant · Allemand et Espagnol intermédiaire",
      en: "French & English fluent · German & Spanish intermediate",
    },
  },
  {
    title: { fr: "Compétences", en: "Core Strengths" },
    items: {
      fr: "Organisation · Rigueur · Proactivité · Rédaction",
      en: "Organization · Rigor · Proactivity · Copywriting",
    },
  },
  {
    title: { fr: "Permis", en: "Licenses" },
    items: {
      fr: "Permis B + véhiculée · Permis bateau",
      en: "Driver's License (Permis B, own vehicle) · Boat License",
    },
  },
];

export const RECOMMENDATIONS: RecommendationItem[] = [
  {
    id: "solenn-bersauter",
    author: "Solenn Bersauter",
    role: {
      fr: "E-commerce / Marketing & Communication Manager",
      en: "E-commerce / Marketing & Communication Manager",
    },
    organization: "Bayard",
    relationship: {
      fr: "Solenn a encadré Louise directement",
      en: "Solenn managed Louise directly",
    },
    quote: {
      fr: "Dès les premiers jours de son stage de 6 mois, Louise a cerné et pris en main ses missions avec beaucoup d'autonomie, dans un secteur nouveau pour elle, à savoir la presse et le marketing client. Elle est devenue très rapidement une membre à part entière de notre équipe marketing, sur qui nous pouvions compter. Vivacité, professionnalisme, proactivité, esprit d'équipe, capacités d'adaptation et d'analyse... nous l'aurions bien gardée à nos côtés comme cheffe de produit, je vous recommande vivement ce profil pépite !",
      en: "From the very first days of her 6-month internship, Louise grasped and took ownership of her responsibilities with remarkable autonomy in a sector that was new to her—press and client marketing. She very quickly became a full-fledged, dependable member of our marketing team. Sharpness, professionalism, proactivity, team spirit, adaptability, and analytical skills—we would gladly have kept her on as a Product Manager. I wholeheartedly recommend this standout talent!",
    },
  },
  {
    id: "isabelle-dubois",
    author: "Isabelle Dubois",
    role: {
      fr: "Chargée de communication",
      en: "Communications Officer",
    },
    organization: "Fondation pour la Mémoire de la Shoah",
    relationship: {
      fr: "Isabelle a encadré Louise directement",
      en: "Isabelle managed Louise directly",
    },
    quote: {
      fr: "Louise a fait son stage de première année à la Fondation pour la Mémoire de la Shoah. Elle a fait preuve d'une grande autonomie, d'esprit d'initiative, de capacités de travail et d'adaptation, tout en sachant s'intégrer à l'équipe dans la discrétion et la gentillesse. J'ai suivi son parcours remarquable et ne peux que la recommander dans le cadre de son insertion professionnelle.",
      en: "Louise completed her first-year internship at the Shoah Memorial Foundation. She demonstrated great autonomy, initiative, strong work ethic, and adaptability, while integrating seamlessly into the team with discretion and kindness. I have followed her remarkable journey and can only recommend her for her professional career.",
    },
  },
];

export const QUICK_PROMPTS: { fr: string[]; en: string[] } = {
  fr: [
    "Présente le parcours de Louise en 30 secondes",
    "Quelle est sa valeur ajoutée en marketing stratégique et CRM ?",
    "Parle-moi de ses campagnes chez La Croix",
    "Quels outils CRM et data maîtrise-t-elle ?",
  ],
  en: [
    "Introduce Louise's background in 30 seconds",
    "What are her core strengths in strategic marketing and CRM?",
    "Tell me about her 360° campaigns at La Croix",
    "Which CRM, emailing, and analytics tools does she use?",
  ],
};

export const UI_COPY = {
  fr: {
    navExperience: "Expériences",
    navEducation: "Formation",
    navEngagements: "Engagements",
    navSkills: "Outils et langues",
    navDossier: "Contact",
    navRecommendations: "Recommandations",
    navCta: "Parler en direct",
    navCtaActive: "En communication",
    heroTitle: "Découvrez le parcours de Louise Bediou",
    heroLead:
      "Étudiante en 5ème année à l'EFAP (parcours 100 % en anglais), Louise allie pilotage de campagnes 360°, stratégie de marque et expérience internationale entre Paris, New York, Milan et Elche.",
    startVoice: "Démarrer l'appel vocal",
    connectingVoice: "Connexion audio…",
    endVoice: "Terminer l'appel",
    muteMic: "Couper le micro",
    unmuteMic: "Réactiver le micro",
    voiceLabel: "Voix de l'assistant",
    consoleTitle:
      "Échangez avec l'assistant de Louise Bediou pour découvrir davantage son parcours",
    consoleIdleHint:
      "Lancez une conversation vocale en temps réel (français ou anglais) ou posez une question par écrit ci-dessous.",
    consoleLiveHint:
      "Session vocale active. Parlez naturellement en français ou en anglais — vous pouvez interrompre à tout moment.",
    inputPlaceholder: "Poser une question en français ou en anglais…",
    send: "Envoyer",
    suggestedTitle: "Questions fréquentes des recruteurs",
    metricsTitle: "Repères chiffrés",
    expSectionTitle: "Expériences professionnelles",
    expFilters: {
      all: "Toutes",
      marketing: "Marketing & CRM",
      events: "Événementiel",
    },
    askAboutRole: "Interroger l'assistante sur ce poste",
    eduSectionTitle: "Formation",
    eduHeading: "Parcours académique",
    certsHeading: "Certificats",
    honorsHeading: "Distinctions & prix",
    engagementsSectionTitle: "Engagements et expériences extracurriculaires",
    engHeading: "Associations & leadership",
    skillsHeading: "Outils et langues",
    dossierTitle: "Contact & Curriculum Vitae",
    dossierSubtitle:
      "Consultez le CV de Louise Bediou ou téléchargez le document PDF.",
    downloadPdf: "Télécharger le CV (PDF)",
    openPdf: "Ouvrir dans un nouvel onglet",
    recommendationsTitle: "Recommandations",
    recommendationsSubtitle:
      "Témoignages de responsables ayant encadré Louise directement en entreprise.",
    youLabel: "Vous",
    assistantLabel: "Assistante de Louise",
    statusLive: "En direct",
    statusConnecting: "Connexion",
    statusStandby: "Prête",
  },
  en: {
    navExperience: "Experience",
    navEducation: "Education",
    navEngagements: "Engagements",
    navSkills: "Tools & Languages",
    navDossier: "Contact",
    navRecommendations: "Recommendations",
    navCta: "Talk Live",
    navCtaActive: "Live Call Active",
    heroTitle: "Discover Louise Bediou's journey",
    heroLead:
      "Final-year Master's student at EFAP Paris (100% English track), Louise combines 360° campaign execution, brand strategy, and international experience across Paris, New York, Milan, and Elche.",
    startVoice: "Start voice call",
    connectingVoice: "Connecting audio…",
    endVoice: "End call",
    muteMic: "Mute mic",
    unmuteMic: "Unmute mic",
    voiceLabel: "Assistant voice",
    consoleTitle:
      "Speak with Louise Bediou's assistant to explore her background further",
    consoleIdleHint:
      "Start a real-time voice conversation in French or English, or type a question below.",
    consoleLiveHint:
      "Live voice session active. Speak naturally in French or English — you can interrupt anytime.",
    inputPlaceholder: "Ask a question in English or French…",
    send: "Send",
    suggestedTitle: "Recruiter conversation starters",
    metricsTitle: "Key Figures",
    expSectionTitle: "Professional Experience",
    expFilters: {
      all: "All",
      marketing: "Marketing & CRM",
      events: "Events & PR",
    },
    askAboutRole: "Ask assistant about this role",
    eduSectionTitle: "Education",
    eduHeading: "Academic Background",
    certsHeading: "Certifications",
    honorsHeading: "Honors & Awards",
    engagementsSectionTitle: "Engagements & Extracurricular Experience",
    engHeading: "Associations & Leadership",
    skillsHeading: "Tools & Languages",
    dossierTitle: "Contact & CV",
    dossierSubtitle:
      "Review Louise Bediou's resume inline or download the PDF copy.",
    downloadPdf: "Download CV (PDF)",
    openPdf: "Open PDF in new tab",
    recommendationsTitle: "Recommendations",
    recommendationsSubtitle:
      "Endorsements from managers who supervised Louise directly.",
    youLabel: "You",
    assistantLabel: "Louise's Assistant",
    statusLive: "Live",
    statusConnecting: "Connecting",
    statusStandby: "Ready",
  },
} as const;
