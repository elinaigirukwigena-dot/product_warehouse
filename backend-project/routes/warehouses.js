const express = require('express');
const { db } = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/', auth, async (req, res) => {
  const { warehouseName, warehouseLocation } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO Warehouse (warehouseName, warehouseLocation) VALUES (?,?)`,
      [warehouseName, warehouseLocation]
    );
    res.status(201).json({ message: 'Warehouse added', warehouseCode: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Warehouse ORDER BY warehouseCode DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
