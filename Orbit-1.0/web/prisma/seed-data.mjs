// Initial Orbit catalogue & content. All products are concepts with status IN_DEVELOPMENT.
// Prices are gross consumer prices incl. 21 % Belgian VAT, in cents. Cost prices are intentionally 0 (to be entered by the owner).

const G = {
  // group labels
  performance: { nl: "Prestaties", en: "Performance", fr: "Performances", de: "Leistung" },
  memory: { nl: "Geheugen en opslag", en: "Memory and storage", fr: "Mémoire et stockage", de: "Speicher" },
  graphics: { nl: "Grafisch", en: "Graphics", fr: "Graphisme", de: "Grafik" },
  connectivity: { nl: "Connectiviteit", en: "Connectivity", fr: "Connectivité", de: "Konnektivität" },
  design: { nl: "Ontwerp", en: "Design", fr: "Design", de: "Design" },
  software: { nl: "Software", en: "Software", fr: "Logiciel", de: "Software" },
  ai: { nl: "AI", en: "AI", fr: "IA", de: "KI" },
  audio: { nl: "Audio", en: "Audio", fr: "Audio", de: "Audio" },
  display: { nl: "Beeldscherm", en: "Display", fr: "Écran", de: "Bildschirm" },
  service: { nl: "Service", en: "Service", fr: "Service", de: "Service" },
  // labels
  processor: { nl: "Processor", en: "Processor", fr: "Processeur", de: "Prozessor" },
  cores: { nl: "Kernen", en: "Cores", fr: "Cœurs", de: "Kerne" },
  ram: { nl: "Werkgeheugen", en: "Memory", fr: "Mémoire vive", de: "Arbeitsspeicher" },
  storage: { nl: "Opslag", en: "Storage", fr: "Stockage", de: "Speicher" },
  gpu: { nl: "Videokaart", en: "Graphics card", fr: "Carte graphique", de: "Grafikkarte" },
  vram: { nl: "Videogeheugen", en: "Video memory", fr: "Mémoire vidéo", de: "Videospeicher" },
  ethernet: { nl: "Ethernet", en: "Ethernet", fr: "Ethernet", de: "Ethernet" },
  wireless: { nl: "Draadloos", en: "Wireless", fr: "Sans fil", de: "Drahtlos" },
  housing: { nl: "Behuizing", en: "Enclosure", fr: "Boîtier", de: "Gehäuse" },
  cooling: { nl: "Koeling", en: "Cooling", fr: "Refroidissement", de: "Kühlung" },
  os: { nl: "Besturingssysteem", en: "Operating system", fr: "Système d'exploitation", de: "Betriebssystem" },
  npu: { nl: "NPU", en: "NPU", fr: "NPU", de: "NPU" },
  mics: { nl: "Microfoons", en: "Microphones", fr: "Microphones", de: "Mikrofone" },
  speaker: { nl: "Luidspreker", en: "Speaker", fr: "Haut-parleur", de: "Lautsprecher" },
  features: { nl: "Functies", en: "Features", fr: "Fonctions", de: "Funktionen" },
  expansion: { nl: "Uitbreiding", en: "Expansion", fr: "Extension", de: "Erweiterung" },
  size: { nl: "Schermdiagonaal", en: "Screen size", fr: "Diagonale", de: "Bildschirmdiagonale" },
  panel: { nl: "Paneel", en: "Panel", fr: "Dalle", de: "Panel" },
  resolution: { nl: "Resolutie", en: "Resolution", fr: "Résolution", de: "Auflösung" },
  refresh: { nl: "Verversingssnelheid", en: "Refresh rate", fr: "Fréquence", de: "Bildwiederholrate" },
  brightness: { nl: "Helderheid", en: "Brightness", fr: "Luminosité", de: "Helligkeit" },
  gamut: { nl: "Kleurbereik", en: "Colour gamut", fr: "Gamut", de: "Farbraum" },
  response: { nl: "Reactietijd", en: "Response time", fr: "Temps de réponse", de: "Reaktionszeit" },
  usbc: { nl: "USB-C", en: "USB-C", fr: "USB-C", de: "USB-C" },
  ports: { nl: "Aansluitingen", en: "Ports", fr: "Connectique", de: "Anschlüsse" },
  calibration: { nl: "Kalibratie", en: "Calibration", fr: "Calibrage", de: "Kalibrierung" },
  glass: { nl: "Glas", en: "Glass", fr: "Verre", de: "Glas" },
  users: { nl: "Gebruikers", en: "Users", fr: "Utilisateurs", de: "Nutzer" },
  quote: { nl: "Prijs", en: "Pricing", fr: "Tarif", de: "Preis" },
  // values
  "~aluminium": { nl: "Aluminium", en: "Aluminium", fr: "Aluminium", de: "Aluminium" },
  "~premiumAluminium": { nl: "Premium aluminium", en: "Premium aluminium", fr: "Aluminium premium", de: "Premium-Aluminium" },
  "~wifiBt": { nl: "Wifi en Bluetooth", en: "Wi-Fi and Bluetooth", fr: "Wi-Fi et Bluetooth", de: "WLAN und Bluetooth" },
  "~expandable": { nl: "Uitbreidbare opslag", en: "Expandable storage", fr: "Stockage extensible", de: "Erweiterbarer Speicher" },
  "~localAi": { nl: "Geavanceerde lokale AI", en: "Advanced local AI", fr: "IA locale avancée", de: "Fortschrittliche lokale KI" },
  "~liquid": { nl: "Hoogwaardige vloeistofkoeling", en: "High-end liquid cooling", fr: "Refroidissement liquide haut de gamme", de: "Hochwertige Flüssigkeitskühlung" },
  "~armSoc": { nl: "Energiezuinige ARM-processor", en: "Energy-efficient ARM processor", fr: "Processeur ARM économe en énergie", de: "Energieeffizienter ARM-Prozessor" },
  "~integratedNpu": { nl: "Geïntegreerd", en: "Integrated", fr: "Intégré", de: "Integriert" },
  "~integratedSpeaker": { nl: "Geïntegreerde luidspreker", en: "Integrated speaker", fr: "Haut-parleur intégré", de: "Integrierter Lautsprecher" },
  "~voiceAssistant": { nl: "Lokale spraakassistent", en: "Local voice assistant", fr: "Assistant vocal local", de: "Lokaler Sprachassistent" },
  "~fourMics": { nl: "Vier", en: "Four", fr: "Quatre", de: "Vier" },
  "~aiPro": { nl: "Lokale AI, documentanalyse, programmeerassistent", en: "Local AI, document analysis, coding assistant", fr: "IA locale, analyse de documents, assistant de programmation", de: "Lokale KI, Dokumentenanalyse, Programmierassistent" },
  "~aiUltra": { nl: "AI-beeldgeneratie, geavanceerde programmeeragents, lokale taalmodellen", en: "AI image generation, advanced coding agents, local language models", fr: "Génération d'images par IA, agents de programmation avancés, modèles de langage locaux", de: "KI-Bildgenerierung, fortschrittliche Programmieragenten, lokale Sprachmodelle" },
  "~aiEnt": { nl: "Professionele AI-automatisering", en: "Professional AI automation", fr: "Automatisation IA professionnelle", de: "Professionelle KI-Automatisierung" },
  "~multiUser": { nl: "Ondersteuning voor meerdere gebruikers", en: "Multi-user support", fr: "Prise en charge multi-utilisateur", de: "Mehrbenutzerunterstützung" },
  "~customQuote": { nl: "Offerte op maat", en: "Tailored quote", fr: "Devis sur mesure", de: "Individuelles Angebot" },
  "~speakers": { nl: "Geïntegreerde luidsprekers", en: "Integrated speakers", fr: "Haut-parleurs intégrés", de: "Integrierte Lautsprecher" },
  "~usbHub": { nl: "Geïntegreerde USB-hub", en: "Integrated USB hub", fr: "Hub USB intégré", de: "Integrierter USB-Hub" },
  "~kvm": { nl: "Geïntegreerde KVM-switch", en: "Integrated KVM switch", fr: "Commutateur KVM intégré", de: "Integrierter KVM-Switch" },
  "~hwCal": { nl: "Hardwarematige kleurkalibratie", en: "Hardware colour calibration", fr: "Calibrage colorimétrique matériel", de: "Hardware-Farbkalibrierung" },
  "~antiGlare": { nl: "Antireflecterend glas", en: "Anti-reflective glass", fr: "Verre antireflet", de: "Entspiegeltes Glas" },
  "~curved49": { nl: "49 inch curved", en: "49-inch curved", fr: "49 pouces incurvé", de: "49 Zoll, gebogen" },
  "~peak1000": { nl: "1.000 nits piek", en: "1,000 nits peak", fr: "1 000 nits en crête", de: "1.000 Nits Spitze" },
  "~peak1600": { nl: "1.600 nits piek", en: "1,600 nits peak", fr: "1 600 nits en crête", de: "1.600 Nits Spitze" },
  "~cores4": { nl: "4 kernen", en: "4 cores", fr: "4 cœurs", de: "4 Kerne" },
  "~cores8": { nl: "8 kernen, 16 threads", en: "8 cores, 16 threads", fr: "8 cœurs, 16 threads", de: "8 Kerne, 16 Threads" },
  "~cores16": { nl: "16 kernen, 32 threads", en: "16 cores, 32 threads", fr: "16 cœurs, 32 threads", de: "16 Kerne, 32 Threads" },
};

