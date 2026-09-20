export type ProjectCategory = 'Professional' | 'AI' | 'Mobile' | 'Web' | 'IoT' | 'Game'

export type Project = {
  slug: string
  title: string
  shortTitle: string
  category: ProjectCategory
  year: string
  status: string
  index: string
  jaLabel: string
  accent: string
  summary: string
  challenge: string
  approach: string
  role: string
  highlights: string[]
  stack: string[]
  repo?: string
  featured?: boolean
  media?: { src: string; alt: string }[]
  visualMode?: 'private' | 'phone' | 'wide' | 'game'
}

export const profile = {
  name: 'Mohammad Afrizal Rizky Setyawan',
  shortName: 'Afrizal Rizky',
  email: 'afrizalrizky000@gmail.com',
  github: 'https://github.com/Frizr',
  linkedin: 'https://www.linkedin.com/in/mohammad-afrizal-rizky-setyawan/',
  location: 'Gresik / Surabaya, East Java, Indonesia',
  university: 'Telkom University Surabaya',
  studyProgram: 'Information Technology',
  faculty: 'Faculty of Informatics',
  studentId: '1202230029',
  className: 'IT 06-02',
  gpa: '3.62 / 4.00',
  repositories: '31',
}

export const experience = [
  {
    period: 'Jul 2026 - Present',
    expected: 'Expected completion: Jan 2027',
    eyebrow: 'Current role / 現在',
    title: 'IT App Developer Intern',
    company: 'DBKlik Surabaya',
    description:
      'Contributing to a production Flutter HRIS application used for real HR and business workflows. The work spans implementation, integration, debugging, testing, and technical documentation inside an existing application architecture.',
    points: [
      'Attendance, leave, overtime, claims, notifications, ticketing, and chat workflows',
      'Project management, scheduling, sales tracking, and field-visit modules',
      'Flutter BLoC, GoRouter, REST APIs, Firebase Messaging, and secure local storage',
    ],
  },
  {
    period: 'Sep 2023 - Present',
    eyebrow: 'Education / 教育',
    title: 'B.Sc. Information Technology',
    company: 'Telkom University Surabaya',
    description:
      'Studying web programming, databases, software engineering, mobile applications, object-oriented programming, and IoT while shipping practical academic projects.',
    points: ['Faculty of Informatics', 'GPA 3.62 / 4.00', 'Student ID 1202230029'],
  },
]

export const skillGroups = [
  {
    label: 'Mobile systems',
    ja: 'モバイル',
    items: ['Flutter', 'Dart', 'BLoC', 'Riverpod', 'GoRouter', 'Firebase'],
  },
  {
    label: 'Web & backend',
    ja: 'ウェブ',
    items: ['React', 'TypeScript', 'PHP', 'Laravel', 'Go / Gin', 'REST APIs', 'MySQL'],
  },
  {
    label: 'Applied technology',
    ja: '応用技術',
    items: ['Gemini Vision AI', 'ESP32', 'Arduino', 'Godot 4', 'C# / .NET'],
  },
  {
    label: 'Workflow',
    ja: 'ワークフロー',
    items: ['Git / GitHub', 'Figma', 'Testing', 'Debugging', 'Technical documentation'],
  },
]

