import 'dotenv/config';
import { connectDB, disconnectDB } from './config/db.js';
import { Task } from './models/Task.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern_tasks';

const sampleTasks = [
  {
    title: 'Welcome to your MERN Task Manager',
    description: 'This task was inserted by the seed script into MongoDB and loaded through the Express API.',
    priority: 'medium',
    completed: false,
  },
  {
    title: 'Try adding a new task',
    description: 'Use the form at the top of the page. Tasks are saved to MongoDB via POST /api/tasks.',
    priority: 'high',
    completed: false,
  },
  {
    title: 'Check off a completed task',
    description: 'Click the checkbox to toggle a task with PATCH /api/tasks/:id/toggle.',
    priority: 'low',
    completed: true,
  },
];

async function seed() {
  try {
    await connectDB(MONGO_URI);
    await Task.deleteMany({});
    const inserted = await Task.insertMany(sampleTasks);
    console.log(`Seeded ${inserted.length} tasks into ${MONGO_URI}`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seed();
