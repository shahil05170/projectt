const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { identifier, password, role = 'citizen', city = '' } = req.body;
    const conn = await pool.getConnection();
    
    const [users] = await conn.query('SELECT * FROM users WHERE identifier = ? AND role = ?', [identifier, role]);
    conn.release();
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({
      userId: user.id,
      identifier: user.identifier,
      role: user.role,
      name: user.name
    }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.json({ token, user: { id: user.id, role: user.role, name: user.name, city: user.city } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/signup', async (req, res) => {
  try {
    const { identifier, name, city, password } = req.body;
    
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const conn = await pool.getConnection();
    const [existing] = await conn.query('SELECT id FROM users WHERE identifier = ? AND role = ?', [identifier, 'citizen']);
    
    if (existing.length > 0) {
      conn.release();
      return res.status(400).json({ error: 'Email already exists' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = 'cit-' + Math.random().toString(36).slice(2);
    
    await conn.query(
      'INSERT INTO users (id, role, identifier, name, city, password_hash) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, 'citizen', identifier, name || '', city || '', hashedPassword]
    );
    conn.release();
    
    const token = jwt.sign({
      userId,
      identifier,
      role: 'citizen',
      name: name || ''
    }, process.env.JWT_SECRET, { expiresIn: '7d' });
    
    res.status(201).json({ token, user: { id: userId, role: 'citizen', name: name || '', city: city || '' } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