export const projects: Project[] = [
  {
    slug: 'dbklik-hris',
    title: 'DBKlik HRIS App',
    shortTitle: 'DBKlik HRIS',
    category: 'Professional',
    year: '2026 - Present',
    status: 'Production contribution',
    index: '01',
    jaLabel: '業務システム',
    accent: '#d63b2f',
    summary:
      'A Flutter-based Human Resources Information System supporting operational HR and business workflows.',
    challenge:
      'Contribute safely to a large existing mobile codebase while supporting interconnected business modules and production constraints.',
    approach:
      'Work within the established architecture, implement and debug features, integrate REST services and messaging, and validate behavior across real workflows.',
    role:
      'IT App Developer Intern contributing to implementation, integration, debugging, testing, and documentation.',
    highlights: [
      'Attendance, leave, overtime, and claims',
      'Ticketing, chat, notifications, and scheduling',
      'Project management, sales tracking, and field visits',
    ],
    stack: ['Flutter', 'Dart', 'BLoC', 'GoRouter', 'REST APIs', 'Firebase Messaging', 'Secure storage'],
    featured: true,
    visualMode: 'private',
  },
  {
    slug: 'mygiziapp',
    title: 'Gizi AI / MyGiziApp',
    shortTitle: 'Gizi AI',
    category: 'AI',
    year: '2026',
    status: 'Prototype',
    index: '02',
    jaLabel: '栄養分析',
    accent: '#e5673f',
    summary:
      'A mobile nutrition assistant that analyzes food photos and returns structured nutrition information.',
    challenge:
      'Turn an image-based AI response into a clear, usable mobile flow with reliable client–server boundaries.',
    approach:
      'Built a feature-first Flutter client with Riverpod and connected it to a Go/Gin service for the vision-analysis workflow.',
    role: 'Flutter Developer / AI App Developer across the mobile experience and backend integration.',
    highlights: [
      'Camera and gallery food input',
      'Calories, protein, carbohydrates, fat, fiber, and sugar output',
      'Feature-first mobile architecture',
    ],
    stack: ['Flutter', 'Dart', 'Riverpod', 'Go', 'Gin', 'Gemini Vision AI'],
    repo: 'https://github.com/Frizr/MyGiziApp',
  },
  {
    slug: 'mytabungan',
    title: 'MyTabungan',
    shortTitle: 'MyTabungan',
    category: 'Mobile',
    year: '2026',
    status: 'Active project',
    index: '03',
    jaLabel: '貯蓄計画',
    accent: '#27718a',
    summary:
      'A personal savings planner with goals, transaction tracking, simulations, visual reports, and secure access.',
    challenge:
      'Make personal-finance progress understandable while keeping data entry and authentication straightforward.',
    approach:
      'Combined focused savings flows with Firebase data services, Riverpod state management, visual progress, and optional biometrics.',
    role: 'Flutter Developer responsible for the application flow, state, data integration, and interaction design.',
    highlights: [
      'Savings goals, deposits, and withdrawals',
      'Daily, weekly, and monthly savings simulation',
      'Firebase authentication and biometric lock',
    ],
    stack: ['Flutter', 'Dart', 'Riverpod', 'Firebase Auth', 'Cloud Firestore', 'Biometrics'],
    repo: 'https://github.com/Frizr/MyTabungan',
    featured: true,
    visualMode: 'phone',
    media: [
      { src: '/media/projects/mytabungan-home.webp', alt: 'MyTabungan home screen showing the total savings balance' },
      { src: '/media/projects/mytabungan-simulator.webp', alt: 'MyTabungan savings simulator screen' },
      { src: '/media/projects/mytabungan-report.webp', alt: 'MyTabungan savings report screen' },
    ],
  },
  {
    slug: 'questboard-cloud',
    title: 'QuestBoard Cloud',
    shortTitle: 'QuestBoard',
    category: 'Web',
    year: '2026',
    status: 'Full-stack project',
    index: '04',
    jaLabel: '生産性',
    accent: '#7a4ba7',
    summary:
      'A Laravel productivity application that turns daily work into RPG-style quests, levels, EXP, and leaderboards.',
    challenge:
      'Keep the gamification engaging without losing the practical task-management flow or per-user data boundaries.',
    approach:
      'Built authenticated quest and guild-category workflows with authorization, search, filters, EXP progression, profiles, and responsive views.',
    role: 'Full-Stack Developer across application logic, data modeling, authorization, and interface implementation.',
    highlights: ['Quest and category CRUD', 'Automatic EXP and levels', 'Leaderboard, avatars, search, and filters'],
    stack: ['PHP 8.3+', 'Laravel 13', 'Blade', 'Tailwind CSS', 'Alpine.js', 'Vite', 'MySQL'],
    repo: 'https://github.com/Frizr/QuestBoard-Cloud',
    featured: true,
    visualMode: 'wide',
    media: [
      { src: '/media/projects/questboard-landing.webp', alt: 'QuestBoard landing page with RPG-inspired productivity interface' },
      { src: '/media/projects/questboard-dashboard.webp', alt: 'QuestBoard guild hall dashboard' },
      { src: '/media/projects/questboard-quests.webp', alt: 'QuestBoard quest list interface' },
    ],
  },
  {
    slug: 'boss-laundry',
    title: 'Boss Laundry POS',
    shortTitle: 'Boss Laundry',
    category: 'Web',
    year: '2026',
    status: 'Academic project',
    index: '05',
    jaLabel: '販売管理',
    accent: '#b88b25',
    summary:
      'A web-based laundry point-of-sale application for orders, payments, reports, services, and user access.',
    challenge:
      'Translate a multi-step laundry operation into a clear transaction system with dependable records.',
    approach:
      'Structured the interface, PHP endpoints, MySQL storage, authentication, and operational reporting as one full-stack workflow.',
    role: 'Full-Stack Web Developer covering interface, application logic, database, and documentation.',
    highlights: ['Authentication and roles', 'Orders and payment workflows', 'Reports, services, and settings'],
    stack: ['HTML', 'CSS', 'JavaScript', 'PHP', 'MySQL'],
    repo: 'https://github.com/Frizr/Boss_Laundry',
  },
  {
    slug: 'dry',
    title: 'DRY: Mini Dryer',
    shortTitle: 'DRY',
    category: 'IoT',
    year: '2026',
    status: 'IoT prototype',
    index: '06',
    jaLabel: '装置制御',
    accent: '#3f7e5d',
    summary:
      'A real-time mobile monitoring and control system for an ESP32-based mini dryer.',
    challenge:
      'Coordinate sensor data, remote control, and device safety across hardware, realtime storage, and a mobile interface.',
    approach:
      'Connected ESP32 sensor and relay logic to Firebase Realtime Database and surfaced device state through Flutter.',
    role: 'IoT / Mobile Developer integrating device firmware, realtime data, and the control application.',
    highlights: ['Temperature and humidity monitoring', 'Automatic stop and target humidity', 'Overheat protection and alerts'],
    stack: ['ESP32', 'Arduino / C++', 'DHT11', 'Relay', 'Firebase RTDB', 'Flutter'],
    repo: 'https://github.com/Frizr/DRY',
  },
  {
    slug: 'down',
    title: 'DOWN',
    shortTitle: 'DOWN',
    category: 'Game',
    year: '2026',
    status: 'Combat overhaul',
    index: '07',
    jaLabel: 'ゲーム開発',
    accent: '#665f86',
    summary:
      'A top-down sci-fi combat prototype focused on movement, enemy behavior, health, damage, and reusable systems.',
    challenge:
      'Establish a responsive combat loop before expanding into full level design and interface polish.',
    approach:
      'Implemented gameplay systems as reusable Godot components and iterated on movement, attacks, enemy chase, damage, and scoring.',
    role: 'Game Developer working on C# gameplay logic, state systems, combat, and scene structure.',
    highlights: ['Directional melee combat', 'Enemy chase and attack behavior', 'Shared health and damage components'],
    stack: ['Godot 4.6', 'C#', '.NET', 'State systems', 'Gameplay prototyping'],
    repo: 'https://github.com/Frizr/DOWN',
    featured: true,
    visualMode: 'game',
    media: [
      { src: '/media/projects/down-gameplay-1.webp', alt: 'DOWN top-down combat prototype in a ruined dungeon environment' },
      { src: '/media/projects/down-gameplay-2.webp', alt: 'DOWN gameplay prototype showing combat and level layout' },
      { src: '/media/projects/down-banner.webp', alt: 'DOWN game project title artwork' },
    ],
  },
  {
    slug: 'kasirkilat',
    title: 'KasirKilat',
    shortTitle: 'KasirKilat',
    category: 'Mobile',
    year: '2026',
    status: 'Team course project',
    index: '08',
    jaLabel: 'レジアプリ',
    accent: '#226c9a',
    summary:
      'A Flutter point-of-sale application for products, inventory, transactions, and sales reporting for small businesses.',
    challenge:
      'Coordinate a multi-feature mobile POS as a team while keeping transaction behavior and cloud data consistent.',
    approach:
      'Contributed the sales transaction flow within a Flutter and Firestore application using structured state and navigation.',
    role: 'Team contributor focused on the sales transaction feature.',
    highlights: ['Product and inventory management', 'Sales transaction workflow', 'Reports and role-aware operations'],
    stack: ['Flutter', 'Dart', 'Cloud Firestore', 'GetX'],
    repo: 'https://github.com/Frizr/KasirKilat',
    visualMode: 'phone',
    media: [
      { src: '/media/projects/kasirkilat-dashboard.webp', alt: 'KasirKilat point-of-sale dashboard' },
      { src: '/media/projects/kasirkilat-transaction.webp', alt: 'KasirKilat sales transaction screen' },
    ],
  },
  {
    slug: 'sheconnect',
    title: 'SheConnect',
    shortTitle: 'SheConnect',
    category: 'Web',
    year: '2026',
    status: 'UX prototype',
    index: '09',
    jaLabel: 'コミュニティ',
    accent: '#b24f6d',
    summary:
      'A mobile-first learning, community, and collaboration prototype for informal women workers.',
    challenge:
      'Create a supportive, low-friction experience for users who need simple navigation and clear progress cues.',
    approach:
      'Built and tested the primary flows as a responsive frontend prototype with local interaction state.',
    role: 'UI/UX and Frontend Developer responsible for user flows, responsive screens, and interaction simulation.',
    highlights: ['Learning paths and progress', 'Community discussion flow', 'Collaboration directory'],
    stack: ['HTML', 'CSS', 'JavaScript', 'localStorage', 'UI/UX prototyping'],
    repo: 'https://github.com/Frizr/SheConnect',
  },
]

export const featuredProjects = projects.filter((project) => project.featured)
export const projectCategories = ['All', ...new Set(projects.map((project) => project.category))]