const LOCALES = ["nl", "en", "fr", "de"];
const g = (key, loc) => (G[key] ? G[key][loc] : key);
const v = (val, loc) => (typeof val === "string" && val.startsWith("~") ? G[val][loc] : val);

/** specs: [[groupKey, [[labelKey, value], ...]], ...] → { nl: SpecGroup[], en: ..., ... } */
function specs(def) {
  const out = {};
  for (const loc of LOCALES) {
    out[loc] = def.map(([gk, items]) => ({ group: g(gk, loc), items: items.map(([lk, val]) => ({ label: g(lk, loc), value: v(val, loc) })) }));
  }
  return out;
}

const warrantyOptions = [
  { group: "WARRANTY", name: "Wettelijke garantie", priceDelta: 0, isDefault: true },
  { group: "WARRANTY", name: "Orbit Care 3 jaar", priceDelta: 7900 },
  { group: "WARRANTY", name: "Orbit Care 5 jaar met service aan huis", priceDelta: 14900 },
];
const colors = (extra = []) => [
  { group: "COLOR", name: "Grafiet", swatch: "#2E323A", priceDelta: 0, isDefault: true },
  { group: "COLOR", name: "Zilver", swatch: "#C7CBD1", priceDelta: 0 },
  ...extra,
];

export const categories = [
  { slug: "home-server", name: "Orbit Home Server", tagline: "Jouw digitale leven. Thuis.", theme: "home", sortOrder: 1, icon: "drive",
    translations: { en: { name: "Orbit Home Server", tagline: "Your digital life. At home." }, fr: { name: "Orbit Home Server", tagline: "Votre vie numérique. Chez vous." }, de: { name: "Orbit Home Server", tagline: "Dein digitales Leben. Zuhause." } } },
  { slug: "studio", name: "Orbit Studio", tagline: "Power beyond limits.", theme: "studio", sortOrder: 2, icon: "developer",
    translations: { en: { name: "Orbit Studio", tagline: "Power beyond limits." }, fr: { name: "Orbit Studio", tagline: "Power beyond limits." }, de: { name: "Orbit Studio", tagline: "Power beyond limits." } } },
  { slug: "intelligence", name: "Orbit Intelligence", tagline: "Jouw AI. Jouw controle.", theme: "intelligence", sortOrder: 3, icon: "intelligence",
    translations: { en: { name: "Orbit Intelligence", tagline: "Your AI. Your control." }, fr: { name: "Orbit Intelligence", tagline: "Votre IA. Votre contrôle." }, de: { name: "Orbit Intelligence", tagline: "Deine KI. Deine Kontrolle." } } },
  { slug: "display", name: "Orbit Display", tagline: "See beyond.", theme: "display", sortOrder: 4, icon: "media",
    translations: { en: { name: "Orbit Display", tagline: "See beyond." }, fr: { name: "Orbit Display", tagline: "See beyond." }, de: { name: "Orbit Display", tagline: "See beyond." } } },
  // Future categories (no products yet)
  ...[
    ["network", "Orbit Network", "Netwerkapparatuur voor een snel en veilig thuisnetwerk.", "Networking for a fast, secure home network.", "Équipements réseau pour un réseau domestique rapide et sûr.", "Netzwerktechnik für ein schnelles, sicheres Heimnetz."],
    ["protect", "Orbit Protect", "Beveiliging en camerasystemen met lokale opslag.", "Security and camera systems with local storage.", "Sécurité et caméras avec stockage local.", "Sicherheits- und Kamerasysteme mit lokaler Speicherung."],
    ["sound", "Orbit Sound", "Audio voor thuis en studio.", "Audio for home and studio.", "Audio pour la maison et le studio.", "Audio für Zuhause und Studio."],
    ["energy", "Orbit Energy", "Energiebeheer en monitoring.", "Energy management and monitoring.", "Gestion et suivi de l'énergie.", "Energiemanagement und Monitoring."],
    ["living", "Orbit Living", "Slimme apparaten voor in huis, zonder cloudverplichting.", "Smart home devices without cloud dependency.", "Maison connectée sans dépendance au cloud.", "Smart-Home-Geräte ohne Cloud-Zwang."],
    ["workspace", "Orbit Workspace", "Accessoires en meubilair voor je werkplek.", "Accessories and furniture for your workspace.", "Accessoires et mobilier pour votre espace de travail.", "Zubehör und Möbel für deinen Arbeitsplatz."],
    ["book", "Orbit Book", "Draagbare computers met Orbit OS.", "Portable computers with Orbit OS.", "Ordinateurs portables avec Orbit OS.", "Mobile Computer mit Orbit OS."],
    ["vision", "Orbit Vision", "Beeld- en camerasystemen.", "Imaging and camera systems.", "Systèmes d'image et caméras.", "Bild- und Kamerasysteme."],
    ["power-systems", "Orbit Power Systems", "Stroomvoorziening en back-upenergie.", "Power supply and backup energy.", "Alimentation et énergie de secours.", "Stromversorgung und Notstrom."],
  ].map(([slug, name, nl, en, fr, de], i) => ({
    slug, name, tagline: nl, theme: "future", sortOrder: 20 + i, isFuture: true, showInNav: false,
    translations: { en: { name, tagline: en }, fr: { name, tagline: fr }, de: { name, tagline: de } },
  })),
];

const T = (en, fr, de) => ({ en, fr, de });

