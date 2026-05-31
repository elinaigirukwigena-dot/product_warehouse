const express = require('express');
const { db } = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

const joinQuery = `
  SELECT t.transactionId, t.transactionDate, t.quantityMoved, t.transactionType,
         p.productCode, p.productName, p.category, p.unitPrice, p.quantityInStock,
         w.warehouseCode, w.warehouseName, w.warehouseLocation
  FROM StockTransaction t
  JOIN Product p ON t.productCode = p.productCode
  JOIN Warehouse w ON t.warehouseCode = w.warehouseCode
`;

// Create
router.post('/', auth, async (req, res) => {
  const { transactionDate, quantityMoved, transactionType, productCode, warehouseCode } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO StockTransaction (transactionDate, quantityMoved, transactionType, productCode, warehouseCode)
       VALUES (?,?,?,?,?)`,
      [transactionDate, quantityMoved, transactionType, productCode, warehouseCode]
    );
    res.status(201).json({ message: 'Transaction recorded', transactionId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Read all
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query(joinQuery + ' ORDER BY t.transactionDate DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Read one
router.get('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(joinQuery + ' WHERE t.transactionId = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Transaction not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update
router.put('/:id', auth, async (req, res) => {
  const { transactionDate, quantityMoved, transactionType, productCode, warehouseCode } = req.body;
  try {
    await db.query(
      `UPDATE StockTransaction SET transactionDate=?, quantityMoved=?, transactionType=?,
       productCode=?, warehouseCode=? WHERE transactionId=?`,
      [transactionDate, quantityMoved, transactionType, productCode, warehouseCode, req.params.id]
    );
    res.json({ message: 'Transaction updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.query('DELETE FROM StockTransaction WHERE transactionId = ?', [req.params.id]);
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── Reports ──────────────────────────────────────────────

const buildReport = async (whereClause, params) => {
  const [rows] = await db.query(joinQuery + whereClause + ' ORDER BY t.transactionDate DESC', params);
  const stockIn  = rows.filter(r => r.transactionType === 'Stock In').reduce((s, r) => s + r.quantityMoved, 0);
  const stockOut = rows.filter(r => r.transactionType === 'Stock Out').reduce((s, r) => s + r.quantityMoved, 0);
  return { transactions: rows, stockIn, stockOut, total: rows.length };
};

router.get('/reports/daily', auth, async (req, res) => {
  try {
    const data = await buildReport(' WHERE DATE(t.transactionDate) = CURDATE()', []);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/reports/weekly', auth, async (req, res) => {
  try {
    const data = await buildReport(' WHERE YEARWEEK(t.transactionDate,1) = YEARWEEK(CURDATE(),1)', []);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/reports/monthly', auth, async (req, res) => {
  try {
    const data = await buildReport(
      ' WHERE MONTH(t.transactionDate)=MONTH(CURDATE()) AND YEAR(t.transactionDate)=YEAR(CURDATE())', []
    );
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
