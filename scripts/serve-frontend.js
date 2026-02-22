#!/usr/bin/env node
/**
 * Serves the mini API tester frontend on ADMIN_PORT (default 5222).
 * Run: npm run frontend
 */
require('dotenv').config();
const path = require('path');
const express = require('express');

const PORT = process.env.ADMIN_PORT || 5222;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

const app = express();
app.use(express.static(FRONTEND_DIR));

app.listen(PORT, () => {
  console.log(`API Tester frontend: http://localhost:${PORT}`);
  console.log(`API base: http://localhost:${process.env.USER_PORT || 5111}/api`);
});
