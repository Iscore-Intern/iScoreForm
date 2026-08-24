/**
 * Seeds a demo prize draw with 150 entrants, for trying the wheel with a
 * realistic pool. Re-running replaces the previous demo rather than stacking
 * another one up.
 *
 *   docker compose exec backend node scripts/seed-demo-draw.js
 *   docker compose exec backend node scripts/seed-demo-draw.js --remove
 *
 * @module scripts/seed-demo-draw
 */

import mongoose from 'mongoose';
import PrizeDraw from '../src/modules/prize-draw/prize-draw.model.js';
import PrizeDrawEntry from '../src/modules/prize-draw-entry/prize-draw-entry.model.js';

/** Title used to find and replace a previous run's demo. */
const DEMO_TITLE = 'Employee Appreciation Draw (demo)';
const ENTRANT_COUNT = 150;

const FIRST_NAMES = [
  'Nour', 'Omar', 'Salma', 'Youssef', 'Mariam', 'Ahmed', 'Habiba', 'Karim',
  'Farida', 'Mostafa', 'Yara', 'Hassan', 'Menna', 'Tarek', 'Nada', 'Amr',
  'Dina', 'Khaled', 'Rana', 'Sherif', 'Aya', 'Ziad', 'Hana', 'Mahmoud',
  'Laila', 'Seif', 'Malak', 'Adham', 'Sara', 'Ali', 'Jana', 'Mazen',
  'Reem', 'Hazem', 'Nourhan', 'Bassel', 'Rowan', 'Fady', 'Alia', 'Marwan',
];

const LAST_NAMES = [
  'Hassan', 'Adel', 'Fouad', 'Said', 'Mahmoud', 'Ibrahim', 'Kamal', 'Zaki',
  'Naguib', 'Sobhy', 'Rashad', 'Farouk', 'Halim', 'Wagdy', 'Mansour', 'Shafik',
  'Ezzat', 'Lotfy', 'Sami', 'Gaber', 'Refaat', 'Nabil', 'Yassin', 'Hegazy',
  'Salem', 'Darwish', 'Abdallah', 'Rizk', 'Tawfik', 'Anwar', 'Badawy', 'Helmy',
];

/** Deterministic shuffle-free sampler: walks the name grid with a stride. */
function buildEntrants(count) {
  const entrants = [];
  const seen = new Set();
  let step = 0;

  while (entrants.length < count) {
    const first = FIRST_NAMES[(step * 7) % FIRST_NAMES.length];
    const last = LAST_NAMES[(step * 11) % LAST_NAMES.length];
    const name = `${first} ${last}`;
    step += 1;

    if (seen.has(name)) continue;
    seen.add(name);

    const index = entrants.length;
    entrants.push({
      name,
      employeeId: `EG-${10001 + index}`,
      email: `${first}.${last}${index}`.toLowerCase() + '@example.com',
      phone: `010${String(20000000 + index * 137).slice(0, 8)}`,
      consent: true,
    });
  }

  return entrants;
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set');
  }

  await mongoose.connect(uri);
  console.log('connected to mongo');

  // Clear any previous demo so the script can be run repeatedly.
  const existing = await PrizeDraw.find({ title: DEMO_TITLE }).lean();
  if (existing.length > 0) {
    const ids = existing.map((draw) => draw._id);
    const removed = await PrizeDrawEntry.deleteMany({ prizeDrawId: { $in: ids } });
    await PrizeDraw.deleteMany({ _id: { $in: ids } });
    console.log(`removed ${existing.length} previous demo draw(s) and ${removed.deletedCount} entries`);
  }

  if (process.argv.includes('--remove')) {
    console.log('demo removed; nothing seeded');
    await mongoose.disconnect();
    return;
  }

  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - 7);
  const end = new Date(now);
  end.setDate(end.getDate() + 7);

  const draw = await PrizeDraw.create({
    title: DEMO_TITLE,
    description: 'A sample draw with 150 entrants, for demonstrating the wheel.',
    prizeDetails: 'Three winners each receive a 5,000 EGP voucher.',
    entryMethod: 'automatic',
    winnerCount: 3,
    startDate: start,
    endDate: end,
    status: 'active',
  });

  // Spread the entries over the past week so "Entered on" looks plausible.
  const entrants = buildEntrants(ENTRANT_COUNT).map((entrant, index) => {
    const createdAt = new Date(start.getTime() + index * 60 * 60 * 1000);
    return { ...entrant, prizeDrawId: draw._id, createdAt, updatedAt: createdAt };
  });

  await PrizeDrawEntry.insertMany(entrants);

  console.log('');
  console.log(`seeded "${DEMO_TITLE}"`);
  console.log(`  draw id:   ${draw._id}`);
  console.log(`  entrants:  ${entrants.length}`);
  console.log(`  winners:   ${draw.winnerCount} (three spins)`);
  console.log('');
  console.log('  dashboard: http://localhost:5173/prize-dashboard/' + draw._id);
  console.log('  entry form: http://localhost:5173/form.html?id=' + draw._id + '&type=prizeDraw');
  console.log('');
  console.log(`  first three: ${entrants.slice(0, 3).map((e) => `${e.name} (${e.employeeId})`).join(', ')}`);

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
