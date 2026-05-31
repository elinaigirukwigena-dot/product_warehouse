const express = require('express');
const { db } = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/', auth, async (req, res) => {
  const { productName, category, quantityInStock, unitPrice, supplierName, dateReceived, warehouseCode } = req.body;
  if (!warehouseCode) return res.status(400).json({ message: 'Warehouse is required' });
  try {
    const [result] = await db.query(
      `INSERT INTO Product (productName, category, quantityInStock, unitPrice, supplierName, dateReceived, warehouseCode)
       VALUES (?,?,?,?,?,?,?)`,
      [productName, category, quantityInStock, unitPrice, supplierName, dateReceived, warehouseCode]
    );
    res.status(201).json({ message: 'Product added', productCode: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Product ORDER BY productCode DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
