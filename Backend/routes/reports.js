const express = require('express');
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const router = express.Router();

router.post('/reports', verifyToken, async (req, res) => {
  try {
    const { category, severity, title, description, locationNote, location, photos, anonymous, contact, encryptedPayload } = req.body;
    const conn = await pool.getConnection();
    
    const reportId = 'rpt-' + Math.random().toString(36).slice(2);
    const ts = Date.now();
    
    const [assignment] = await conn.query('SELECT assigned_to FROM assignments WHERE category = ?', [category]);
    const assignedTo = assignment.length > 0 ? assignment[0].assigned_to : null;
    
    await conn.query(
      'INSERT INTO reports (id, user_id, category, severity, title, description, location_note, location_lat, location_lng, has_media, photos, anonymous, contact_email, contact_phone, encrypted, ts, assigned_to, assigned_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [reportId, req.user.userId, category, severity, title, description, locationNote || '', location?.lat || null, location?.lng || null, photos && photos.length > 0, JSON.stringify(photos || []), anonymous || false, contact?.email || '', contact?.phone || '', !!encryptedPayload, ts, assignedTo, assignedTo ? ts : null]
    );
    
    // Sync to public feed
    const feedId = reportId;
    await conn.query(
      'INSERT INTO public_feed (id, source_id, category, severity, status, title, description, location_note, location_lat, location_lng, has_media, photos, reporter, ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [feedId, reportId, category, severity, 'pending', title, description, locationNote || '', location?.lat || null, location?.lng || null, photos && photos.length > 0, JSON.stringify(photos || []), 'Anonymous Citizen', ts]
    );
    
    conn.release();
    res.status(201).json({ id: reportId, message: 'Report created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/reports', verifyToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    let query = 'SELECT * FROM reports WHERE user_id = ?';
    const params = [req.user.userId];
    
    if (req.query.category) {
      query += ' AND category = ?';
      params.push(req.query.category);
    }
    if (req.query.status) {
      query += ' AND status = ?';
      params.push(req.query.status);
    }
    
    query += ' ORDER BY ts DESC';
    const [reports] = await conn.query(query, params);
    conn.release();
    
    res.json(reports.map(r => ({ ...r, photos: r.photos ? JSON.parse(r.photos) : [] })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/reports/:id', verifyToken, async (req, res) => {
  try {
    const { status } = req.body;
    const conn = await pool.getConnection();
    
    await conn.query('UPDATE reports SET status = ? WHERE id = ? AND user_id = ?', [status, req.params.id, req.user.userId]);
    await conn.query('UPDATE public_feed SET status = ? WHERE source_id = ?', [status, req.params.id]);
    
    conn.release();
    res.json({ message: 'Report updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/reports/:id', verifyToken, async (req, res) => {
  try {
    const conn = await pool.getConnection();
    
    await conn.query('DELETE FROM reports WHERE id = ? AND user_id = ?', [req.params.id, req.user.userId]);
    await conn.query('DELETE FROM public_feed WHERE source_id = ?', [req.params.id]);
    
    conn.release();
    res.json({ message: 'Report deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
