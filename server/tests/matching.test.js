const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateMatchScore,
  classifyScore,
  findPotentialMatches,
} = require('../services/matchingService');

test('classifyScore maps weighted scores to expected bands', () => {
  assert.equal(classifyScore(100), 'Strong Match');
  assert.equal(classifyScore(80), 'Strong Match');
  assert.equal(classifyScore(79), 'Possible Match');
  assert.equal(classifyScore(60), 'Possible Match');
  assert.equal(classifyScore(59), 'Weak Match');
  assert.equal(classifyScore(40), 'Weak Match');
  assert.equal(classifyScore(39), 'Not Recommended');
  assert.equal(classifyScore(0), 'Not Recommended');
});

test('calculateMatchScore awards Strong Match for closely aligned lost/found reports', () => {
  const lost = {
    _id: '1',
    title: 'Black iPhone 14 Smartphone',
    description: 'Black iPhone 14 with matte silicone case and cracked screen protector near library reading hall.',
    category: 'Electronics',
    type: 'lost',
    location: 'Central Library Reading Hall',
    date: new Date('2026-12-20'),
    status: 'active',
  };

  const found = {
    _id: '2',
    title: 'Black iPhone 14 Found',
    description: 'Found black iPhone 14 in matte silicone case with cracked screen protector on reading hall desk.',
    category: 'Electronics',
    type: 'found',
    location: 'Central Library Reading Hall',
    date: new Date('2026-12-21'),
    status: 'active',
  };

  const result = calculateMatchScore(lost, found);
  assert.ok(result.totalScore >= 80, `Expected >= 80, got ${result.totalScore}`);
  assert.equal(result.classification, 'Strong Match');
  assert.equal(result.breakdown.category.score, 25);
  assert.equal(result.breakdown.location.score, 20);
  assert.equal(result.breakdown.date.score, 10);
  assert.ok(result.reasons.length >= 3);
});

test('calculateMatchScore gives low score for unrelated items far apart', () => {
  const lost = {
    _id: '1',
    title: 'Gold Wedding Ring',
    description: 'Engraved gold ring with small ruby stone misplaced at stadium.',
    category: 'Jewelry & Watches',
    type: 'lost',
    location: 'City Football Stadium',
    date: new Date('2026-08-01'),
    status: 'active',
  };

  const found = {
    _id: '2',
    title: 'Physics Lab Manual',
    description: 'Spiral bound lab manual with pencil notes inside chemistry block.',
    category: 'Books & Stationery',
    type: 'found',
    location: 'Airport Terminal 3',
    date: new Date('2026-12-20'),
    status: 'active',
  };

  const result = calculateMatchScore(lost, found);
  assert.ok(result.totalScore < 40, `Expected < 40, got ${result.totalScore}`);
  assert.equal(result.classification, 'Not Recommended');
  assert.ok(result.differences.length >= 2);
});

test('location scoring distinguishes single-character building letters', () => {
  const lost = {
    _id: 'a1',
    title: 'Student ID Card',
    description: 'Student ID card with blue lanyard.',
    category: 'Documents',
    type: 'lost',
    location: 'Building A Room 101',
    date: new Date('2026-12-20'),
    status: 'active',
  };

  const foundDifferentBuilding = {
    _id: 'a2',
    title: 'Student ID Card',
    description: 'Student ID card with blue lanyard.',
    category: 'Documents',
    type: 'found',
    location: 'Building B Room 101',
    date: new Date('2026-12-20'),
    status: 'active',
  };

  const differentResult = calculateMatchScore(lost, foundDifferentBuilding);
  assert.ok(
    differentResult.breakdown.location.score < 16,
    `Expected location score < 16 for different buildings, got ${differentResult.breakdown.location.score}`
  );

  const foundSameBuilding = {
    ...foundDifferentBuilding,
    _id: 'a3',
    location: 'Building A Room 101',
  };

  const sameResult = calculateMatchScore(lost, foundSameBuilding);
  assert.equal(sameResult.breakdown.location.score, 20);
});

test('findPotentialMatches filters out same-type, self, and removed reports and sorts descending', () => {
  const source = {
    _id: 'src',
    title: 'Brown Leather Wallet',
    description: 'Brown leather bifold wallet with metro transit card inside.',
    category: 'Wallets & IDs',
    type: 'lost',
    location: 'Railway Station Platform 2',
    date: new Date('2026-12-25'),
    createdAt: new Date('2026-12-25'),
    status: 'active',
  };

  const candidates = [
    source,
    {
      _id: 'same-type',
      title: 'Brown Leather Wallet',
      description: 'Same type should be excluded.',
      category: 'Wallets & IDs',
      type: 'lost',
      location: 'Railway Station Platform 2',
      date: new Date('2026-12-25'),
      createdAt: new Date('2026-12-25'),
      status: 'active',
    },
    {
      _id: 'removed',
      title: 'Brown Leather Wallet',
      description: 'Removed report should be excluded.',
      category: 'Wallets & IDs',
      type: 'found',
      location: 'Railway Station Platform 2',
      date: new Date('2026-12-25'),
      createdAt: new Date('2026-12-25'),
      status: 'removed',
    },
    {
      _id: 'weak',
      title: 'Student ID Card',
      description: 'Blue lanyard card found at auditorium.',
      category: 'Documents',
      type: 'found',
      location: 'Auditorium',
      date: new Date('2026-12-10'),
      createdAt: new Date('2026-12-20'),
      status: 'active',
    },
    {
      _id: 'strong',
      title: 'Brown Leather Wallet',
      description: 'Found brown leather bifold wallet containing metro transit card.',
      category: 'Wallets & IDs',
      type: 'found',
      location: 'Railway Station Platform 2',
      date: new Date('2026-12-25'),
      createdAt: new Date('2026-12-25'),
      status: 'active',
    },
  ];

  const ranked = findPotentialMatches(source, candidates, { minScore: 0, limit: 10 });
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].item._id, 'strong');
  assert.equal(ranked[1].item._id, 'weak');
  assert.ok(ranked[0].totalScore > ranked[1].totalScore);
});
