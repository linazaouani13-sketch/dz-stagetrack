from datetime import date

from app.models.enums import ApplicationStatus, CvEntryType, OfferStatus, OfferType

DEMO_PASSWORD = "Demo1234!"

COMPANIES: list[dict[str, str]] = [
    {
        "email": "company1@demo.dz",
        "name": "Alpha Logiciels",
        "city": "Alger",
        "website": "https://example.com",
        "description": (
            "Éditeur de solutions logicielles de gestion et d'applications web "
            "sur mesure pour les entreprises algériennes."
        ),
    },
    {
        "email": "company2@demo.dz",
        "name": "Beta Données",
        "city": "Constantine",
        "website": "https://example.com",
        "description": (
            "Cabinet spécialisé en ingénierie des données, analytique avancée "
            "et tableaux de bord décisionnels."
        ),
    },
    {
        "email": "company3@demo.dz",
        "name": "Gamma Réseaux",
        "city": "Oran",
        "website": "https://example.com",
        "description": (
            "Intégrateur d'infrastructures réseaux, systèmes Linux et services "
            "de cybersécurité pour les organisations."
        ),
    },
]

STUDENTS: list[dict[str, object]] = [
    {
        "email": "student1@demo.dz",
        "first_name": "Amel",
        "last_name": "Kaci",
        "university": "USTHB",
        "specialty": "Génie Logiciel",
        "skills": ["python", "react", "sql", "git"],
        "github_username": "octocat",
        "bio": (
            "Étudiante en Master Génie Logiciel passionnée par le développement "
            "web full-stack et les architectures propres."
        ),
        "cv_entries": [
            {
                "type": CvEntryType.EDUCATION,
                "title": "Master Génie Logiciel",
                "organization": "USTHB",
                "start_date": date(2024, 9, 15),
                "end_date": None,
                "description": (
                    "Conception logicielle, bases de données avancées et "
                    "développement d'applications web."
                ),
            },
            {
                "type": CvEntryType.PROJECT,
                "title": "Portail de gestion universitaire",
                "organization": "Projet académique USTHB",
                "start_date": date(2025, 2, 1),
                "end_date": date(2025, 6, 15),
                "description": (
                    "Application React et FastAPI connectée à PostgreSQL pour "
                    "le suivi des projets étudiants."
                ),
            },
        ],
    },
    {
        "email": "student2@demo.dz",
        "first_name": "Rayane",
        "last_name": "Mebarki",
        "university": "École Nationale Supérieure d'Informatique ESI",
        "specialty": "Systèmes d'Information",
        "skills": ["java", "sql", "docker", "git"],
        "github_username": None,
        "bio": (
            "Élève ingénieur en systèmes d'information intéressé par le "
            "développement back-end et la conteneurisation."
        ),
        "cv_entries": [
            {
                "type": CvEntryType.EDUCATION,
                "title": "Cycle Ingénieur en Systèmes d'Information",
                "organization": "École Nationale Supérieure d'Informatique ESI",
                "start_date": date(2022, 9, 18),
                "end_date": None,
                "description": (
                    "Modélisation des systèmes d'information, génie logiciel et "
                    "administration de bases de données."
                ),
            },
            {
                "type": CvEntryType.EXPERIENCE,
                "title": "Stagiaire Développeur Java",
                "organization": "Atelier Numérique El Harrach",
                "start_date": date(2025, 7, 1),
                "end_date": date(2025, 8, 31),
                "description": (
                    "Participation à la maintenance d'une API Java et mise en "
                    "place d'environnements Docker."
                ),
            },
        ],
    },
    {
        "email": "student3@demo.dz",
        "first_name": "Sonia",
        "last_name": "Hamdi",
        "university": "Université de Blida 1",
        "specialty": "Intelligence Artificielle",
        "skills": ["python", "pandas", "sql"],
        "github_username": None,
        "bio": (
            "Étudiante en Intelligence Artificielle spécialisée en analyse de "
            "données et apprentissage automatique."
        ),
        "cv_entries": [
            {
                "type": CvEntryType.EDUCATION,
                "title": "Master Intelligence Artificielle",
                "organization": "Université de Blida 1",
                "start_date": date(2024, 9, 20),
                "end_date": None,
                "description": (
                    "Apprentissage statistique, fouille de données et "
                    "visualisation avec Python et pandas."
                ),
            },
            {
                "type": CvEntryType.PROJECT,
                "title": "Tableau de bord prédictif des ventes",
                "organization": "Club Data Blida",
                "start_date": date(2025, 3, 1),
                "end_date": date(2025, 5, 30),
                "description": (
                    "Nettoyage de jeux de données avec pandas et requêtes SQL "
                    "analytiques."
                ),
            },
        ],
    },
    {
        "email": "student4@demo.dz",
        "first_name": "Lyes",
        "last_name": "Bouzid",
        "university": "Université de Béjaïa",
        "specialty": "Réseaux et Télécommunications",
        "skills": ["linux", "cisco", "git"],
        "github_username": None,
        "bio": (
            "Étudiant en réseaux et télécommunications orienté administration "
            "Linux et architecture Cisco."
        ),
        "cv_entries": [
            {
                "type": CvEntryType.EDUCATION,
                "title": "Licence Réseaux et Télécommunications",
                "organization": "Université de Béjaïa",
                "start_date": date(2023, 9, 17),
                "end_date": None,
                "description": (
                    "Routage, commutation Cisco, administration système Linux et "
                    "protocoles TCP/IP."
                ),
            },
            {
                "type": CvEntryType.PROJECT,
                "title": "Simulation d'architecture VLAN multi-sites",
                "organization": "Laboratoire Réseaux Béjaïa",
                "start_date": date(2025, 4, 1),
                "end_date": date(2025, 6, 10),
                "description": (
                    "Configuration de routeurs et commutateurs Cisco avec "
                    "supervision sous Linux."
                ),
            },
        ],
    },
    {
        "email": "student5@demo.dz",
        "first_name": "Karim",
        "last_name": "Sadi",
        "university": "Université de Constantine 2",
        "specialty": "Sécurité Informatique",
        "skills": ["linux", "python", "docker"],
        "github_username": None,
        "bio": (
            "Étudiant en sécurité informatique passionné par le durcissement "
            "Linux, l'automatisation Python et les conteneurs."
        ),
        "cv_entries": [
            {
                "type": CvEntryType.EDUCATION,
                "title": "Master Sécurité Informatique",
                "organization": "Université de Constantine 2",
                "start_date": date(2024, 9, 15),
                "end_date": None,
                "description": (
                    "Sécurité des systèmes Linux, audit applicatif et isolation "
                    "par conteneurs."
                ),
            },
            {
                "type": CvEntryType.EXPERIENCE,
                "title": "Stagiaire Support Systèmes Linux",
                "organization": "Centre Informatique Cirta",
                "start_date": date(2025, 7, 5),
                "end_date": date(2025, 8, 25),
                "description": (
                    "Automatisation de sauvegardes en Python et déploiement de "
                    "services conteneurisés sous Docker."
                ),
            },
        ],
    },
]