export const products = [
  // ───── Home Server ─────
  {
    slug: "orbit-home-mini", sku: "OHS-MINI", name: "Orbit Home Mini", category: "home-server", priceCents: 49900, render: "home-mini", sortOrder: 1, featured: true,
    tagline: "Je eigen cloud, zo groot als een boek.",
    description: "Orbit Home Mini bewaart je bestanden, foto's en back-ups veilig thuis. Stil, zuinig en klaar voor Orbit OS.",
    tr: T(
      ["Your own cloud, the size of a book.", "Orbit Home Mini keeps your files, photos and backups safe at home. Quiet, efficient and ready for Orbit OS."],
      ["Votre propre cloud, de la taille d'un livre.", "Orbit Home Mini conserve vos fichiers, photos et sauvegardes en sécurité chez vous. Silencieux, économe et prêt pour Orbit OS."],
      ["Deine eigene Cloud, so groß wie ein Buch.", "Orbit Home Mini bewahrt deine Dateien, Fotos und Backups sicher zu Hause auf. Leise, sparsam und bereit für Orbit OS."],
    ),
    specs: specs([
      ["performance", [["processor", "Intel N100"], ["cores", "~cores4"]]],
      ["memory", [["ram", "16 GB"], ["storage", "512 GB NVMe SSD"]]],
      ["connectivity", [["ethernet", "2,5 Gbit"], ["wireless", "~wifiBt"]]],
      ["design", [["housing", "~aluminium"]]],
      ["software", [["os", "Orbit OS"]]],
    ]),
    ports: ["2,5 Gbit Ethernet", "Wifi", "Bluetooth"],
    options: [
      { group: "MEMORY", name: "16 GB", priceDelta: 0, isDefault: true },
      { group: "MEMORY", name: "32 GB", priceDelta: 12000 },
      { group: "STORAGE", name: "512 GB NVMe SSD", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "1 TB NVMe SSD", priceDelta: 8000 },
      { group: "STORAGE", name: "2 TB NVMe SSD", priceDelta: 19000 },
      ...colors(),
      { group: "ACCESSORY", name: "Orbit wandbevestiging", priceDelta: 3900 },
      ...warrantyOptions,
    ],
  },
  {
    slug: "orbit-home-pro", sku: "OHS-PRO", name: "Orbit Home Pro", category: "home-server", priceCents: 109900, render: "home-pro", sortOrder: 2, featured: true,
    tagline: "Het hart van je digitale huis.",
    description: "Acht krachtige kernen, 32 GB DDR5 en uitbreidbare opslag voor het hele gezin. Media, back-ups en apps draaien tegelijk, zonder haperen.",
    tr: T(
      ["The heart of your digital home.", "Eight powerful cores, 32 GB DDR5 and expandable storage for the whole family. Media, backups and apps run side by side without a stutter."],
      ["Le cœur de votre maison numérique.", "Huit cœurs puissants, 32 Go de DDR5 et un stockage extensible pour toute la famille. Médias, sauvegardes et applications tournent ensemble, sans ralentir."],
      ["Das Herz deines digitalen Zuhauses.", "Acht starke Kerne, 32 GB DDR5 und erweiterbarer Speicher für die ganze Familie. Medien, Backups und Apps laufen gleichzeitig, ohne zu stocken."],
    ),
    specs: specs([
      ["performance", [["processor", "AMD Ryzen 7 7840U"], ["cores", "~cores8"]]],
      ["memory", [["ram", "32 GB DDR5"], ["storage", "2 TB NVMe SSD"], ["expansion", "~expandable"]]],
      ["connectivity", [["ethernet", "2 × 2,5 Gbit"], ["wireless", "Wifi 6E"]]],
      ["software", [["os", "Orbit OS"]]],
    ]),
    ports: ["2 × 2,5 Gbit Ethernet", "Wifi 6E"],
    options: [
      { group: "MEMORY", name: "32 GB DDR5", priceDelta: 0, isDefault: true },
      { group: "MEMORY", name: "64 GB DDR5", priceDelta: 19000 },
      { group: "STORAGE", name: "2 TB NVMe SSD", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "4 TB NVMe SSD", priceDelta: 24000 },
      { group: "STORAGE", name: "8 TB NVMe SSD", priceDelta: 59000 },
      { group: "NETWORK", name: "2 × 2,5 Gbit Ethernet", priceDelta: 0, isDefault: true },
      { group: "NETWORK", name: "10 Gbit Ethernet-module", priceDelta: 14900 },
      ...colors(),
      { group: "ACCESSORY", name: "Orbit uitbreidingsbay (2 × SATA)", priceDelta: 12900 },
      ...warrantyOptions,
    ],
  },
  {
    slug: "orbit-home-ultra", sku: "OHS-ULTRA", name: "Orbit Home Ultra", category: "home-server", priceCents: 269900, render: "home-ultra", sortOrder: 3,
    tagline: "Een privédatacenter met eigen AI.",
    description: "Met een NVIDIA GeForce RTX 4060 en 64 GB DDR5 draait Orbit Home Ultra geavanceerde lokale AI naast al je diensten. Gemaakt voor wie alles thuis wil houden.",
    tr: T(
      ["A private data centre with its own AI.", "With an NVIDIA GeForce RTX 4060 and 64 GB DDR5, Orbit Home Ultra runs advanced local AI alongside all your services. Built for those who want to keep everything at home."],
      ["Un centre de données privé avec sa propre IA.", "Avec une NVIDIA GeForce RTX 4060 et 64 Go de DDR5, Orbit Home Ultra exécute une IA locale avancée en parallèle de tous vos services. Conçu pour tout garder chez soi."],
      ["Ein privates Rechenzentrum mit eigener KI.", "Mit einer NVIDIA GeForce RTX 4060 und 64 GB DDR5 betreibt Orbit Home Ultra fortschrittliche lokale KI neben all deinen Diensten. Für alle, die alles zu Hause behalten wollen."],
    ),
    specs: specs([
      ["performance", [["processor", "AMD Ryzen 9 7940HS"], ["cores", "~cores8"]]],
      ["memory", [["ram", "64 GB DDR5"], ["storage", "4 TB NVMe SSD"]]],
      ["graphics", [["gpu", "NVIDIA GeForce RTX 4060"]]],
      ["connectivity", [["ethernet", "10 Gbit"]]],
      ["ai", [["features", "~localAi"]]],
      ["software", [["os", "Orbit OS"]]],
    ]),
    ports: ["10 Gbit Ethernet"],
    options: [
      { group: "MEMORY", name: "64 GB DDR5", priceDelta: 0, isDefault: true },
      { group: "MEMORY", name: "96 GB DDR5", priceDelta: 21000 },
      { group: "STORAGE", name: "4 TB NVMe SSD", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "8 TB NVMe SSD", priceDelta: 39000 },
      ...colors(),
      ...warrantyOptions,
    ],
  },
  // ───── Studio ─────
  {
    slug: "orbit-studio-extreme", sku: "OST-EXT", name: "Orbit Studio Extreme Edition", category: "studio", priceCents: 1499900, render: "studio-extreme", sortOrder: 1, featured: true, layout: "cinematic",
    tagline: "Power beyond limits.",
    description: "Zestien Zen 5-kernen, een NVIDIA GeForce RTX 5090 met 32 GB GDDR7 en 128 GB DDR5, gekoeld door een vloeistofsysteem in een behuizing uit premium aluminium. Voor 3D, film, AI en simulatie zonder compromis.",
    tr: T(
      ["Power beyond limits.", "Sixteen Zen 5 cores, an NVIDIA GeForce RTX 5090 with 32 GB GDDR7 and 128 GB DDR5, cooled by a liquid system in a premium aluminium enclosure. For 3D, film, AI and simulation without compromise."],
      ["Power beyond limits.", "Seize cœurs Zen 5, une NVIDIA GeForce RTX 5090 avec 32 Go de GDDR7 et 128 Go de DDR5, refroidis par liquide dans un boîtier en aluminium premium. Pour la 3D, le cinéma, l'IA et la simulation, sans compromis."],
      ["Power beyond limits.", "Sechzehn Zen-5-Kerne, eine NVIDIA GeForce RTX 5090 mit 32 GB GDDR7 und 128 GB DDR5, flüssigkeitsgekühlt in einem Gehäuse aus Premium-Aluminium. Für 3D, Film, KI und Simulation ohne Kompromisse."],
    ),
    specs: specs([
      ["performance", [["processor", "AMD Ryzen 9 9950X"], ["cores", "~cores16"], ["cooling", "~liquid"]]],
      ["memory", [["ram", "128 GB DDR5"], ["storage", "8 TB NVMe SSD"]]],
      ["graphics", [["gpu", "NVIDIA GeForce RTX 5090"], ["vram", "32 GB GDDR7"]]],
      ["connectivity", [["ethernet", "10 Gbit"]]],
      ["design", [["housing", "~premiumAluminium"]]],
      ["software", [["os", "Orbit OS Professional"]]],
    ]),
    ports: ["10 Gbit Ethernet"],
    options: [
      { group: "PROCESSOR", name: "AMD Ryzen 9 9950X", priceDelta: 0, isDefault: true },
      { group: "MEMORY", name: "128 GB DDR5", priceDelta: 0, isDefault: true },
      { group: "MEMORY", name: "192 GB DDR5", priceDelta: 49000 },
      { group: "STORAGE", name: "8 TB NVMe SSD", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "16 TB NVMe SSD", priceDelta: 99000 },
      { group: "GRAPHICS", name: "NVIDIA GeForce RTX 5090 (32 GB GDDR7)", priceDelta: 0, isDefault: true },
      { group: "NETWORK", name: "10 Gbit Ethernet", priceDelta: 0, isDefault: true },
      { group: "NETWORK", name: "25 Gbit Ethernet (SFP28)", priceDelta: 34900 },
      ...colors([{ group: "COLOR", name: "Zwart", swatch: "#000000", priceDelta: 0 }]),
      ...warrantyOptions,
    ],
  },
  // ───── Intelligence ─────
  {
    slug: "orbit-ai-mini", sku: "OAI-MINI", name: "Orbit AI Mini", category: "intelligence", priceCents: 39900, render: "ai-mini", sortOrder: 1, featured: true,
    tagline: "Een spraakassistent die niets doorvertelt.",
    description: "Vier microfoons, een geïntegreerde luidspreker en een NPU die spraak lokaal verwerkt. Orbit AI Mini luistert alleen voor jou.",
    tr: T(
      ["A voice assistant that keeps your secrets.", "Four microphones, an integrated speaker and an NPU that processes speech locally. Orbit AI Mini only listens for you."],
      ["Un assistant vocal qui garde vos secrets.", "Quatre microphones, un haut-parleur intégré et un NPU qui traite la voix en local. Orbit AI Mini n'écoute que pour vous."],
      ["Ein Sprachassistent, der nichts weitererzählt.", "Vier Mikrofone, ein integrierter Lautsprecher und eine NPU, die Sprache lokal verarbeitet. Orbit AI Mini hört nur für dich zu."],
    ),
    specs: specs([
      ["performance", [["processor", "~armSoc"], ["npu", "~integratedNpu"]]],
      ["memory", [["ram", "8 GB"], ["storage", "128 GB"]]],
      ["audio", [["mics", "~fourMics"], ["speaker", "~integratedSpeaker"]]],
      ["ai", [["features", "~voiceAssistant"]]],
    ]),
    ports: [],
    options: [...colors(), ...warrantyOptions.slice(0, 2)],
  },
  {
    slug: "orbit-ai-pro", sku: "OAI-PRO", name: "Orbit AI Pro", category: "intelligence", priceCents: 219900, render: "ai-pro", sortOrder: 2,
    tagline: "Je persoonlijke AI-werkplek.",
    description: "Een NPU tot 50 TOPS, 64 GB werkgeheugen en Wifi 7. Analyseer documenten en programmeer met een assistent die volledig lokaal draait.",
    tr: T(
      ["Your personal AI workstation.", "An NPU of up to 50 TOPS, 64 GB of memory and Wi-Fi 7. Analyse documents and write code with an assistant that runs entirely locally."],
      ["Votre poste de travail IA personnel.", "Un NPU jusqu'à 50 TOPS, 64 Go de mémoire et le Wi-Fi 7. Analysez des documents et programmez avec un assistant entièrement local."],
      ["Dein persönlicher KI-Arbeitsplatz.", "Eine NPU mit bis zu 50 TOPS, 64 GB Arbeitsspeicher und WLAN 7. Analysiere Dokumente und programmiere mit einem Assistenten, der vollständig lokal läuft."],
    ),
    specs: specs([
      ["performance", [["processor", "AMD Ryzen AI 9 HX 370"], ["npu", "50 TOPS"]]],
      ["memory", [["ram", "64 GB"], ["storage", "2 TB NVMe SSD"]]],
      ["connectivity", [["wireless", "Wifi 7"]]],
      ["ai", [["features", "~aiPro"]]],
    ]),
    ports: ["Wifi 7"],
    options: [
      { group: "MEMORY", name: "64 GB", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "2 TB NVMe SSD", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "4 TB NVMe SSD", priceDelta: 24000 },
      ...colors(),
      ...warrantyOptions,
    ],
  },
  {
    slug: "orbit-ai-ultra", sku: "OAI-ULTRA", name: "Orbit AI Ultra", category: "intelligence", priceCents: 1499900, render: "ai-ultra", sortOrder: 3, featured: true,
    tagline: "Taalmodellen en beeldgeneratie, op je bureau.",
    description: "Een RTX 5090 met 32 GB videogeheugen en 128 GB DDR5 voor grote lokale taalmodellen, AI-beeldgeneratie en geavanceerde programmeeragents.",
    tr: T(
      ["Language models and image generation, on your desk.", "An RTX 5090 with 32 GB of video memory and 128 GB DDR5 for large local language models, AI image generation and advanced coding agents."],
      ["Modèles de langage et génération d'images, sur votre bureau.", "Une RTX 5090 avec 32 Go de mémoire vidéo et 128 Go de DDR5 pour de grands modèles de langage locaux, la génération d'images et des agents de programmation avancés."],
      ["Sprachmodelle und Bildgenerierung, auf deinem Schreibtisch.", "Eine RTX 5090 mit 32 GB Videospeicher und 128 GB DDR5 für große lokale Sprachmodelle, KI-Bildgenerierung und fortschrittliche Programmieragenten."],
    ),
    specs: specs([
      ["performance", [["processor", "AMD Ryzen 9 9950X"]]],
      ["memory", [["ram", "128 GB DDR5"], ["storage", "4 TB NVMe SSD"]]],
      ["graphics", [["gpu", "NVIDIA GeForce RTX 5090"], ["vram", "32 GB"]]],
      ["connectivity", [["ethernet", "10 Gbit"]]],
      ["ai", [["features", "~aiUltra"]]],
    ]),
    ports: ["10 Gbit Ethernet"],
    options: [
      { group: "MEMORY", name: "128 GB DDR5", priceDelta: 0, isDefault: true },
      { group: "MEMORY", name: "192 GB DDR5", priceDelta: 49000 },
      { group: "STORAGE", name: "4 TB NVMe SSD", priceDelta: 0, isDefault: true },
      { group: "STORAGE", name: "8 TB NVMe SSD", priceDelta: 39000 },
      ...colors(),
      ...warrantyOptions,
    ],
  },
  {
    slug: "orbit-ai-enterprise", sku: "OAI-ENT", name: "Orbit AI Enterprise", category: "intelligence", priceCents: 6999900, priceFrom: true, render: "ai-enterprise", sortOrder: 4, layout: "enterprise", quoteOnly: true, status: "IN_DEVELOPMENT",
    tagline: "AI-infrastructuur voor je hele organisatie.",
    description: "Twee NVIDIA RTX PRO 6000 Blackwell-kaarten met samen 192 GB videogeheugen, 512 GB ECC-geheugen en 25 Gbit-netwerk. Op maat geconfigureerd en geleverd op offerte.",
    tr: T(
      ["AI infrastructure for your whole organisation.", "Two NVIDIA RTX PRO 6000 Blackwell cards with 192 GB of combined video memory, 512 GB ECC memory and 25 Gbit networking. Configured to order and supplied on quotation."],
      ["Une infrastructure IA pour toute votre organisation.", "Deux NVIDIA RTX PRO 6000 Blackwell totalisant 192 Go de mémoire vidéo, 512 Go de mémoire ECC et un réseau 25 Gbit. Configuré sur mesure et livré sur devis."],
      ["KI-Infrastruktur für deine gesamte Organisation.", "Zwei NVIDIA RTX PRO 6000 Blackwell mit zusammen 192 GB Videospeicher, 512 GB ECC-Speicher und 25-Gbit-Netzwerk. Individuell konfiguriert und auf Angebot geliefert."],
    ),
    specs: specs([
      ["performance", [["processor", "AMD Threadripper PRO"]]],
      ["memory", [["ram", "512 GB ECC"], ["storage", "16 TB NVMe SSD"]]],
      ["graphics", [["gpu", "2 × NVIDIA RTX PRO 6000 Blackwell"], ["vram", "192 GB"]]],
      ["connectivity", [["ethernet", "25 Gbit"]]],
      ["ai", [["features", "~aiEnt"], ["users", "~multiUser"]]],
      ["service", [["quote", "~customQuote"]]],
    ]),
    ports: ["25 Gbit Ethernet"],
    options: [],
  },
  // ───── Display ─────
  {
    slug: "orbit-display-one", sku: "ODS-ONE", name: "Orbit Display One", category: "display", priceCents: 59900, render: "display-one", sortOrder: 1,
    tagline: "Scherp 4K voor elke dag.",
    description: "27 inch 4K IPS op 120 Hz met USB-C tot 90 W. Eén kabel voor beeld, data en stroom.",
    tr: T(
      ["Crisp 4K for every day.", "27-inch 4K IPS at 120 Hz with up to 90 W USB-C. One cable for picture, data and power."],
      ["Une 4K nette au quotidien.", "27 pouces 4K IPS à 120 Hz avec USB-C jusqu'à 90 W. Un seul câble pour l'image, les données et l'alimentation."],
      ["Scharfes 4K für jeden Tag.", "27 Zoll 4K IPS mit 120 Hz und USB-C bis 90 W. Ein Kabel für Bild, Daten und Strom."],
    ),
    specs: specs([
      ["display", [["size", "27 inch"], ["panel", "4K IPS"], ["refresh", "120 Hz"], ["brightness", "500 nits"]]],
      ["connectivity", [["usbc", "90 W"]]],
      ["audio", [["speaker", "~speakers"]]],
    ]),
    ports: ["USB-C 90 W"],
    options: [...colors(), { group: "ACCESSORY", name: "VESA-adapter", priceDelta: 2900 }, ...warrantyOptions.slice(0, 2)],
  },
  {
    slug: "orbit-display-pro", sku: "ODS-PRO", name: "Orbit Display Pro", category: "display", priceCents: 129900, render: "display-pro", sortOrder: 2, featured: true,
    tagline: "OLED zoals het bedoeld is.",
    description: "32 inch 4K OLED op 240 Hz, 1.000 nits piekhelderheid en 99% DCI-P3. Met USB-C tot 100 W en een geïntegreerde USB-hub.",
    tr: T(
      ["OLED as it was meant to be.", "32-inch 4K OLED at 240 Hz, 1,000 nits peak brightness and 99% DCI-P3. With up to 100 W USB-C and an integrated USB hub."],
      ["L'OLED tel qu'il doit être.", "32 pouces 4K OLED à 240 Hz, 1 000 nits en crête et 99 % DCI-P3. Avec USB-C jusqu'à 100 W et un hub USB intégré."],
      ["OLED, wie es sein soll.", "32 Zoll 4K OLED mit 240 Hz, 1.000 Nits Spitzenhelligkeit und 99 % DCI-P3. Mit USB-C bis 100 W und integriertem USB-Hub."],
    ),
    specs: specs([
      ["display", [["size", "32 inch"], ["panel", "4K OLED"], ["refresh", "240 Hz"], ["brightness", "~peak1000"], ["gamut", "99% DCI-P3"]]],
      ["connectivity", [["usbc", "100 W"], ["ports", "~usbHub"]]],
    ]),
    ports: ["USB-C 100 W", "USB-hub"],
    options: [...colors(), { group: "ACCESSORY", name: "Monitorarm Orbit Arc", priceDelta: 19900 }, ...warrantyOptions.slice(0, 2)],
  },
  {
    slug: "orbit-display-ultra", sku: "ODS-ULTRA", name: "Orbit Display Ultra", category: "display", priceCents: 249900, render: "display-ultra", sortOrder: 3,
    tagline: "Twee schermen breed. Eén panorama.",
    description: "49 inch curved QD-OLED met 5120 × 1440 pixels, 240 Hz en 0,03 ms reactietijd. Met een geïntegreerde KVM-switch voor twee computers.",
    tr: T(
      ["Two screens wide. One panorama.", "49-inch curved QD-OLED with 5120 × 1440 pixels, 240 Hz and 0.03 ms response time. With an integrated KVM switch for two computers."],
      ["Large comme deux écrans. Un seul panorama.", "QD-OLED incurvé de 49 pouces, 5120 × 1440 pixels, 240 Hz et 0,03 ms de temps de réponse. Avec commutateur KVM intégré pour deux ordinateurs."],
      ["Zwei Bildschirme breit. Ein Panorama.", "49 Zoll gebogenes QD-OLED mit 5120 × 1440 Pixeln, 240 Hz und 0,03 ms Reaktionszeit. Mit integriertem KVM-Switch für zwei Computer."],
    ),
    specs: specs([
      ["display", [["size", "~curved49"], ["panel", "QD-OLED"], ["resolution", "5120 × 1440"], ["refresh", "240 Hz"], ["response", "0,03 ms"]]],
      ["connectivity", [["usbc", "100 W"], ["ports", "~kvm"]]],
    ]),
    ports: ["USB-C 100 W", "KVM"],
    options: [...colors(), ...warrantyOptions.slice(0, 2)],
  },
  {
    slug: "orbit-studio-display-x", sku: "ODS-X", name: "Orbit Studio Display X", category: "display", priceCents: 599900, render: "studio-display-x", sortOrder: 4, featured: true,
    tagline: "8K voor wie elke pixel ziet.",
    description: "32 inch 8K Mini-LED, 1.600 nits piek, hardwarematige kleurkalibratie en Thunderbolt 5, achter antireflecterend glas.",
    tr: T(
      ["8K for those who see every pixel.", "32-inch 8K Mini-LED, 1,600 nits peak, hardware colour calibration and Thunderbolt 5, behind anti-reflective glass."],
      ["La 8K pour ceux qui voient chaque pixel.", "32 pouces 8K Mini-LED, 1 600 nits en crête, calibrage matériel et Thunderbolt 5, derrière un verre antireflet."],
      ["8K für alle, die jedes Pixel sehen.", "32 Zoll 8K Mini-LED, 1.600 Nits Spitze, Hardware-Farbkalibrierung und Thunderbolt 5, hinter entspiegeltem Glas."],
    ),
    specs: specs([
      ["display", [["size", "32 inch"], ["panel", "8K Mini-LED"], ["refresh", "120 Hz"], ["brightness", "~peak1600"], ["calibration", "~hwCal"], ["glass", "~antiGlare"]]],
      ["connectivity", [["ports", "Thunderbolt 5"]]],
    ]),
    ports: ["Thunderbolt 5"],
    options: [{ group: "COLOR", name: "Zilver", swatch: "#C7CBD1", priceDelta: 0, isDefault: true }, { group: "ACCESSORY", name: "Kalibratiesensor Orbit True", priceDelta: 34900 }, ...warrantyOptions],
  },
];

