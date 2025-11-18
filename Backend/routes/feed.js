const express = require('express');
const pool = require('../config/database');
const router = express.Router();

router.get('/feed', async (req, res) => {
  try {
    const conn = await pool.getConnection();
    let query = 'SELECT * FROM public_feed WHERE hidden = FALSE';
    const params = [];
    
    if (req.query.category) {
      query += ' AND category = ?';
      params.push(req.query.category);
    }
    
    query += ' ORDER BY ts DESC LIMIT 100';
    const [feed] = await conn.query(query, params);
    conn.release();
    
    res.json(feed.map(r => ({ ...r, photos: r.photos ? JSON.parse(r.photos) : [] })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/feed/:id/vote', async (req, res) => {
  try {
    const { deviceId } = req.body;
    const conn = await pool.getConnection();
    
    const [existing] = await conn.query('SELECT id FROM votes WHERE user_device_id = ? AND feed_item_id = ?', [deviceId, req.params.id]);
    
    if (existing.length > 0) {
      conn.release();
      return res.status(400).json({ error: 'Already voted' });
    }
    
    await conn.query('INSERT INTO votes (user_device_id, feed_item_id) VALUES (?, ?)', [deviceId, req.params.id]);
    await conn.query('UPDATE public_feed SET votes = votes + 1 WHERE id = ?', [req.params.id]);
    
    conn.release();
    res.json({ message: 'Vote recorded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
