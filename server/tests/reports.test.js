const assert = require('assert');
const { initDB, queryOne } = require('../db');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');
const reportsRouter = require('../routes/reports');
const { Writable } = require('stream');

console.log('--- Running Reports Generator Unit Tests ---');

// Mock response stream for binary and JSON outputs
function createMockRes() {
  const chunks = [];
  const headers = {};
  const res = new Writable({
    write(chunk, encoding, callback) {
      chunks.push(chunk);
      callback();
    },
  });

  res.statusCode = 200;
  res.headers = headers;
  res.setHeader = (k, v) => {
    headers[k.toLowerCase()] = v;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    res.end();
  };
  res.getBuffer = () => Buffer.concat(chunks);
  return res;
}

async function runTests() {
  await initDB();

  let user = queryOne(`SELECT id, name, phone FROM users LIMIT 1`);
  assert.ok(user, 'User exists in test DB');

  const token = jwt.sign({ userId: user.id, phone: user.phone }, JWT_SECRET, { expiresIn: '1d' });

  // 1. Test Reports Preview Endpoint
  const reqPreview = {
    method: 'GET',
    url: '/preview?type=proof',
    query: { type: 'proof' },
    headers: { authorization: `Bearer ${token}` },
  };
  const resPreview = createMockRes();

  await new Promise((resolve, reject) => {
    reportsRouter.handle(reqPreview, resPreview, (err) => (err ? reject(err) : resolve()));
    resPreview.on('finish', resolve);
  });

  assert.equal(resPreview.statusCode, 200);
  assert.ok(resPreview.body, 'Preview must return JSON');
  assert.equal(resPreview.body.type, 'proof');
  console.log('  ✔ PASS: GET /api/reports/preview generates live proof summary');

  // 2. Test Income Proof PDF Stream
  const reqProof = {
    method: 'GET',
    url: '/income-proof?format=pdf',
    headers: { authorization: `Bearer ${token}` },
  };
  const resProof = createMockRes();

  await new Promise((resolve, reject) => {
    reportsRouter.handle(reqProof, resProof, (err) => (err ? reject(err) : resolve()));
    resProof.on('finish', resolve);
  });

  assert.equal(resProof.statusCode, 200);
  assert.equal(resProof.headers['content-type'], 'application/pdf');
  const proofPdfBuf = resProof.getBuffer();
  assert.ok(proofPdfBuf.length > 500, 'Proof PDF must contain binary bytes');
  // Check PDF magic bytes '%PDF'
  assert.equal(proofPdfBuf.slice(0, 4).toString(), '%PDF');
  console.log(`  ✔ PASS: GET /api/reports/income-proof generates valid PDF (${proofPdfBuf.length} bytes)`);

  // 3. Test Sales Profit Report (PDF and Excel)
  const reqSalesPdf = {
    method: 'GET',
    url: '/sales-profit?format=pdf',
    headers: { authorization: `Bearer ${token}` },
  };
  const resSalesPdf = createMockRes();

  await new Promise((resolve, reject) => {
    reportsRouter.handle(reqSalesPdf, resSalesPdf, (err) => (err ? reject(err) : resolve()));
    resSalesPdf.on('finish', resolve);
  });

  assert.equal(resSalesPdf.statusCode, 200);
  assert.equal(resSalesPdf.headers['content-type'], 'application/pdf');
  const salesPdfBuf = resSalesPdf.getBuffer();
  assert.equal(salesPdfBuf.slice(0, 4).toString(), '%PDF');
  console.log(`  ✔ PASS: GET /api/reports/sales-profit generates PDF (${salesPdfBuf.length} bytes)`);

  const reqSalesXlsx = {
    method: 'GET',
    url: '/sales-profit?format=excel',
    query: { format: 'excel' },
    headers: { authorization: `Bearer ${token}` },
  };
  const resSalesXlsx = createMockRes();

  await new Promise((resolve, reject) => {
    reportsRouter.handle(reqSalesXlsx, resSalesXlsx, (err) => (err ? reject(err) : resolve()));
    resSalesXlsx.on('finish', resolve);
  });

  assert.equal(resSalesXlsx.statusCode, 200);
  const xlsxBuf = resSalesXlsx.getBuffer();
  assert.ok(xlsxBuf.length > 1000, 'Excel file must contain binary bytes');
  // Check zip magic bytes 'PK' (Excel xlsx format)
  assert.equal(xlsxBuf.slice(0, 2).toString(), 'PK');
  console.log(`  ✔ PASS: GET /api/reports/sales-profit generates styled XLSX spreadsheet (${xlsxBuf.length} bytes)`);

  console.log('\nResults: 4 passed, 0 failed.');
}

runTests().catch((err) => {
  console.error('Reports test error:', err);
  process.exit(1);
});