// Compatibility relations (product slug → compatible product slugs)
export const compatibility = {
  "orbit-studio-extreme": ["orbit-studio-display-x", "orbit-display-pro", "orbit-display-ultra"],
  "orbit-ai-ultra": ["orbit-display-pro", "orbit-home-pro"],
  "orbit-home-pro": ["orbit-ai-mini", "orbit-home-mini"],
  "orbit-home-mini": ["orbit-ai-mini", "orbit-home-pro"],
  "orbit-home-ultra": ["orbit-ai-mini", "orbit-display-one"],
  "orbit-ai-mini": ["orbit-home-pro", "orbit-home-mini"],
  "orbit-ai-pro": ["orbit-display-pro", "orbit-home-pro"],
  "orbit-display-one": ["orbit-home-mini", "orbit-ai-pro"],
  "orbit-display-pro": ["orbit-studio-extreme", "orbit-ai-ultra"],
  "orbit-display-ultra": ["orbit-studio-extreme", "orbit-ai-pro"],
  "orbit-studio-display-x": ["orbit-studio-extreme"],
};

export const countries = [
  { code: "BE", name: "België", vatRate: 21, shippingCents: 0, freeShippingFromCents: null, sortOrder: 1 },
  { code: "NL", name: "Nederland", vatRate: 21, shippingCents: 1500, freeShippingFromCents: 100000, sortOrder: 2 },
  { code: "LU", name: "Luxemburg", vatRate: 17, shippingCents: 1500, freeShippingFromCents: 100000, sortOrder: 3 },
  { code: "FR", name: "Frankrijk", vatRate: 20, shippingCents: 2500, freeShippingFromCents: 150000, sortOrder: 4 },
  { code: "DE", name: "Duitsland", vatRate: 19, shippingCents: 2500, freeShippingFromCents: 150000, sortOrder: 5 },
];

