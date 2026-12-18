import { Router } from 'express';
import mongoose from 'mongoose';
import { Task } from '../models/Task.js';

const router = Router();

function assertValidId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid task id' });
  }
  next();
}

// GET /api/tasks  (optional ?completed=true|false, ?priority=low|medium|high)
router.get('/', async (req, res) => {
  const filter = {};
  if (req.query.completed === 'true' || req.query.completed === 'false') {
    filter.completed = req.query.completed === 'true';
  }
  if (['low', 'medium', 'high'].includes(req.query.priority)) {
    filter.priority = req.query.priority;
  }
  const tasks = await Task.find(filter).sort({ createdAt: -1 });
  res.json(tasks);
});

// GET /api/tasks/:id
router.get('/:id', assertValidId, async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json(task);
});

// POST /api/tasks
router.post('/', async (req, res) => {
  const { title, description, priority } = req.body ?? {};
  const task = await Task.create({ title, description, priority });
  res.status(201).json(task);
});

// PUT /api/tasks/:id
router.put('/:id', assertValidId, async (req, res) => {
  const { title, description, completed, priority } = req.body ?? {};
  const updates = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (completed !== undefined) updates.completed = completed;
  if (priority !== undefined) updates.priority = priority;

  const task = await Task.findByIdAndUpdate(req.params.id, updates, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.json(task);
});

// PATCH /api/tasks/:id/toggle
router.patch('/:id/toggle', assertValidId, async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  task.completed = !task.completed;
  await task.save();
  res.json(task);
});

// DELETE /api/tasks/:id
router.delete('/:id', assertValidId, async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) return res.status(404).json({ message: 'Task not found' });
  res.status(204).end();
});

export default router;
