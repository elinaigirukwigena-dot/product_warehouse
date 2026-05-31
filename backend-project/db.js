const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

const db = pool.promise();

const initDB = async () => {
  const conn = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });
  const c = conn.promise();

  await c.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
  await c.query(`USE ${process.env.DB_NAME}`);

  await c.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL
    )
  `);

  await c.query(`
    CREATE TABLE IF NOT EXISTS Product (
      productCode INT AUTO_INCREMENT PRIMARY KEY,
      productName VARCHAR(150) NOT NULL,
      category VARCHAR(100) NOT NULL,
      quantityInStock INT NOT NULL DEFAULT 0,
      quantitySold INT NOT NULL DEFAULT 0,
      unitPrice DECIMAL(10,2) NOT NULL,
      supplierName VARCHAR(150) NOT NULL,
      dateReceived DATE NOT NULL,
      warehouseCode INT NOT NULL,
      FOREIGN KEY (warehouseCode) REFERENCES Warehouse(warehouseCode) ON UPDATE CASCADE
    )
  `);

  await c.query(`
    CREATE TABLE IF NOT EXISTS Warehouse (
      warehouseCode INT AUTO_INCREMENT PRIMARY KEY,
      warehouseName VARCHAR(150) NOT NULL,
      warehouseLocation VARCHAR(255) NOT NULL
    )
  `);

  await c.query(`
    ALTER TABLE Warehouse MODIFY warehouseCode INT AUTO_INCREMENT PRIMARY KEY
  `).catch(() => {});

  await c.query(`
    CREATE TABLE IF NOT EXISTS StockTransaction (
      transactionId INT AUTO_INCREMENT PRIMARY KEY,
      transactionDate DATE NOT NULL,
      quantityMoved INT NOT NULL,
      transactionType ENUM('Stock In','Stock Out') NOT NULL,
      productCode INT NOT NULL,
      warehouseCode INT NOT NULL,
      notes VARCHAR(255) DEFAULT NULL,
      FOREIGN KEY (productCode) REFERENCES Product(productCode) ON DELETE CASCADE,
      FOREIGN KEY (warehouseCode) REFERENCES Warehouse(warehouseCode) ON DELETE CASCADE
    )
  `);

  const bcrypt = require('bcryptjs');
  const [rows] = await c.query(`SELECT id FROM users WHERE username = 'admin'`);
  if (rows.length === 0) {
    const hashed = await bcrypt.hash('admin123', 10);
    await c.query(`INSERT INTO users (username, password) VALUES ('admin', ?)`, [hashed]);
  }

  conn.end();
  console.log('SMS Database initialized successfully');
};

module.exports = { db, initDB };