export const faqs = [
  { topic: "general", q: "Wanneer zijn Orbit-producten beschikbaar?", a: "Alle Orbit-producten zijn momenteel productconcepten in ontwikkeling. Registreer je interesse op een productpagina, dan laten we je weten wanneer pre-orders openen.",
    tr: T(["When will Orbit products be available?", "All Orbit products are currently product concepts in development. Register your interest on a product page and we'll let you know when pre-orders open."], ["Quand les produits Orbit seront-ils disponibles ?", "Tous les produits Orbit sont actuellement des concepts en développement. Inscrivez-vous sur une page produit et nous vous préviendrons à l'ouverture des précommandes."], ["Wann sind Orbit-Produkte erhältlich?", "Alle Orbit-Produkte sind derzeit Produktkonzepte in Entwicklung. Melde dein Interesse auf einer Produktseite an, dann informieren wir dich, sobald Vorbestellungen möglich sind."]) },
  { topic: "general", q: "Zijn de prijzen definitief?", a: "Nee. Prijzen en specificaties zijn indicatief tot ze technisch en commercieel gevalideerd zijn. De prijs bij bestelling is de prijs die op dat moment in de Store staat.",
    tr: T(["Are the prices final?", "No. Prices and specifications are indicative until they have been technically and commercially validated. The price at checkout is the one shown in the Store at that moment."], ["Les prix sont-ils définitifs ?", "Non. Les prix et spécifications sont indicatifs jusqu'à leur validation technique et commerciale. Le prix appliqué est celui affiché dans le Store au moment de la commande."], ["Sind die Preise endgültig?", "Nein. Preise und Spezifikationen sind Richtwerte, bis sie technisch und kommerziell validiert sind. Es gilt der Preis, der zum Zeitpunkt der Bestellung im Store angezeigt wird."]) },
  { topic: "privacy", q: "Moet ik de Orbit-cloud gebruiken?", a: "Nee. Orbit-apparaten zijn ontworpen om lokaal te werken. Verbindingen op afstand zijn optioneel en versleuteld.",
    tr: T(["Do I have to use the Orbit cloud?", "No. Orbit devices are designed to work locally. Remote connections are optional and encrypted."], ["Dois-je utiliser le cloud Orbit ?", "Non. Les appareils Orbit sont conçus pour fonctionner en local. Les connexions à distance sont facultatives et chiffrées."], ["Muss ich die Orbit-Cloud nutzen?", "Nein. Orbit-Geräte sind für den lokalen Betrieb konzipiert. Fernverbindungen sind optional und verschlüsselt."]) },
  { topic: "ai", q: "Kan ik mijn eigen AI-server koppelen?", a: "Ja. Orbit Intelligence is ontworpen om te verbinden met een eigen Ollama-server of een andere compatibele AI-backend. Een betaalde AI-dienst is niet nodig.",
    tr: T(["Can I connect my own AI server?", "Yes. Orbit Intelligence is designed to connect to your own Ollama server or another compatible AI backend. No paid AI service is required."], ["Puis-je connecter mon propre serveur d'IA ?", "Oui. Orbit Intelligence est conçu pour se connecter à votre propre serveur Ollama ou à un autre backend compatible. Aucun service d'IA payant n'est requis."], ["Kann ich meinen eigenen KI-Server anbinden?", "Ja. Orbit Intelligence ist für die Verbindung mit deinem eigenen Ollama-Server oder einem anderen kompatiblen KI-Backend ausgelegt. Ein kostenpflichtiger KI-Dienst ist nicht nötig."]) },
  { topic: "order", q: "Welke betaalmethoden worden ondersteund?", a: "De webshop is voorbereid op Stripe en Mollie. Online betalen wordt geactiveerd zodra de verkoop start. Orbit slaat nooit kaartgegevens op.",
    tr: T(["Which payment methods are supported?", "The store is prepared for Stripe and Mollie. Online payment will be activated once sales start. Orbit never stores card details."], ["Quels moyens de paiement sont acceptés ?", "La boutique est préparée pour Stripe et Mollie. Le paiement en ligne sera activé au lancement des ventes. Orbit ne conserve jamais de données de carte."], ["Welche Zahlungsarten werden unterstützt?", "Der Store ist für Stripe und Mollie vorbereitet. Die Online-Zahlung wird mit Verkaufsstart aktiviert. Orbit speichert niemals Kartendaten."]) },
];

