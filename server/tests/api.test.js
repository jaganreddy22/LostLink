process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'lostlink_test_secret_key_for_ci_12345';
const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/lostlink_test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Notification = require('../models/Notification');

describe('LostLink End-to-End API Workflows', () => {
  let user1Token;
  let user2Token;
  let adminToken;
  let lostItemId;
  let foundItemId;
  let claimId;

  before(async () => {
    await connectDB(TEST_DB_URI);
    await Promise.all([
      Notification.deleteMany({}),
      Claim.deleteMany({}),
      Item.deleteMany({}),
      User.deleteMany({}),
    ]);

    // Seed an admin directly for authorization testing
    await User.create({
      name: 'Test Admin',
      email: 'admin@test.local',
      password: 'Password123!',
      role: 'admin',
    });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  it('1. Registers users, prevents duplicate email, and never leaks password', async () => {
    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Alice Owner',
      email: 'alice@test.local',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      role: 'admin', // should be ignored!
    });
    assert.equal(res1.status, 201);
    assert.equal(res1.body.success, true);
    assert.equal(res1.body.user.role, 'user');
    assert.equal(res1.body.user.password, undefined);
    user1Token = res1.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@test.local',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Finder',
      email: 'bob@test.local',
      password: 'Password123!',
    });
    assert.equal(res2.status, 201);
    user2Token = res2.body.token;
  });

  it('2. Logs in valid users and rejects invalid credentials', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: 'alice@test.local',
      password: 'WrongPassword',
    });
    assert.equal(bad.status, 401);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.local',
      password: 'Password123!',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user1Token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'alice@test.local');
  });

  it('3. Creates lost and found items and protects identifying features publicly', async () => {
    const lostRes = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        title: 'Silver MacBook Air M2',
        description: 'Lost silver MacBook Air M2 laptop inside a grey felt sleeve near Central Library.',
        category: 'Electronics',
        type: 'lost',
        location: 'Central Library, Floor 2',
        date: new Date().toISOString().slice(0, 10),
        identifyingFeatures: 'Secret sticker inside lid reading CODE0',
      });
    assert.equal(lostRes.status, 201);
    lostItemId = lostRes.body.item._id;

    const foundRes = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        title: 'Silver MacBook Air Laptop',
        description: 'Found silver MacBook Air M2 in grey felt sleeve at Central Library study desk.',
        category: 'Electronics',
        type: 'found',
        location: 'Central Library Floor 2',
        date: new Date().toISOString().slice(0, 10),
        identifyingFeatures: 'Must state sticker text and wallpaper.',
      });
    assert.equal(foundRes.status, 201);
    foundItemId = foundRes.body.item._id;

    // Public view must NOT expose identifyingFeatures or reporter email
    const publicView = await request(app).get(`/api/items/${lostItemId}`);
    assert.equal(publicView.status, 200);
    assert.equal(publicView.body.item.identifyingFeatures, undefined);
    assert.equal(publicView.body.item.reportedBy.email, undefined);
  });

  it('4. Searches and filters items with pagination', async () => {
    const res = await request(app).get('/api/items?search=MacBook&type=lost&category=Electronics');
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0]._id, lostItemId);
    assert.equal(res.body.pagination.total, 1);
  });

  it('5. Computes intelligent weighted match scores between lost and found items', async () => {
    const res = await request(app).get(`/api/matches/${lostItemId}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.matches.length >= 1);
    const best = res.body.matches[0];
    assert.equal(best.item._id, foundItemId);
    assert.ok(best.totalScore >= 80, `Expected Strong Match >=80, got ${best.totalScore}`);
    assert.equal(best.classification, 'Strong Match');
    assert.ok(best.breakdown.category.score === 25);
    assert.ok(best.reasons.length > 0);
  });

  it('6. Prevents unauthorized edit/delete and admin access', async () => {
    const unauthEdit = await request(app)
      .put(`/api/items/${lostItemId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ title: 'Hijacked Item' });
    assert.equal(unauthEdit.status, 403);

    const unauthAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${user1Token}`);
    assert.equal(unauthAdmin.status, 403);
  });

  it('7. Runs complete ownership claim, messaging, approval, recovery, and notification workflow', async () => {
    // Self-claim should fail
    const selfClaim = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${user2Token}`)
      .send({
        itemId: foundItemId,
        verificationDetails: 'Trying to claim my own found report.',
      });
    assert.equal(selfClaim.status, 400);

    // Alice claims Bob's found item
    const claimRes = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        itemId: foundItemId,
        verificationDetails: 'Inside the lid there is a CODE0 sticker next to the hinge.',
      });
    assert.equal(claimRes.status, 201);
    claimId = claimRes.body.claim._id;

    // Duplicate pending claim should fail
    const dupClaim = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        itemId: foundItemId,
        verificationDetails: 'Duplicate claim attempt with details.',
      });
    assert.equal(dupClaim.status, 409);

    // In-app messaging on claim
    const msgRes = await request(app)
      .post(`/api/claims/${claimId}/messages`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ text: 'Can we meet at the campus security desk at 4 PM?' });
    assert.equal(msgRes.status, 201);
    assert.equal(msgRes.body.claim.messages.length, 1);

    // Bob (owner) approves claim
    const approveRes = await request(app)
      .patch(`/api/claims/${claimId}/status`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ status: 'approved', reviewNotes: 'Sticker details match!' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.claim.status, 'approved');

    // Bob marks handover complete -> item becomes recovered
    const recoverRes = await request(app)
      .patch(`/api/claims/${claimId}/status`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ status: 'recovered', handoverNotes: 'Handed over at security desk.' });
    assert.equal(recoverRes.status, 200);
    assert.equal(recoverRes.body.claim.status, 'recovered');

    const itemAfter = await request(app).get(`/api/items/${foundItemId}`);
    assert.equal(itemAfter.body.item.status, 'recovered');

    // Both parties received notifications
    const aliceNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${user1Token}`);
    assert.equal(aliceNotifs.status, 200);
    assert.ok(aliceNotifs.body.notifications.length >= 2);
  });

  it('8. Supports admin dashboard metrics and report moderation', async () => {
    const dash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.stats.totalUsers, 3);
    assert.equal(dash.body.stats.totalRecovered, 1);

    const mod = await request(app)
      .patch(`/api/admin/reports/${lostItemId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'removed', reason: 'Resolved duplicate' });
    assert.equal(mod.status, 200);
    assert.equal(mod.body.report.status, 'removed');

    // Removed report is hidden from public
    const hidden = await request(app).get(`/api/items/${lostItemId}`);
    assert.equal(hidden.status, 404);
  });
});