OFFERS: list[dict[str, object]] = [
    {
        "key": "O1",
        "company_email": "company1@demo.dz",
        "title": "Développeur web full-stack",
        "type": OfferType.STAGE,
        "duration_months": 3,
        "location": "Alger",
        "skills": ["python", "react", "sql", "docker"],
        "deadline_offset_days": 45,
        "status": OfferStatus.OPEN,
        "restricted_universities": [],
        "description": (
            "Rejoignez l'équipe Alpha Logiciels à Alger pour concevoir et "
            "développer de nouvelles fonctionnalités sur notre plateforme web "
            "de gestion destinée aux PME. Vous participerez à la création "
            "d'API REST en Python, à l'intégration d'interfaces React modernes, "
            "à l'optimisation des requêtes SQL et au déploiement continu via "
            "Docker dans un environnement agile bienveillant."
        ),
    },
    {
        "key": "O2",
        "company_email": "company1@demo.dz",
        "title": "PFE Génie Logiciel : plateforme de gestion",
        "type": OfferType.PFE,
        "duration_months": 6,
        "location": "Alger",
        "skills": ["python", "sql", "git"],
        "deadline_offset_days": 60,
        "status": OfferStatus.OPEN,
        "restricted_universities": [
            "USTHB",
            "École Nationale Supérieure d'Informatique ESI",
        ],
        "description": (
            "Dans le cadre de votre projet de fin d'études, vous concevrez "
            "et réaliserez une plateforme complète de suivi des opérations "
            "internes pour Alpha Logiciels à Alger. Vous travaillerez sur la "
            "modélisation relationnelle en SQL, le développement des services "
            "métier en Python, l'écriture de tests automatisés et la gestion "
            "collaborative du code source avec Git."
        ),
    },
    {
        "key": "O3",
        "company_email": "company2@demo.dz",
        "title": "PFE Data Analyst",
        "type": OfferType.PFE,
        "duration_months": 6,
        "location": "Constantine",
        "skills": ["python", "pandas", "sql"],
        "deadline_offset_days": 30,
        "status": OfferStatus.OPEN,
        "restricted_universities": [
            "Université de Blida 1",
            "Université de Constantine 2",
        ],
        "description": (
            "Beta Données recherche à Constantine un étudiant en projet de fin "
            "d'études pour analyser les flux de données clients et produire "
            "des indicateurs de performance fiables. Vous construirez des "
            "scripts de nettoyage et d'agrégation avec Python et pandas, "
            "rédigerez des requêtes SQL analytiques et présenterez des "
            "synthèses claires aux équipes métier."
        ),
    },
    {
        "key": "O4",
        "company_email": "company2@demo.dz",
        "title": "Stage Ingénieur Données",
        "type": OfferType.STAGE,
        "duration_months": 4,
        "location": "Constantine",
        "skills": ["python", "pandas", "sql", "git"],
        "deadline_offset_days": 20,
        "status": OfferStatus.OPEN,
        "restricted_universities": [],
        "description": (
            "Au sein de Beta Données à Constantine, vous accompagnerez nos "
            "ingénieurs dans la mise en place de pipelines de préparation et "
            "de contrôle qualité des données. Vous développerez des modules "
            "Python avec pandas, optimiserez des tables SQL et versionnerez "
            "vos traitements avec Git afin d'alimenter nos tableaux de bord."
        ),
    },
    {
        "key": "O5",
        "company_email": "company3@demo.dz",
        "title": "Stage Administrateur Réseaux",
        "type": OfferType.STAGE,
        "duration_months": 3,
        "location": "Oran",
        "skills": ["linux", "cisco", "git"],
        "deadline_offset_days": 40,
        "status": OfferStatus.OPEN,
        "restricted_universities": [],
        "description": (
            "Gamma Réseaux accueille à Oran un stagiaire pour participer à "
            "l'exploitation et à la supervision d'infrastructures réseaux "
            "d'entreprise. Vous interviendrez sur la configuration "
            "d'équipements Cisco, l'administration de serveurs Linux, la "
            "documentation des topologies et le suivi des scripts de "
            "configuration sous Git."
        ),
    },
    {
        "key": "O6",
        "company_email": "company3@demo.dz",
        "title": "Stage Sécurité Informatique",
        "type": OfferType.STAGE,
        "duration_months": 3,
        "location": "Oran",
        "skills": ["linux", "python", "docker"],
        "deadline_offset_days": 10,
        "status": OfferStatus.CLOSED,
        "restricted_universities": [],
        "description": (
            "Gamma Réseaux propose à Oran un stage orienté sécurité des "
            "systèmes et des infrastructures conteneurisées. Vous contribuerez "
            "au durcissement de serveurs Linux, à l'automatisation de "
            "contrôles de conformité en Python et à l'audit de bonnes "
            "pratiques sur des environnements Docker dédiés aux tests."
        ),
    },
]