export const articles = [
  { slug: "welkom-bij-orbit", type: "NEWS", title: "Orbit stelt zijn eerste productconcepten voor", excerpt: "Home servers, werkstations, lokale AI en displays: een eerste blik op het Orbit-ecosysteem.",
    body: "Vandaag tonen we de eerste productconcepten van Orbit: de Home Server-lijn, Orbit Studio, Orbit Intelligence en Orbit Display.\n\nAlle producten zijn nog in ontwikkeling. Prijzen en specificaties zijn indicatief. Via de productpagina's kan je je interesse registreren, zodat je als eerste hoort wanneer pre-orders openen.",
    tr: { en: { title: "Orbit unveils its first product concepts", excerpt: "Home servers, workstations, local AI and displays: a first look at the Orbit ecosystem.", body: "Today we're showing Orbit's first product concepts: the Home Server line, Orbit Studio, Orbit Intelligence and Orbit Display.\n\nAll products are still in development. Prices and specifications are indicative. You can register your interest on the product pages to be the first to hear when pre-orders open." },
      fr: { title: "Orbit présente ses premiers concepts de produits", excerpt: "Serveurs domestiques, stations de travail, IA locale et écrans : un premier aperçu de l'écosystème Orbit.", body: "Nous présentons aujourd'hui les premiers concepts d'Orbit : la gamme Home Server, Orbit Studio, Orbit Intelligence et Orbit Display.\n\nTous les produits sont encore en développement. Les prix et spécifications sont indicatifs. Inscrivez-vous sur les pages produits pour être informé en premier de l'ouverture des précommandes." },
      de: { title: "Orbit stellt seine ersten Produktkonzepte vor", excerpt: "Home-Server, Workstations, lokale KI und Displays: ein erster Blick auf das Orbit-Ökosystem.", body: "Heute zeigen wir die ersten Produktkonzepte von Orbit: die Home-Server-Linie, Orbit Studio, Orbit Intelligence und Orbit Display.\n\nAlle Produkte befinden sich noch in Entwicklung. Preise und Spezifikationen sind Richtwerte. Auf den Produktseiten kannst du dein Interesse anmelden und erfährst als Erste:r, wann Vorbestellungen starten." } } },
  { slug: "orbit-os-preview", type: "ANNOUNCEMENT", title: "Orbit OS: probeer de webdemo", excerpt: "Ontdek het geplande ontwerp van Orbit OS in een interactieve demonstratie met fictieve gegevens.",
    body: "De webdemo van Orbit OS toont hoe het dashboard, bestandsbeheer, systeembewaking en Orbit Intelligence eruit zullen zien. Alle gegevens in de demo zijn fictief.",
    tr: { en: { title: "Orbit OS: try the web demo", excerpt: "Explore the planned design of Orbit OS in an interactive demonstration with fictional data.", body: "The Orbit OS web demo shows what the dashboard, file management, system monitoring and Orbit Intelligence will look like. All data in the demo is fictional." },
      fr: { title: "Orbit OS : essayez la démo web", excerpt: "Découvrez le design prévu d'Orbit OS dans une démonstration interactive aux données fictives.", body: "La démo web d'Orbit OS montre à quoi ressembleront le tableau de bord, la gestion des fichiers, la surveillance du système et Orbit Intelligence. Toutes les données de la démo sont fictives." },
      de: { title: "Orbit OS: teste die Web-Demo", excerpt: "Entdecke das geplante Design von Orbit OS in einer interaktiven Demonstration mit fiktiven Daten.", body: "Die Web-Demo von Orbit OS zeigt, wie Dashboard, Dateiverwaltung, Systemüberwachung und Orbit Intelligence aussehen werden. Alle Daten in der Demo sind fiktiv." } } },
  { slug: "wat-is-een-home-server", type: "KB", title: "Wat is een home server?", excerpt: "Uitleg over wat een home server doet en waarom je je gegevens lokaal bewaart.",
    body: "Een home server is een compacte computer die altijd aan staat en diensten levert aan je hele huishouden: bestandsopslag, fotobibliotheek, back-ups en media.\n\n## Waarom lokaal?\n\n- Je gegevens staan op hardware die je zelf bezit.\n- Geen maandelijkse opslagkosten.\n- Snelle toegang binnen je eigen netwerk.",
    tr: { en: { title: "What is a home server?", excerpt: "An explanation of what a home server does and why you keep your data locally.", body: "A home server is a compact, always-on computer that provides services to your whole household: file storage, a photo library, backups and media.\n\n## Why local?\n\n- Your data lives on hardware you own.\n- No monthly storage fees.\n- Fast access within your own network." },
      fr: { title: "Qu'est-ce qu'un serveur domestique ?", excerpt: "Ce que fait un serveur domestique et pourquoi garder vos données en local.", body: "Un serveur domestique est un ordinateur compact toujours allumé qui fournit des services à tout le foyer : stockage de fichiers, photothèque, sauvegardes et médias.\n\n## Pourquoi en local ?\n\n- Vos données résident sur du matériel qui vous appartient.\n- Aucun frais de stockage mensuel.\n- Un accès rapide au sein de votre propre réseau." },
      de: { title: "Was ist ein Home-Server?", excerpt: "Was ein Home-Server macht und warum du deine Daten lokal speicherst.", body: "Ein Home-Server ist ein kompakter, ständig laufender Computer, der Dienste für deinen ganzen Haushalt bereitstellt: Dateispeicher, Fotobibliothek, Backups und Medien.\n\n## Warum lokal?\n\n- Deine Daten liegen auf Hardware, die dir gehört.\n- Keine monatlichen Speicherkosten.\n- Schneller Zugriff im eigenen Netzwerk." } } },
  { slug: "account-beveiligen", type: "KB", title: "Je Orbit Account beveiligen met tweestapsverificatie", excerpt: "Zo activeer je tweestapsverificatie met een authenticator-app.",
    body: "1. Ga naar Account → Beveiliging.\n2. Kies Tweestapsverificatie activeren.\n3. Scan de QR-code met een authenticator-app.\n4. Voer de 6-cijferige code in om te bevestigen.\n5. Bewaar je herstelcodes op een veilige plaats.",
    tr: { en: { title: "Secure your Orbit Account with two-step verification", excerpt: "How to enable two-step verification with an authenticator app.", body: "1. Go to Account → Security.\n2. Choose Enable two-step verification.\n3. Scan the QR code with an authenticator app.\n4. Enter the 6-digit code to confirm.\n5. Store your recovery codes somewhere safe." },
      fr: { title: "Sécuriser votre compte Orbit avec la vérification en deux étapes", excerpt: "Comment activer la vérification en deux étapes avec une application d'authentification.", body: "1. Allez dans Compte → Sécurité.\n2. Choisissez Activer la vérification en deux étapes.\n3. Scannez le code QR avec une application d'authentification.\n4. Saisissez le code à 6 chiffres pour confirmer.\n5. Conservez vos codes de récupération en lieu sûr." },
      de: { title: "Dein Orbit-Konto mit Zwei-Faktor-Authentifizierung schützen", excerpt: "So aktivierst du die Zwei-Faktor-Authentifizierung mit einer Authenticator-App.", body: "1. Gehe zu Konto → Sicherheit.\n2. Wähle Zwei-Faktor-Authentifizierung aktivieren.\n3. Scanne den QR-Code mit einer Authenticator-App.\n4. Gib den 6-stelligen Code zur Bestätigung ein.\n5. Bewahre deine Wiederherstellungscodes sicher auf." } } },
];

