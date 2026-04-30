import express from 'express';
import { z } from 'zod';
import db from '../db/index.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

const projectSchema = z.object({
  name: z.string().min(2).max(255),
  description: z.string().optional(),
});

const memberSchema = z.object({
  email: z.string().email(),
});

// GET /api/projects - List all projects user is member of (with member counts)
router.get('/', protect, async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT
        p.id,
        p.name,
        p.description,
        p.created_by,
        p.created_at,
        u.name as creator_name,
        COUNT(DISTINCT pm.user_id) as member_count,
        COUNT(DISTINCT t.id) as task_count,
        COALESCE(SUM(CASE WHEN t.status = 'todo' THEN 1 ELSE 0 END), 0) as todo_count,
        COALESCE(SUM(CASE WHEN t.status = 'in-progress' THEN 1 ELSE 0 END), 0) as in_progress_count,
        COALESCE(SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END), 0) as done_count
      FROM projects p
      JOIN users u ON p.created_by = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.id IN (
        SELECT project_id FROM project_members WHERE user_id = $1
      ) OR p.created_by = $1
      GROUP BY p.id, u.name
      ORDER BY p.created_at DESC
    `, [req.user.id]);

    const projects = result.rows.map(p => ({
      ...p,
      member_count: parseInt(p.member_count),
      task_count: parseInt(p.task_count),
      todo_count: parseInt(p.todo_count),
      in_progress_count: parseInt(p.in_progress_count),
      done_count: parseInt(p.done_count),
    }));

    res.json({ projects });
  } catch (error) {
    next(error);
  }
});

// GET /api/projects/:id - Get single project details
router.get('/:id', protect, async (req, res, next) => {
  try {
    const project = await db.query(`
      SELECT p.*, u.name as creator_name
      FROM projects p
      JOIN users u ON p.created_by = u.id
      WHERE p.id = $1
    `, [req.params.id]);

    if (!project.rows[0]) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const isMember = await db.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    const isCreator = project.rows[0].created_by === req.user.id;

    if (!isMember.rows[0] && !isCreator) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get members
    const membersResult = await db.query(`
      SELECT u.id, u.name, u.email, u.role
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = $1
    `, [req.params.id]);

    res.json({
      project: {
        ...project.rows[0],
        members: membersResult.rows,
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/projects - Create project (admin only)
router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    const { name, description } = projectSchema.parse(req.body);

    const result = await db.query(
      'INSERT INTO projects (name, description, created_by) VALUES ($1, $2, $3) RETURNING *',
      [name, description || null, req.user.id]
    );

    // Auto-add creator as member
    await db.query(
      'INSERT INTO project_members (project_id, user_id) VALUES ($1, $2)',
      [result.rows[0].id, req.user.id]
    );

    res.status(201).json({ project: result.rows[0] });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    next(error);
  }
});

// DELETE /api/projects/:id - Delete project (admin only, only if creator)
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const project = await db.query('SELECT * FROM projects WHERE id = $1', [req.params.id]);

    if (!project.rows[0]) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.rows[0].created_by !== req.user.id) {
      return res.status(403).json({ error: 'Only the creator can delete this project' });
    }

    await db.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
});

// POST /api/projects/:id/members - Add member to project (admin only)
router.post('/:id/members', protect, adminOnly, async (req, res, next) => {
  try {
    const { email } = memberSchema.parse(req.body);

    const userResult = await db.query('SELECT id FROM users WHERE email = $1', [email]);

    if (!userResult.rows[0]) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userId = userResult.rows[0].id;

    // Check if already a member
    const existing = await db.query(
      'SELECT 1 FROM project_members WHERE project_id = $1 AND user_id = $2',
      [req.params.id, userId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'User already a member' });
    }

    await db.query(
      'INSERT INTO project_members (project_id, user_id) VALUES ($1, $2)',
      [req.params.id, userId]
    );

    res.status(201).json({ message: 'Member added' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    next(error);
  }
});

// DELETE /api/projects/:id/members/:userId - Remove member from project
router.delete('/:id/members/:userId', protect, adminOnly, async (req, res, next) => {
  try {
    const { id, userId } = req.params;

    // Admins can only manage members in projects they created
    const project = await db.query('SELECT created_by FROM projects WHERE id = $1', [id]);

    if (!project.rows[0]) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (project.rows[0].created_by !== req.user.id) {
      return res.status(403).json({ error: 'Only the creator can manage members' });
    }

    await db.query(
      'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2',
      [id, userId]
    );

    res.json({ message: 'Member removed' });
  } catch (error) {
    next(error);
  }
});

export default router;
