import express from 'express';
import { z } from 'zod';
import db from '../db/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const taskSchema = z.object({
  title: z.string().min(2).max(255),
  description: z.string().optional(),
  assigned_to: z.string().optional().nullable(),
  due_date: z.string().optional().nullable(),
  project_id: z.string(),
});

const statusSchema = z.object({
  status: z.enum(['todo', 'in-progress', 'done']),
});

// GET /api/tasks - Get tasks for current user (my tasks)
router.get('/', protect, async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT t.*,
        p.name as project_name,
        u.name as assignee_name
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.assigned_to = $1
      ORDER BY
        CASE t.status
          WHEN 'todo' THEN 1
          WHEN 'in-progress' THEN 2
          WHEN 'done' THEN 3
        END,
        t.due_date ASC
    `, [req.user.id]);

    const tasks = result.rows.map(t => ({
      ...t,
      due_date: t.due_date ? new Date(t.due_date).toISOString() : null,
      overdue: t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done',
    }));

    res.json({ tasks });
  } catch (error) {
    next(error);
  }
});

// GET /api/tasks/project/:projectId - Get tasks for a project
router.get('/project/:projectId', protect, async (req, res, next) => {
  try {
    // Check if user is member of project or admin
    const projectCheck = await db.query(
      'SELECT created_by FROM projects WHERE id = $1',
      [req.params.projectId]
    );

    if (!projectCheck.rows[0]) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const isMember = await db.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
      [req.params.projectId, req.user.id]
    );

    const isCreator = projectCheck.rows[0].created_by === req.user.id;

    if (!isMember.rows[0] && !isCreator) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await db.query(`
      SELECT t.*,
        u.name as assignee_name
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      WHERE t.project_id = $1
      ORDER BY
        CASE t.status
          WHEN 'todo' THEN 1
          WHEN 'in-progress' THEN 2
          WHEN 'done' THEN 3
        END,
        t.due_date ASC
    `, [req.params.projectId]);

    const tasks = result.rows.map(t => ({
      ...t,
      due_date: t.due_date ? new Date(t.due_date).toISOString() : null,
      overdue: t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done',
    }));

    res.json({ tasks });
  } catch (error) {
    next(error);
  }
});

// POST /api/tasks - Create task
router.post('/', protect, async (req, res, next) => {
  try {
    const { title, description, assigned_to, due_date, project_id } = z.object({
      title: z.string().min(2).max(255),
      description: z.string().optional(),
      assigned_to: z.coerce.number().optional().nullable(),
      due_date: z.string().optional().nullable(),
      project_id: z.coerce.number(),
    }).parse(req.body);

    // Verify project exists and user is member or creator
    const projectCheck = await db.query(
      'SELECT created_by FROM projects WHERE id = $1',
      [project_id]
    );

    if (!projectCheck.rows[0]) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const isMember = await db.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
      [project_id, req.user.id]
    );

    const isCreator = projectCheck.rows[0].created_by === req.user.id;

    if (!isMember.rows[0] && !isCreator) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // If assigned_to is provided, verify that user is project member
    if (assigned_to) {
      const assigneeCheck = await db.query(
        'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
        [project_id, assigned_to]
      );

      if (!assigneeCheck.rows[0]) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const result = await db.query(`
      INSERT INTO tasks (project_id, title, description, assigned_to, due_date)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [project_id, title, description || null, assigned_to || null, due_date || null]);

    const task = result.rows[0];
    res.status(201).json({
      task: {
        ...task,
        due_date: task.due_date ? new Date(task.due_date).toISOString() : null,
        overdue: task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done',
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    next(error);
  }
});

// PATCH /api/tasks/:id/status - Update task status
router.patch('/:id/status', protect, async (req, res, next) => {
  try {
    const { status } = statusSchema.parse(req.body);

    const task = await db.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);

    if (!task.rows[0]) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const t = task.rows[0];

    // Allow assignee or admins to update status
    const isAssignee = t.assigned_to === req.user.id;
    const projectCheck = await db.query(
      'SELECT created_by FROM projects WHERE id = $1',
      [t.project_id]
    );
    const isProjectAdmin = projectCheck.rows[0] && projectCheck.rows[0].created_by === req.user.id;

    if (!isAssignee && !isProjectAdmin) {
      return res.status(403).json({ error: 'Only assignee or project admin can update status' });
    }

    await db.query(
      'UPDATE tasks SET status = $1 WHERE id = $2',
      [status, req.params.id]
    );

    const updated = await db.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);

    res.json({
      task: {
        ...updated.rows[0],
        due_date: updated.rows[0].due_date ? new Date(updated.rows[0].due_date).toISOString() : null,
        overdue: updated.rows[0].due_date && new Date(updated.rows[0].due_date) < new Date() && status !== 'done',
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    next(error);
  }
});

export default router;
