const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// DB connection config - adjust in .env
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'finance_master',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper: send DB errors neatly
function handleError(res, err) {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
}

/* ================== Categories (ma_cat) ================== */
// GET all categories
app.get('/api/cats', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ma_cat ORDER BY cat_id');
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET single
app.get('/api/cats/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ma_cat WHERE cat_id = ?', [req.params.id]);
    res.json(rows[0] || null);
  } catch (err) { handleError(res, err); }
});

// CREATE
app.post('/api/cats', async (req, res) => {
  try {
    const { cat_code, cat_name, cat_description = '', cat_active = 1 } = req.body;
    const [result] = await pool.query(
      'INSERT INTO ma_cat (cat_code, cat_name, cat_description, cat_active) VALUES (?, ?, ?, ?)',
      [cat_code, cat_name, cat_description, cat_active]
    );
    const [row] = await pool.query('SELECT * FROM ma_cat WHERE cat_id = ?', [result.insertId]);
    res.status(201).json(row[0]);
  } catch (err) { handleError(res, err); }
});

// UPDATE
app.put('/api/cats/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { cat_code, cat_name, cat_description = '', cat_active = 1 } = req.body;
    await pool.query(
      'UPDATE ma_cat SET cat_code = ?, cat_name = ?, cat_description = ?, cat_active = ? WHERE cat_id = ?',
      [cat_code, cat_name, cat_description, cat_active, id]
    );
    const [row] = await pool.query('SELECT * FROM ma_cat WHERE cat_id = ?', [id]);
    res.json(row[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE
app.delete('/api/cats/:id', async (req, res) => {
  try {
    const id = req.params.id;
    // Attempt delete (FK restrict may fail)
    await pool.query('DELETE FROM ma_cat WHERE cat_id = ?', [id]);
    res.json({ success: true });
  } catch (err) { handleError(res, err); }
});

/* ================== Heads (ma_cah) ================== */
// GET all heads (with category name and parent name)
app.get('/api/cahs', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.*, cat.cat_name, parent.cah_name AS parent_name
      FROM ma_cah c
      LEFT JOIN ma_cat cat ON c.cah_catid = cat.cat_id
      LEFT JOIN ma_cah parent ON c.cah_pcaid = parent.cah_id
      ORDER BY c.cah_id
    `);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET single
app.get('/api/cahs/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ma_cah WHERE cah_id = ?', [req.params.id]);
    res.json(rows[0] || null);
  } catch (err) { handleError(res, err); }
});

// CREATE
app.post('/api/cahs', async (req, res) => {
  try {
    const {
      cah_catid, cah_code, cah_name, cah_description = '', cah_active = 1,
      cah_pcaid = null, cah_subcahids = null, cah_groupby = 0, cah_prefix = '', cah_startno = 1, cah_nowidth = 1
    } = req.body;
    const [result] = await pool.query(
      `INSERT INTO ma_cah (cah_catid, cah_code, cah_name, cah_description, cah_active, cah_pcaid, cah_subcahids, cah_groupby, cah_prefix, cah_startno, cah_nowidth)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cah_catid, cah_code, cah_name, cah_description, cah_active, cah_pcaid, cah_subcahids, cah_groupby, cah_prefix, cah_startno, cah_nowidth]
    );
    const [row] = await pool.query('SELECT * FROM ma_cah WHERE cah_id = ?', [result.insertId]);
    res.status(201).json(row[0]);
  } catch (err) { handleError(res, err); }
});

// UPDATE
app.put('/api/cahs/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const {
      cah_catid, cah_code, cah_name, cah_description = '', cah_active = 1,
      cah_pcaid = null, cah_subcahids = null, cah_groupby = 0, cah_prefix = '', cah_startno = 1, cah_nowidth = 1
    } = req.body;
    await pool.query(
      `UPDATE ma_cah SET cah_catid=?, cah_code=?, cah_name=?, cah_description=?, cah_active=?, cah_pcaid=?, cah_subcahids=?, cah_groupby=?, cah_prefix=?, cah_startno=?, cah_nowidth=? WHERE cah_id=?`,
      [cah_catid, cah_code, cah_name, cah_description, cah_active, cah_pcaid, cah_subcahids, cah_groupby, cah_prefix, cah_startno, cah_nowidth, id]
    );
    const [row] = await pool.query('SELECT * FROM ma_cah WHERE cah_id = ?', [id]);
    res.json(row[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE
app.delete('/api/cahs/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await pool.query('DELETE FROM ma_cah WHERE cah_id = ?', [id]);
    res.json({ success: true });
  } catch (err) { handleError(res, err); }
});

/* ================== Ledgers (ma_cal) ================== */
// GET all ledgers (with cah and category names)
app.get('/api/cals', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT l.*, h.cah_name, cat.cat_name
      FROM ma_cal l
      LEFT JOIN ma_cah h ON l.cal_cahid = h.cah_id
      LEFT JOIN ma_cat cat ON h.cah_catid = cat.cat_id
      ORDER BY l.cal_id
    `);
    res.json(rows);
  } catch (err) { handleError(res, err); }
});

// GET single
app.get('/api/cals/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM ma_cal WHERE cal_id = ?', [req.params.id]);
    res.json(rows[0] || null);
  } catch (err) { handleError(res, err); }
});

// CREATE
app.post('/api/cals', async (req, res) => {
  try {
    const {
      cal_cahid, cal_code, cal_name, cal_description = '', cal_active = 1,
      cal_drcr = 'DR', cal_distrreqd = 0, cal_isbank = 0, cal_iscash = 0, cal_isapproved = 1
    } = req.body;
    const [result] = await pool.query(
      `INSERT INTO ma_cal (cal_cahid, cal_code, cal_name, cal_description, cal_active, cal_drcr, cal_distrreqd, cal_isbank, cal_iscash, cal_isapproved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cal_cahid, cal_code, cal_name, cal_description, cal_active, cal_drcr, cal_distrreqd, cal_isbank, cal_iscash, cal_isapproved]
    );
    const [row] = await pool.query('SELECT * FROM ma_cal WHERE cal_id = ?', [result.insertId]);
    res.status(201).json(row[0]);
  } catch (err) { handleError(res, err); }
});

// UPDATE
app.put('/api/cals/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const {
      cal_cahid, cal_code, cal_name, cal_description = '', cal_active = 1,
      cal_drcr = 'DR', cal_distrreqd = 0, cal_isbank = 0, cal_iscash = 0, cal_isapproved = 1
    } = req.body;
    await pool.query(
      `UPDATE ma_cal SET cal_cahid=?, cal_code=?, cal_name=?, cal_description=?, cal_active=?, cal_drcr=?, cal_distrreqd=?, cal_isbank=?, cal_iscash=?, cal_isapproved=? WHERE cal_id=?`,
      [cal_cahid, cal_code, cal_name, cal_description, cal_active, cal_drcr, cal_distrreqd, cal_isbank, cal_iscash, cal_isapproved, id]
    );
    const [row] = await pool.query('SELECT * FROM ma_cal WHERE cal_id = ?', [id]);
    res.json(row[0]);
  } catch (err) { handleError(res, err); }
});

// DELETE
app.delete('/api/cals/:id', async (req, res) => {
  try {
    const id = req.params.id;
    await pool.query('DELETE FROM ma_cal WHERE cal_id = ?', [id]);
    res.json({ success: true });
  } catch (err) { handleError(res, err); }
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server listening on ${port}`));