const M = (k) => `{{business.${k}}}`;
const DRAFT = "> Sjabloon — laat deze tekst juridisch controleren vóór de commerciële lancering.\n\n";

export const legalPages = [
  { slug: "algemene-voorwaarden", title: "Algemene voorwaarden", body: `${DRAFT}## 1. Identiteit van de verkoper\n\n${M("name")} ${M("legalForm")}, ${M("street")}, ${M("postalCode")} ${M("city")}, ${M("country")}.\nOndernemingsnummer: ${M("enterpriseNumber")}. Btw-nummer: ${M("vatNumber")}. E-mail: ${M("email")}.\n\n## 2. Toepassingsgebied\n\nDeze voorwaarden zijn van toepassing op alle bestellingen via de Orbit-webshop.\n\n## 3. Producten en prijzen\n\nProducten met de status ‘In ontwikkeling’, ‘Binnenkort beschikbaar’ of ‘Beschikbaar voor interesselijst’ zijn niet bestelbaar. Prijzen worden weergegeven inclusief btw van het gekozen leveringsland.\n\n## 4. Bestelling en betaling\n\n[[IN TE VULLEN: betaalmethoden en betaaltermijn]]\n\n## 5. Levering\n\nZie de verzendvoorwaarden.\n\n## 6. Herroepingsrecht\n\nConsumenten hebben een herroepingsrecht van 14 dagen. Zie de pagina Herroepingsrecht.\n\n## 7. Garantie\n\nZie het garantiebeleid.\n\n## 8. Toepasselijk recht\n\n[[IN TE VULLEN: toepasselijk recht en bevoegde rechtbank]]` },
  { slug: "privacyverklaring", title: "Privacyverklaring", body: `${DRAFT}## Verwerkingsverantwoordelijke\n\n${M("name")}, ${M("street")}, ${M("postalCode")} ${M("city")}. Contact: ${M("email")}.\n\n## Welke gegevens verwerken we?\n\n- Accountgegevens: naam, e-mailadres, wachtwoord (versleuteld opgeslagen).\n- Bestelgegevens: adressen, bestellingen, facturen.\n- Supportgegevens: tickets en berichten.\n- Technische gegevens: sessies en gepseudonimiseerde IP-adressen in beveiligingslogboeken.\n\nWe gebruiken geen tracking- of advertentiecookies en verkopen geen gegevens.\n\n## Betalingen\n\nBetalingen verlopen via een externe betaalpartner. Orbit verwerkt of bewaart nooit kaartgegevens.\n\n## Je rechten\n\nJe kan je gegevens inzien, exporteren, corrigeren en de verwijdering aanvragen via je Orbit Account. Je kan ook een klacht indienen bij de bevoegde toezichthouder.\n\n## Bewaartermijnen\n\n[[IN TE VULLEN: bewaartermijnen per categorie, inclusief wettelijke bewaartermijn voor facturen]]` },
  { slug: "cookiebeleid", title: "Cookiebeleid", body: `${DRAFT}Orbit gebruikt uitsluitend functionele cookies die nodig zijn om de website te laten werken:\n\n- **orbit_session** — houdt je aangemeld (beveiligd, HttpOnly).\n- **orbit_cart** — onthoudt je winkelmandje.\n- **orbit_locale** en **orbit_country** — onthouden je taal en land.\n\nDaarnaast bewaart je browser lokaal je thema-, favorieten- en vergelijkingskeuze. We gebruiken geen analyse-, tracking- of advertentiecookies. Bezoekersstatistieken worden anoniem en zonder cookies geteld.` },
  { slug: "retourbeleid", title: "Retourbeleid", body: `${DRAFT}Je kan een retour aanvragen via je Orbit Account onder Bestellingen.\n\n- Retourtermijn: 14 dagen na levering (herroepingsrecht voor consumenten).\n- Retouradres: ${M("street")}, ${M("postalCode")} ${M("city")}, ${M("country")}.\n- Kosten van terugzending: [[IN TE VULLEN]]\n- Terugbetaling binnen 14 dagen na ontvangst van de herroeping, via dezelfde betaalmethode.` },
  { slug: "garantiebeleid", title: "Garantiebeleid", body: `${DRAFT}Consumenten genieten de wettelijke garantie van minstens 2 jaar op gebreken die bestaan bij levering.\n\n## Orbit Care\n\nOptionele verlengde garantie: [[IN TE VULLEN: voorwaarden Orbit Care]]\n\n## Garantie aanvragen\n\nOpen een supportticket met je serienummer via Orbit Support.` },
  { slug: "verzendvoorwaarden", title: "Verzendvoorwaarden", body: `${DRAFT}## Leveringslanden\n\nWe leveren in de landen die bij de checkout beschikbaar zijn. Verzendkosten worden per land berekend en vóór de bestelling getoond.\n\n## Levertermijn\n\n[[IN TE VULLEN: levertermijnen per land en vervoerder]]\n\n## Pre-orders\n\nBij pre-orders vermelden we de verwachte leverdatum op de productpagina.` },
  { slug: "contact", title: "Contactgegevens", body: `${DRAFT}- Bedrijf: ${M("name")}\n- Adres: ${M("street")}, ${M("postalCode")} ${M("city")}, ${M("country")}\n- E-mail: ${M("email")}\n- Telefoon: ${M("phone")}\n\nGebruik voor productvragen bij voorkeur het [supportcentrum](/support).` },
  { slug: "bedrijfsgegevens", title: "Bedrijfsgegevens", body: `${DRAFT}- Naam: ${M("name")}\n- Rechtsvorm: ${M("legalForm")}\n- Maatschappelijke zetel: ${M("street")}, ${M("postalCode")} ${M("city")}, ${M("country")}\n- Ondernemingsnummer: ${M("enterpriseNumber")}\n- Btw-nummer: ${M("vatNumber")}\n- Rechtspersonenregister: ${M("court")}\n- IBAN: ${M("iban")}` },
  { slug: "herroepingsrecht", title: "Herroepingsrecht", body: `${DRAFT}Als consument heb je het recht om binnen 14 dagen zonder opgave van redenen de overeenkomst te herroepen.\n\nDe herroepingstermijn verstrijkt 14 dagen na de dag waarop jij, of een door jou aangewezen derde, het goed fysiek in bezit krijgt.\n\nOm je herroepingsrecht uit te oefenen, meld je dit via je Orbit Account of per e-mail aan ${M("email")}.\n\n[[IN TE VULLEN: modelformulier voor herroeping en uitzonderingen (bijv. op maat geconfigureerde producten)]]` },
  { slug: "productveiligheid", title: "Productveiligheidsinformatie", body: `${DRAFT}Orbit-producten zijn momenteel concepten en nog niet op de markt gebracht.\n\nVóór de verkoop moeten per product de verplichte conformiteitsbeoordelingen, markeringen en veiligheidsinformatie worden toegevoegd.\n\n- Fabrikant / verantwoordelijke marktdeelnemer: ${M("name")}, ${M("street")}, ${M("postalCode")} ${M("city")}\n- Contact voor veiligheidsvragen: ${M("email")}\n\n[[IN TE VULLEN: conformiteitsverklaringen en veiligheidsinstructies per product]]` },
];

