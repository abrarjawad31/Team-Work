const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const pool = require('./db');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const VALID_STATUSES = new Set(['in_progress', 'stuck', 'done']);

app.use(cors());
app.use(express.json());

/**
 * Group flat work_logs rows by employee name into active and completed lists.
 */
function groupTasksByEmployee(rows) {
  const employeeMap = new Map();

  for (const row of rows) {
    const key = row.employee_name.trim().toLowerCase();
    if (!employeeMap.has(key)) {
      employeeMap.set(key, {
        employee_name: row.employee_name.trim(),
        department: row.department || '',
        active_tasks: [],
        completed_tasks: [],
      });
    }

    const entry = employeeMap.get(key);
    // Keep the most recent non-empty department if available
    if (!entry.department && row.department) {
      entry.department = row.department;
    }

    if (row.status === 'done') {
      entry.completed_tasks.push(row);
    } else {
      entry.active_tasks.push(row);
    }
  }

  return Array.from(employeeMap.values()).sort((a, b) =>
    a.employee_name.localeCompare(b.employee_name)
  );
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    console.error('Database health check failed:', err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

// GET /api/tasks - Return all logs grouped by employee
app.get('/api/tasks', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, employee_name, department, task_title, status, created_at, updated_at, completed_at
       FROM work_logs
       ORDER BY updated_at DESC, id DESC`
    );

    const employees = groupTasksByEmployee(rows);
    res.json({ employees });
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ error: 'Failed to fetch tasks from database' });
  }
});

// POST /api/tasks - Insert a new task log
app.post('/api/tasks', async (req, res) => {
  const employeeName =
    typeof req.body.employee_name === 'string' ? req.body.employee_name.trim() : '';
  const department =
    typeof req.body.department === 'string' ? req.body.department.trim() : '';
  const taskTitle =
    typeof req.body.task_title === 'string' ? req.body.task_title.trim() : '';
  const status =
    typeof req.body.status === 'string' ? req.body.status.trim() : 'in_progress';

  if (!employeeName) {
    return res.status(400).json({ error: 'Employee name is required.' });
  }
  if (employeeName.length > 100) {
    return res.status(400).json({ error: 'Employee name must be 100 characters or fewer.' });
  }
  if (department.length > 100) {
    return res.status(400).json({ error: 'Department must be 100 characters or fewer.' });
  }
  if (!taskTitle) {
    return res.status(400).json({ error: 'Task description is required.' });
  }
  if (taskTitle.length > 255) {
    return res.status(400).json({ error: 'Task description must be 255 characters or fewer.' });
  }
  if (!VALID_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be in_progress, stuck, or done.' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO work_logs (employee_name, department, task_title, status, completed_at)
       VALUES (?, ?, ?, ?, ?)`,
      [employeeName, department, taskTitle, status, status === 'done' ? new Date() : null]
    );

    const [rows] = await pool.query(
      `SELECT id, employee_name, department, task_title, status, created_at, updated_at, completed_at
       FROM work_logs
       WHERE id = ?`,
      [result.insertId]
    );

    res.status(201).json({ task: rows[0] });
  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PATCH /api/tasks/:id - Update a task's status
app.patch('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);
  const status = typeof req.body.status === 'string' ? req.body.status.trim() : '';

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid task ID.' });
  }
  if (!VALID_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be in_progress, stuck, or done.' });
  }

  try {
    const [result] = await pool.query(
      `UPDATE work_logs
       SET status = ?,
           completed_at = CASE WHEN ? = 'done' THEN NOW() ELSE NULL END
       WHERE id = ?`,
      [status, status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const [rows] = await pool.query(
      `SELECT id, employee_name, department, task_title, status, created_at, updated_at, completed_at
       FROM work_logs
       WHERE id = ?`,
      [id]
    );

    res.json({ task: rows[0] });
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id - Delete a task entry
app.delete('/api/tasks/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid task ID.' });
  }

  try {
    const [result] = await pool.query('DELETE FROM work_logs WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Error deleting task:', err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

app.listen(PORT, () => {
  console.log(`Team Work Review API running on http://localhost:${PORT}`);
});
