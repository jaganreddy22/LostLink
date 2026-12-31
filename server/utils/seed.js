require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Notification = require('../models/Notification');

const SEED_ASSETS_DIR = path.join(__dirname, '..', 'uploads', 'seed');

const createSvgThumbnail = (filename, { bg1, bg2, accent, label, subtitle, iconPath }) => {
  if (!fs.existsSync(SEED_ASSETS_DIR)) {
    fs.mkdirSync(SEED_ASSETS_DIR, { recursive: true });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="420" fill="url(#g)"/>
  <circle cx="540" cy="80" r="120" fill="${accent}" opacity="0.14"/>
  <circle cx="90" cy="360" r="140" fill="${accent}" opacity="0.1"/>
  <rect x="235" y="95" width="170" height="170" rx="34" fill="#ffffff" fill-opacity="0.88"/>
  <g transform="translate(272, 132)" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    ${iconPath}
  </g>
  <text x="320" y="318" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" font-weight="700" fill="#0f172a">${label}</text>
  <text x="320" y="352" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="14" font-weight="500" fill="#475569">${subtitle}</text>
  <text x="320" y="392" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="11" letter-spacing="1.5" fill="#64748b">LOSTLINK DEMO REPORT</text>
</svg>`;
  fs.writeFileSync(path.join(SEED_ASSETS_DIR, filename), svg, 'utf8');
  return `/uploads/seed/${filename}`;
};

const daysAgo = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(12, 0, 0, 0);
  return d;
};

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing demo/collection records...');
  await Promise.all([
    Notification.deleteMany({}),
    Claim.deleteMany({}),
    Item.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Generating local demo thumbnail assets...');
  const thumbs = {
    iphone: createSvgThumbnail('iphone.svg', {
      bg1: '#e0f2fe', bg2: '#f0fdfa', accent: '#0f766e',
      label: 'Smartphone', subtitle: 'Black iPhone 14 · Cracked edge protector',
      iconPath: '<rect x="24" y="6" width="48" height="84" rx="8"/><line x1="40" y1="78" x2="56" y2="78"/>',
    }),
    wallet: createSvgThumbnail('wallet.svg', {
      bg1: '#fef3c7', bg2: '#fffbeb', accent: '#b45309',
      label: 'Leather Wallet', subtitle: 'Brown bifold · Campus ID inside',
      iconPath: '<rect x="8" y="20" width="80" height="56" rx="8"/><path d="M58 40h30v16H58a8 8 0 0 1 0-16z"/>',
    }),
    backpack: createSvgThumbnail('backpack.svg', {
      bg1: '#e2e8f0', bg2: '#f1f5f9', accent: '#334155',
      label: 'Laptop Backpack', subtitle: 'Navy blue · 15-inch compartment',
      iconPath: '<path d="M24 30a24 24 0 0 1 48 0v50a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8V30z"/><path d="M36 26v-8a12 12 0 0 1 24 0v8"/><rect x="34" y="50" width="28" height="24" rx="4"/>',
    }),
    earbuds: createSvgThumbnail('earbuds.svg', {
      bg1: '#f0fdf4', bg2: '#ecfeff', accent: '#0d9488',
      label: 'Wireless Earbuds', subtitle: 'White charging case · Bluetooth',
      iconPath: '<rect x="18" y="18" width="60" height="58" rx="18"/><line x1="18" y1="42" x2="78" y2="42"/><circle cx="48" cy="56" r="4"/>',
    }),
    keys: createSvgThumbnail('keys.svg', {
      bg1: '#fff7ed', bg2: '#fef2f2', accent: '#c2410c',
      label: 'Key Bunch', subtitle: 'Silver keys with red tag',
      iconPath: '<circle cx="32" cy="40" r="18"/><line x1="46" y1="52" x2="82" y2="82"/><line x1="66" y1="68" x2="74" y2="60"/><line x1="76" y1="76" x2="84" y2="68"/>',
    }),
    watch: createSvgThumbnail('watch.svg', {
      bg1: '#eff6ff', bg2: '#f8fafc', accent: '#1d4ed8',
      label: 'Analog Wristwatch', subtitle: 'Silver strap · Navy dial',
      iconPath: '<rect x="34" y="6" width="28" height="18" rx="4"/><rect x="34" y="72" width="28" height="18" rx="4"/><circle cx="48" cy="48" r="26"/><polyline points="48,34 48,48 58,54"/>',
    }),
    idcard: createSvgThumbnail('idcard.svg', {
      bg1: '#f5f3ff', bg2: '#eff6ff', accent: '#4f46e5',
      label: 'Student ID Card', subtitle: 'University card with blue lanyard',
      iconPath: '<rect x="8" y="20" width="80" height="56" rx="8"/><circle cx="32" cy="46" r="10"/><line x1="50" y1="38" x2="76" y2="38"/><line x1="50" y1="52" x2="70" y2="52"/>',
    }),
    book: createSvgThumbnail('book.svg', {
      bg1: '#ecfdf5', bg2: '#f8fafc', accent: '#047857',
      label: 'Engineering Textbook', subtitle: 'Spiral notes & hardcover',
      iconPath: '<path d="M16 14h52a8 8 0 0 1 8 8v56H24a8 8 0 0 0-8 8V14z"/><path d="M16 80a8 8 0 0 1 8-8h52"/>',
    }),
    bottle: createSvgThumbnail('bottle.svg', {
      bg1: '#e0f2fe', bg2: '#f0f9ff', accent: '#0369a1',
      label: 'Insulated Bottle', subtitle: 'Matte teal stainless steel flask',
      iconPath: '<rect x="36" y="8" width="24" height="12" rx="3"/><path d="M32 24h32l4 14v42a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V38l4-14z"/>',
    }),
  };

  console.log('Creating demo users...');
  const [admin, aarav, priya, rohan] = await User.create([
    {
      name: 'LostLink Admin',
      email: 'admin@lostlink.demo',
      password: 'Password123!',
      role: 'admin',
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav@lostlink.demo',
      password: 'Password123!',
      role: 'user',
    },
    {
      name: 'Priya Nair',
      email: 'priya@lostlink.demo',
      password: 'Password123!',
      role: 'user',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan@lostlink.demo',
      password: 'Password123!',
      role: 'user',
    },
  ]);

  console.log('Creating demo lost & found items (with realistic match pairs)...');
  const items = await Item.create([
    // Strong Match Pair #1: Black iPhone 14 at Central Library
    {
      title: 'Black iPhone 14 Smartphone',
      description: 'Lost my black iPhone 14 with a matte silicone case and a small crack near the top right corner of the screen protector near the Central Library reading hall.',
      category: 'Electronics',
      type: 'lost',
      location: 'Central Library, 2nd Floor Reading Hall',
      date: daysAgo(2),
      image: thumbs.iphone,
      identifyingFeatures: 'Wallpaper is a mountain sunrise photo; engraved initials AS on the silicone case interior.',
      status: 'active',
      reportedBy: aarav._id,
      isDemo: true,
    },
    {
      title: 'Black iPhone 14 Found in Library',
      description: 'Found a black iPhone 14 wearing a matte dark silicone case with a slight crack at the corner of the screen protector on a study desk inside the Central Library.',
      category: 'Electronics',
      type: 'found',
      location: 'Central Library Reading Hall',
      date: daysAgo(1),
      image: thumbs.iphone,
      identifyingFeatures: 'Handed over to reception desk; owner must describe wallpaper or unlock device.',
      status: 'active',
      reportedBy: priya._id,
      isDemo: true,
    },

    // Strong Match Pair #2: Brown Leather Wallet at Railway Station
    {
      title: 'Brown Leather Bifold Wallet',
      description: 'Misplaced a dark brown leather bifold wallet containing transit metro card, college library card, and emergency cash near Platform 2 ticket counter.',
      category: 'Wallets & IDs',
      type: 'lost',
      location: 'City Railway Station, Platform 2',
      date: daysAgo(4),
      image: thumbs.wallet,
      identifyingFeatures: 'Contains a blue metro pass ending in 4419 and a faded polaroid photo inside the hidden sleeve.',
      status: 'active',
      reportedBy: rohan._id,
      isDemo: true,
    },
    {
      title: 'Brown Leather Wallet near Platform 2',
      description: 'Found a brown leather bifold wallet beside the bench near Platform 2 ticket counter at City Railway Station. Contains transit card and ID cards.',
      category: 'Wallets & IDs',
      type: 'found',
      location: 'City Railway Station Platform 2',
      date: daysAgo(4),
      image: thumbs.wallet,
      identifyingFeatures: 'Kept safe with station lost-and-found; claimant should mention card details inside.',
      status: 'active',
      reportedBy: aarav._id,
      isDemo: true,
    },

    // Possible Match Pair #3: Navy Laptop Backpack
    {
      title: 'Navy Blue Laptop Backpack',
      description: 'Left a navy blue Wildcraft laptop backpack containing two spiral notebooks, a black charger pouch, and a steel water bottle at the main cafeteria.',
      category: 'Bags & Luggage',
      type: 'lost',
      location: 'Main Campus Cafeteria',
      date: daysAgo(6),
      image: thumbs.backpack,
      identifyingFeatures: 'Small brass zipper pull replaced with a yellow thread loop on the front pocket.',
      status: 'active',
      reportedBy: priya._id,
      isDemo: true,
    },
    {
      title: 'Dark Blue Backpack with Notebooks',
      description: 'Picked up a dark blue backpack left under a corner table near the food court area. Has notebooks and a black pouch inside.',
      category: 'Bags & Luggage',
      type: 'found',
      location: 'Campus Food Court',
      date: daysAgo(3),
      image: thumbs.backpack,
      identifyingFeatures: 'Will verify notebook subject names and zipper mark.',
      status: 'active',
      reportedBy: rohan._id,
      isDemo: true,
    },

    // Wireless Earbuds
    {
      title: 'White Wireless Earbuds Case',
      description: 'Dropped my white Bluetooth earbuds charging case while rushing to catch the evening shuttle outside Block C gate.',
      category: 'Electronics',
      type: 'lost',
      location: 'Block C Shuttle Stop',
      date: daysAgo(3),
      image: thumbs.earbuds,
      identifyingFeatures: 'Small scratch on the back hinge and a tiny sticker dot on the bottom.',
      status: 'active',
      reportedBy: rohan._id,
      isDemo: true,
    },
    {
      title: 'White Earbuds Case near Metro Bus Bay',
      description: 'Found a white wireless earbuds case near the shuttle bus waiting bay. Left earbud missing, right earbud charged.',
      category: 'Electronics',
      type: 'found',
      location: 'North Gate Bus Bay',
      date: daysAgo(2),
      image: thumbs.earbuds,
      identifyingFeatures: 'Device Bluetooth name will be asked during claim review.',
      status: 'active',
      reportedBy: priya._id,
      isDemo: true,
    },

    // Key Bunch (Active Claim Demo)
    {
      title: 'Honda Scooter Keys with Red Tag',
      description: 'Lost a bunch of three silver house keys and a Honda scooter key attached to a red leather keychain near the Shopping Mall basement parking.',
      category: 'Keys',
      type: 'found',
      location: 'Orion Mall, Basement Parking B1',
      date: daysAgo(5),
      image: thumbs.keys,
      identifyingFeatures: 'Keychain has a stamped shop logo on the reverse side.',
      status: 'claimed',
      reportedBy: aarav._id,
      isDemo: true,
    },
    {
      title: 'Silver Key Bunch with Red Keychain',
      description: 'Dropped my scooter and apartment keys attached to a red leather tag near Orion Mall basement parking ramp.',
      category: 'Keys',
      type: 'lost',
      location: 'Orion Mall Basement B1',
      date: daysAgo(5),
      image: thumbs.keys,
      identifyingFeatures: 'Three brass/silver keys plus black scooter key with rubber grip.',
      status: 'active',
      reportedBy: rohan._id,
      isDemo: true,
    },

    // Already Recovered Success Story
    {
      title: 'Silver Analog Wristwatch',
      description: 'Found a stainless steel analog wristwatch with a deep navy blue dial near the indoor badminton court locker benches.',
      category: 'Jewelry & Watches',
      type: 'found',
      location: 'Sports Complex Locker Area',
      date: daysAgo(12),
      image: thumbs.watch,
      identifyingFeatures: 'Serial number engraved on backplate ending in 82K.',
      status: 'recovered',
      reportedBy: priya._id,
      isDemo: true,
    },

    // Additional browse items
    {
      title: 'University Student ID Card',
      description: 'Lost a laminated college student ID card attached to a royal blue lanyard while walking between the Auditorium and Parking Lot A.',
      category: 'Documents',
      type: 'lost',
      location: 'Auditorium Walkway',
      date: daysAgo(7),
      image: thumbs.idcard,
      identifyingFeatures: 'Department: Computer Science, batch 2023–2027.',
      status: 'active',
      reportedBy: aarav._id,
      isDemo: true,
    },
    {
      title: 'Data Structures & Algorithms Book',
      description: 'Found a slightly worn hardcover textbook on Data Structures with handwritten sticky notes tucked inside Chapter 4.',
      category: 'Books & Stationery',
      type: 'found',
      location: 'Lecture Hall 204',
      date: daysAgo(8),
      image: thumbs.book,
      identifyingFeatures: 'Name written in pencil inside the back cover.',
      status: 'active',
      reportedBy: priya._id,
      isDemo: true,
    },
    {
      title: 'Matte Teal Insulated Water Bottle',
      description: 'Left a 750ml matte teal stainless steel water bottle next to the treadmill row at the fitness center.',
      category: 'Accessories',
      type: 'lost',
      location: 'Campus Fitness Center',
      date: daysAgo(9),
      image: thumbs.bottle,
      identifyingFeatures: 'Minor dent near the base ring and black loop cap.',
      status: 'active',
      reportedBy: rohan._id,
      isDemo: true,
    },
  ]);

  const foundKeys = items.find((i) => i.title === 'Honda Scooter Keys with Red Tag');
  const recoveredWatch = items.find((i) => i.title === 'Silver Analog Wristwatch');
  const lostPhone = items.find((i) => i.title === 'Black iPhone 14 Smartphone');
  const foundPhone = items.find((i) => i.title === 'Black iPhone 14 Found in Library');

  console.log('Creating demo claims and notifications...');
  const pendingClaim = await Claim.create({
    item: foundKeys._id,
    claimant: rohan._id,
    owner: aarav._id,
    verificationDetails: 'It has three silver Yale keys plus my black Honda Activa key. The red leather tag has a tiny stamped emblem on the back from Mysore Key Works.',
    proofReference: 'Spare key matches photo stored on my phone',
    status: 'pending',
    messages: [
      {
        sender: rohan._id,
        text: 'Hi! I lost these exact keys in Orion Mall B1 around 6 PM. Happy to bring the spare key to confirm.',
        createdAt: daysAgo(4),
      },
    ],
    createdAt: daysAgo(4),
  });

  const recoveredClaim = await Claim.create({
    item: recoveredWatch._id,
    claimant: aarav._id,
    owner: priya._id,
    verificationDetails: 'The backplate serial ends in 82K and the clasp has two tiny parallel scratches near the button.',
    status: 'recovered',
    reviewNotes: 'Serial number verified in person at the sports desk.',
    handoverNotes: 'Handed over at Sports Complex reception desk with witness sign-off.',
    reviewedBy: admin._id,
    reviewedAt: daysAgo(10),
    recoveredAt: daysAgo(9),
    createdAt: daysAgo(11),
  });

  await Notification.create([
    {
      recipient: aarav._id,
      title: 'Strong Match Found (95%+)',
      message: `A found item "${foundPhone.title}" strongly matches your lost report "${lostPhone.title}".`,
      type: 'match_found',
      relatedItem: foundPhone._id,
      isRead: false,
    },
    {
      recipient: aarav._id,
      title: 'New Ownership Claim Received',
      message: 'Rohan Kulkarni submitted a verification claim for "Honda Scooter Keys with Red Tag".',
      type: 'claim_submitted',
      relatedItem: foundKeys._id,
      relatedClaim: pendingClaim._id,
      isRead: false,
    },
    {
      recipient: priya._id,
      title: 'Handover Recorded',
      message: '"Silver Analog Wristwatch" is now marked as Recovered. Thank you for helping it find its way home!',
      type: 'item_recovered',
      relatedItem: recoveredWatch._id,
      relatedClaim: recoveredClaim._id,
      isRead: true,
    },
    {
      recipient: rohan._id,
      title: 'Claim Submitted',
      message: 'Your ownership claim for "Honda Scooter Keys with Red Tag" is awaiting review.',
      type: 'system',
      relatedItem: foundKeys._id,
      relatedClaim: pendingClaim._id,
      isRead: false,
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('Demo Accounts (password for all: Password123!):');
  console.log('  Admin: admin@lostlink.demo');
  console.log('  User 1: aarav@lostlink.demo');
  console.log('  User 2: priya@lostlink.demo');
  console.log('  User 3: rohan@lostlink.demo');

  await mongoose.connection.close();
};

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.connection.close();
  process.exit(1);
});