export const content = {
  "home.hero": {
    nl: { title: "Orbit.", subtitle: "Everything comes together.", body: "Hardware, software en lokale AI, ontworpen als één geheel. Jouw gegevens blijven waar ze horen: bij jou." },
    en: { title: "Orbit.", subtitle: "Everything comes together.", body: "Hardware, software and local AI, designed as one. Your data stays where it belongs: with you." },
    fr: { title: "Orbit.", subtitle: "Everything comes together.", body: "Matériel, logiciel et IA locale, conçus comme un tout. Vos données restent là où elles doivent être : chez vous." },
    de: { title: "Orbit.", subtitle: "Everything comes together.", body: "Hardware, Software und lokale KI, als Einheit gestaltet. Deine Daten bleiben, wo sie hingehören: bei dir." },
  },
  "home.banner": { nl: { enabled: true, text: "Alle Orbit-producten zijn productconcepten in ontwikkeling.", link: "/news/welkom-bij-orbit", linkText: "Lees de aankondiging" },
    en: { text: "All Orbit products are product concepts in development.", linkText: "Read the announcement" },
    fr: { text: "Tous les produits Orbit sont des concepts en développement.", linkText: "Lire l'annonce" },
    de: { text: "Alle Orbit-Produkte sind Produktkonzepte in Entwicklung.", linkText: "Zur Ankündigung" } },
  "home.sections": {
    nl: { homeServerBody: "Bestanden, foto's en back-ups van het hele gezin, veilig op je eigen hardware.", studioBody: "Een werkstation zonder compromissen voor 3D, film, AI en simulatie.", intelligenceBody: "Krachtige AI die lokaal draait. Je vragen verlaten je netwerk niet.", displayBody: "Van scherp 4K tot 8K Mini-LED met hardwarematige kalibratie.", osBody: "Eén besturingssysteem voor al je Orbit-apparaten." },
    en: { homeServerBody: "The whole family's files, photos and backups, safe on your own hardware.", studioBody: "An uncompromising workstation for 3D, film, AI and simulation.", intelligenceBody: "Powerful AI that runs locally. Your questions never leave your network.", displayBody: "From crisp 4K to 8K Mini-LED with hardware calibration.", osBody: "One operating system for all your Orbit devices." },
    fr: { homeServerBody: "Les fichiers, photos et sauvegardes de toute la famille, en sécurité sur votre propre matériel.", studioBody: "Une station de travail sans compromis pour la 3D, le cinéma, l'IA et la simulation.", intelligenceBody: "Une IA puissante qui tourne en local. Vos questions ne quittent pas votre réseau.", displayBody: "De la 4K nette à la 8K Mini-LED avec calibrage matériel.", osBody: "Un seul système d'exploitation pour tous vos appareils Orbit." },
    de: { homeServerBody: "Dateien, Fotos und Backups der ganzen Familie, sicher auf deiner eigenen Hardware.", studioBody: "Eine kompromisslose Workstation für 3D, Film, KI und Simulation.", intelligenceBody: "Leistungsstarke KI, die lokal läuft. Deine Fragen verlassen dein Netzwerk nicht.", displayBody: "Von scharfem 4K bis 8K Mini-LED mit Hardware-Kalibrierung.", osBody: "Ein Betriebssystem für alle deine Orbit-Geräte." },
  },
  "footer": {
    nl: { tagline: "Premium Technology.", note: "Alle producten zijn productconcepten. Prijzen en specificaties zijn indicatief." },
    en: { tagline: "Premium Technology.", note: "All products are product concepts. Prices and specifications are indicative." },
    fr: { tagline: "Premium Technology.", note: "Tous les produits sont des concepts. Les prix et spécifications sont indicatifs." },
    de: { tagline: "Premium Technology.", note: "Alle Produkte sind Produktkonzepte. Preise und Spezifikationen sind Richtwerte." },
  },
  // Navigation items (labels come from the dictionary unless overridden). Admins can reorder/hide.
  "nav.items": { items: [
    { key: "homeServer", href: "/home-server", category: "home-server", visible: true },
    { key: "studio", href: "/studio", category: "studio", visible: true },
    { key: "intelligence", href: "/intelligence", category: "intelligence", visible: true },
    { key: "display", href: "/display", category: "display", visible: true },
    { key: "os", href: "/os", visible: true },
    { key: "ecosystem", href: "/ecosystem", visible: true },
    { key: "store", href: "/store", visible: true },
    { key: "support", href: "/support", visible: true },
  ] },
};
