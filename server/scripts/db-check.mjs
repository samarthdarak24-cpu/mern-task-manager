/**
 * Direct MongoDB connectivity/data check (bypasses the API).
 * Usage: npm run db:check   (from server/)  or  node server/scripts/db-check.mjs
 */
import 'dotenv/config';
import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern_tasks';

try {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 3000 });
  const db = mongoose.connection.db;

  const ping = await db.admin().ping();
  const collections = await db.listCollections().toArray();
  const docs = await db.collection('tasks').find().sort({ createdAt: -1 }).toArray();
  const stats = await db.stats();

  console.log('MongoDB ping:', JSON.stringify(ping));
  console.log('Database:', db.databaseName, '| collections:', collections.map((c) => c.name).join(', ') || '(none)');
  console.log('Tasks collection docs:', docs.length, '| storageSize:', stats.storageSize, 'bytes');
  for (const d of docs) {
    console.log(`  - [${d.priority}] ${d.title} (completed=${d.completed})`);
  }
  await mongoose.disconnect();
  process.exit(0);
} catch (err) {
  console.error('MongoDB check FAILED:', err.message);
  process.exit(1);
}
