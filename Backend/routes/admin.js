const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { verifyToken, verifyRole } = require('../middleware/auth');
const router = express.Router();

router.post('/admin/subadmins', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { name, identifier, password, categories } = req.body;
    const conn = await pool.getConnection();
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const subadminId = 'sub-' + Math.random().toString(36).slice(2);
    
    await conn.query(
      'INSERT INTO users (id, role, identifier, name, password_hash, categories) VALUES (?, ?, ?, ?, ?, ?)',
      [subadminId, 'subadmin', identifier, name, hashedPassword, JSON.stringify(categories || [])]
    );
    
    // Set category assignments
    for (const cat of (categories || [])) {
      await conn.query('INSERT INTO assignments (category, assigned_to) VALUES (?, ?) ON DUPLICATE KEY UPDATE assigned_to = ?', [cat, subadminId, subadminId]);
    }
    
    conn.release();
    res.status(201).json({ id: subadminId, message: 'Sub-admin created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/admin/reports', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const conn = await pool.getConnection();
    const [reports] = await conn.query('SELECT * FROM reports ORDER BY ts DESC');
    conn.release();
    
    res.json(reports.map(r => ({ ...r, photos: r.photos ? JSON.parse(r.photos) : [] })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/admin/reports/:id', verifyToken, verifyRole(['admin']), async (req, res) => {
  try {
    const { status, assignedTo } = req.body;
    const conn = await pool.getConnection();
    
    if (status) {
      await conn.query('UPDATE reports SET status = ? WHERE id = ?', [status, req.params.id]);
      await conn.query('UPDATE public_feed SET status = ? WHERE source_id = ?', [status, req.params.id]);
    }
    
    if (assignedTo !== undefined) {
      await conn.query('UPDATE reports SET assigned_to = ?, assigned_at = ? WHERE id = ?', [assignedTo || null, Date.now(), req.params.id]);
    }
    
    conn.release();
    res.json({ message: 'Report updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