APPLICATIONS: list[dict[str, object]] = [
    {
        "student_email": "student1@demo.dz",
        "offer_key": "O1",
        "status": ApplicationStatus.ENTRETIEN,
        "applied_days_ago": 7,
        "updated_days_ago": 2,
        "message": (
            "Bonjour, mes compétences en Python, React et SQL correspondent "
            "directement aux besoins de ce stage full-stack."
        ),
    },
    {
        "student_email": "student1@demo.dz",
        "offer_key": "O2",
        "status": ApplicationStatus.EN_ETUDE,
        "applied_days_ago": 5,
        "updated_days_ago": 3,
        "message": (
            "Bonjour, ce sujet de PFE s'inscrit dans la continuité de mon "
            "Master en Génie Logiciel à l'USTHB."
        ),
    },
    {
        "student_email": "student2@demo.dz",
        "offer_key": "O2",
        "status": ApplicationStatus.RECUE,
        "applied_days_ago": 3,
        "updated_days_ago": 3,
        "message": (
            "Bonjour, je souhaite réaliser mon PFE chez Alpha Logiciels en "
            "mettant à profit mon expérience en SQL et Git."
        ),
    },
    {
        "student_email": "student2@demo.dz",
        "offer_key": "O1",
        "status": ApplicationStatus.REFUSEE,
        "applied_days_ago": 10,
        "updated_days_ago": 4,
        "message": (
            "Bonjour, je suis très motivé pour rejoindre votre équipe et "
            "découvrir React en contexte professionnel."
        ),
    },
    {
        "student_email": "student3@demo.dz",
        "offer_key": "O3",
        "status": ApplicationStatus.ACCEPTEE,
        "applied_days_ago": 12,
        "updated_days_ago": 1,
        "message": (
            "Bonjour, mes projets académiques en Python, pandas et SQL me "
            "préparent idéalement à ce PFE Data Analyst."
        ),
    },
    {
        "student_email": "student3@demo.dz",
        "offer_key": "O4",
        "status": ApplicationStatus.RECUE,
        "applied_days_ago": 2,
        "updated_days_ago": 2,
        "message": (
            "Bonjour, je serais ravie de contribuer à vos pipelines de données "
            "durant ce stage de quatre mois."
        ),
    },
    {
        "student_email": "student4@demo.dz",
        "offer_key": "O5",
        "status": ApplicationStatus.EN_ETUDE,
        "applied_days_ago": 6,
        "updated_days_ago": 2,
        "message": (
            "Bonjour, passionné par Linux et Cisco, je souhaite rejoindre "
            "Gamma Réseaux pour ce stage à Oran."
        ),
    },
    {
        "student_email": "student5@demo.dz",
        "offer_key": "O5",
        "status": ApplicationStatus.RECUE,
        "applied_days_ago": 4,
        "updated_days_ago": 4,
        "message": (
            "Bonjour, je maîtrise l'administration Linux et je souhaite "
            "approfondir mes connaissances réseau avec votre équipe."
        ),
    },
    {
        "student_email": "student5@demo.dz",
        "offer_key": "O6",
        "status": ApplicationStatus.ENTRETIEN,
        "applied_days_ago": 9,
        "updated_days_ago": 1,
        "message": (
            "Bonjour, mon parcours en sécurité informatique avec Linux, Python "
            "et Docker correspond parfaitement à ce stage."
        ),
    },
]
