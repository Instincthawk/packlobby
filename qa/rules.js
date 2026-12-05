// Firestore rules (firebase/firestore.rules) against the local emulator. Needs Java.
// Run: npm run test:rules  (starts the emulator under a demo project; never touches the real Firebase project)
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

let ok = 0, bad = 0;
async function ok_(name, p) { try { await assertSucceeds(p); ok++; } catch (e) { bad++; console.log('FAIL (should be allowed) ' + name + ': ' + (e.message || e).split('\n')[0]); } }
async function no_(name, p) { try { await assertFails(p); ok++; } catch (e) { bad++; console.log('FAIL (should be refused) ' + name); } }

(async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-packlobby',
    firestore: { rules: fs.readFileSync(path.join(__dirname, '../firebase/firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8085 }
  });
  const as = (uid) => env.authenticatedContext(uid).firestore();
  const anon = env.unauthenticatedContext().firestore();
  const O = as('owner'), M = as('mem'), X = as('stranger'), N = as('newacct');
  const T = 'trips/t1';
  const now = Date.now();

  // ---------- setup (rules on) ----------
  await ok_('owner creates trip', O.doc(T).set({ name: 'Goa', ownerId: 'owner', settings: {}, createdAt: now }));
  await ok_('owner joins own trip', O.doc(T + '/members/owner').set({ joinedAt: now, name: 'Roy' }));
  await ok_('member joins', M.doc(T + '/members/mem').set({ joinedAt: now, name: 'Asha' }));

  // ---------- users index ----------
  await ok_('own trip index', M.doc('users/mem/trips/t1').set({ joinedAt: now }));
  await no_('other person index write', M.doc('users/owner/trips/t1').set({ joinedAt: now }));
  await no_('other person index read', M.doc('users/owner/trips/t1').get());

  // ---------- trips ----------
  await no_('signed-out cannot open trip', anon.doc(T).get());
  await ok_('anyone signed in with the id can open trip', X.doc(T).get());
  await no_('nobody can list trips', X.collection('trips').get());
  await no_('create trip for someone else', X.doc('trips/t2').set({ name: 'x', ownerId: 'owner' }));
  await no_('trip name over 40', X.doc('trips/t3').set({ name: 'x'.repeat(41), ownerId: 'stranger' }));
  await ok_('owner renames trip', O.doc(T).update({ name: 'Goa 2' }));
  await no_('member cannot edit trip', M.doc(T).update({ name: 'Hacked' }));
  await no_('owner cannot hand trip to non-member', O.doc(T).update({ ownerId: 'stranger' }));
  await no_('member cannot delete trip', M.doc(T).delete());

  // ---------- members ----------
  await no_('cannot add someone else as member', X.doc(T + '/members/other').set({ joinedAt: now, name: 'x' }));
  await no_('member doc extra field', X.doc(T + '/members/stranger').set({ joinedAt: now, name: 'x', role: 'owner' }));
  await no_('member name over 20', X.doc(T + '/members/stranger').set({ joinedAt: now, name: 'x'.repeat(21) }));
  await no_('member cannot remove another member', M.doc(T + '/members/owner').delete());

  // ---------- items ----------
  await ok_('member adds item', M.doc(T + '/items/i1').set({ name: 'Towel', assignee: 'mem' }));
  await no_('non-member adds item', X.doc(T + '/items/i2').set({ name: 'Towel' }));
  await no_('item name over 60', M.doc(T + '/items/i3').set({ name: 'x'.repeat(61) }));
  await ok_('member updates item', M.doc(T + '/items/i1').update({ packed: true }));
  await no_('non-member deletes item', X.doc(T + '/items/i1').delete());

  // ---------- expenses ----------
  const exp = (by) => ({ what: 'Cab', amount: 500, by, paidBy: by });
  await ok_('member adds own expense', M.doc(T + '/expenses/e1').set(exp('mem')));
  await no_('expense in someone else\'s name', M.doc(T + '/expenses/e2').set(exp('owner')));
  await no_('non-member adds expense', X.doc(T + '/expenses/e3').set(exp('stranger')));
  await no_('expense amount not a number', M.doc(T + '/expenses/e4').set({ what: 'Cab', amount: '500', by: 'mem' }));
  await no_('expense what over 100', M.doc(T + '/expenses/e5').set({ what: 'x'.repeat(101), amount: 1, by: 'mem' }));
  await ok_('author edits expense', M.doc(T + '/expenses/e1').update({ amount: 600 }));
  await no_('author hands expense to non-member', M.doc(T + '/expenses/e1').update({ by: 'stranger' }));
  await ok_('owner adds own expense', O.doc(T + '/expenses/eo').set(exp('owner')));
  await no_('other member edits expense', M.doc(T + '/expenses/eo').update({ amount: 1 }));
  await no_('owner cannot take over a member\'s expense', O.doc(T + '/expenses/e1').update({ by: 'owner' }));
  await no_('other member deletes expense', M.doc(T + '/expenses/eo').delete());
  await ok_('owner deletes any expense', O.doc(T + '/expenses/e1').delete());

  // ---------- notes / reminders ----------
  await ok_('member adds note', M.doc(T + '/notes/n1').set({ text: 'Wifi', by: 'mem', at: now }));
  await no_('note over 500', M.doc(T + '/notes/n2').set({ text: 'x'.repeat(501), by: 'mem' }));
  await no_('note in someone else\'s name', M.doc(T + '/notes/n3').set({ text: 'x', by: 'owner' }));
  await no_('notes cannot be edited', M.doc(T + '/notes/n1').update({ text: 'changed' }));
  await ok_('owner adds note', O.doc(T + '/notes/no').set({ text: 'Owner note', by: 'owner', at: now }));
  await no_('other member deletes note', M.doc(T + '/notes/no').delete());
  await no_('non-member deletes note', X.doc(T + '/notes/n1').delete());
  await ok_('member adds reminder', M.doc(T + '/reminders/r1').set({ text: 'Pack', by: 'mem', at: now }));
  await no_('reminder over 100', M.doc(T + '/reminders/r2').set({ text: 'x'.repeat(101), by: 'mem', at: now }));
  await no_('reminder time not a number', M.doc(T + '/reminders/r3').set({ text: 'x', by: 'mem', at: 'soon' }));

  // ---------- Plan (itinerary) ----------
  const stop = (o) => Object.assign({ title: 'Fort', cat: 'see', day: 1, time: '10:30', place: 'Chapora', note: '', map: '', done: false, by: 'mem', addedAt: now }, o);
  const I = T + '/itinerary/';
  await ok_('member adds stop', M.doc(I + 's1').set(stop()));
  await ok_('stop with Google Maps link', M.doc(I + 's2').set(stop({ map: 'https://maps.app.goo.gl/AbC123' })));
  await ok_('stop with google.co.in/maps link', M.doc(I + 's3').set(stop({ map: 'https://www.google.co.in/maps/place/x' })));
  await no_('stop with non-Google link', M.doc(I + 's4').set(stop({ map: 'https://evil.com/maps' })));
  await no_('stop with http link', M.doc(I + 's5').set(stop({ map: 'http://maps.google.com/x' })));
  await no_('stop with look-alike host', M.doc(I + 's6').set(stop({ map: 'https://google.com.evil.com/maps' })));
  await no_('stop bad category', M.doc(I + 's7').set(stop({ cat: 'party' })));
  await no_('stop day 62', M.doc(I + 's8').set(stop({ day: 62 })));
  await no_('stop empty title', M.doc(I + 's9').set(stop({ title: '' })));
  await no_('stop title over 80', M.doc(I + 's10').set(stop({ title: 'x'.repeat(81) })));
  await no_('stop extra field', M.doc(I + 's11').set(stop({ cost: 5 })));
  await no_('stop in someone else\'s name', M.doc(I + 's12').set(stop({ by: 'owner' })));
  await no_('non-member adds stop', X.doc(I + 's13').set(stop({ by: 'stranger' })));
  await ok_('other member edits stop, author kept', O.doc(I + 's1').update({ note: 'Before sunset', done: true }));
  await no_('editing cannot change author', O.doc(I + 's1').update({ by: 'owner' }));
  await ok_('member sets day count', M.doc(I + '_days').set({ count: 7, by: 'mem' }));
  await no_('day count 62', M.doc(I + '_days').set({ count: 62, by: 'mem' }));
  await no_('day count in someone else\'s name', M.doc(I + '_days').set({ count: 8, by: 'owner' }));
  await no_('member cannot delete day count', M.doc(I + '_days').delete());
  await ok_('any member deletes a stop', O.doc(I + 's2').delete());
  await no_('non-member deletes stop', X.doc(I + 's3').delete());
  await ok_('anyone signed in reads plan', X.collection(T + '/itinerary').get());

  // ---------- guest -> account carry-over, same order as moveTrips ----------
  await ok_('account joins trip', N.doc(T + '/members/newacct').set({ joinedAt: now, name: 'Asha' }));
  await ok_('account writes own index', N.doc('users/newacct/trips/t1').set({ joinedAt: now }));
  await ok_('guest moves item to account', M.doc(T + '/items/i1').update({ assignee: 'newacct' }));
  await ok_('guest adds expense to move', M.doc(T + '/expenses/e9').set(exp('mem')));
  await ok_('guest hands expense to account', M.doc(T + '/expenses/e9').update({ by: 'newacct', paidBy: 'newacct' }));
  await ok_('account re-posts note', N.doc(T + '/notes/n1c').set({ text: 'Wifi', by: 'newacct', at: now }));
  await ok_('guest deletes old note', M.doc(T + '/notes/n1').delete());
  await ok_('account re-posts stop', N.doc(I + 's1c').set(stop({ by: 'newacct' })));
  await ok_('guest deletes old stop', M.doc(I + 's1').delete());
  await ok_('account re-saves day count', N.doc(I + '_days').update({ by: 'newacct' }));
  await ok_('owner hands trip to a member', O.doc(T).update({ ownerId: 'mem' }));
  await ok_('new owner hands trip to account', M.doc(T).update({ ownerId: 'newacct' }));
  await no_('old owner lost control', O.doc(T).update({ name: 'x' }));
  await ok_('guest leaves', M.doc(T + '/members/mem').delete());
  await ok_('guest removes own index', M.doc('users/mem/trips/t1').delete());
  await no_('guest can no longer add items', M.doc(T + '/items/i9').set({ name: 'x' }));

  // ---------- owner deletes trip ----------
  await ok_('owner removes a member', N.doc(T + '/members/owner').delete());
  await ok_('owner deletes trip', N.doc(T).delete());

  await env.cleanup();
  console.log(`rules ok ${ok} bad ${bad}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('rules test crashed: ' + e.message); process.exit(1); });
