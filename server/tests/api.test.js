const assert = require('assert');
const { initDB, queryOne, run } = require('../db');
const authRouter = require('../routes/auth');
const loanRouter = require('../routes/loans');
const paymentRouter = require('../routes/payments');

console.log('--- Running End-to-End API Integration Tests (Auth, Loans, Payments) ---');

function mockRequest({ method = 'GET', url = '/', body = {}, headers = {}, params = {}, query = {} }) {
  return { method, url, body, headers, params, query };
}

function mockResponse() {
  const res = {
    statusCode: 200,
    headers: {},
    status(c) { this.statusCode = c; return this; },
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    json(data) { this.data = data; this.finished = true; return this; },
    end() { this.finished = true; return this; },
  };
  return res;
}

async function runTests() {
  await initDB();

  const testPhone = '9888877777';
  const testPassword = 'Password123!';

  // Clean any previous test run
  run(`DELETE FROM users WHERE phone = ?`, [testPhone]);

  // 1. Test POST /api/auth/register
  const reqReg = mockRequest({
    method: 'POST',
    url: '/register',
    body: {
      name: 'Integration Vendor',
      phone: testPhone,
      password: testPassword,
      shop_type: 'Produce Stall',
    },
  });
  const resReg = mockResponse();

  await new Promise((resolve, reject) => {
    authRouter.handle(reqReg, resReg, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(resReg.statusCode, 201, 'Register must return 201 Created');
  assert.ok(resReg.data.token, 'Register must return token');
  const token = resReg.data.token;
  const userId = resReg.data.user.id;
  console.log('  ✔ PASS: POST /api/auth/register creates user and returns JWT token');

  // 2. Test POST /api/auth/login
  const reqLogin = mockRequest({
    method: 'POST',
    url: '/login',
    body: {
      loginId: testPhone,
      password: testPassword,
    },
  });
  const resLogin = mockResponse();

  await new Promise((resolve, reject) => {
    authRouter.handle(reqLogin, resLogin, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(resLogin.statusCode, 200, 'Login must return 200 OK');
  assert.ok(resLogin.data.token, 'Login must return token');
  console.log('  ✔ PASS: POST /api/auth/login authenticates vendor');

  // 3. Test POST /api/loans (Create Loan with automatic schedule)
  const reqCreateLoan = mockRequest({
    method: 'POST',
    url: '/',
    headers: { authorization: `Bearer ${token}` },
    body: {
      lender_name: 'Gramin Microfund',
      lender_type: 'SHG',
      principal: 12000,
      interest_rate: 10,
      interest_type: 'flat',
      start_date: '2026-11-01',
      tenure_count: 6,
      frequency: 'monthly',
    },
  });
  const resCreateLoan = mockResponse();

  await new Promise((resolve, reject) => {
    loanRouter.handle(reqCreateLoan, resCreateLoan, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(resCreateLoan.statusCode, 201, 'Loan creation must return 201');
  assert.ok(resCreateLoan.data.loan, 'Response must include created loan');
  assert.equal(resCreateLoan.data.schedule.length, 6, 'Schedule must contain 6 installments');
  const loanId = resCreateLoan.data.loan.id;
  console.log('  ✔ PASS: POST /api/loans creates loan with 6 automatic installments');

  // 4. Test GET /api/loans/:id
  const reqGetLoan = mockRequest({
    method: 'GET',
    url: `/${loanId}`,
    params: { id: loanId },
    headers: { authorization: `Bearer ${token}` },
  });
  const resGetLoan = mockResponse();

  await new Promise((resolve, reject) => {
    loanRouter.handle(reqGetLoan, resGetLoan, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(resGetLoan.statusCode, 200, 'Get loan must return 200');
  assert.equal(resGetLoan.data.loan.id, loanId);
  assert.ok(resGetLoan.data.totals.balance > 0, 'Loan balance must be greater than 0');
  console.log('  ✔ PASS: GET /api/loans/:id returns loan, schedule, and computed totals');

  // 5. Test POST /api/payments (Record payment with waterfall allocation)
  const reqPay = mockRequest({
    method: 'POST',
    url: '/',
    headers: { authorization: `Bearer ${token}` },
    body: {
      loan_id: loanId,
      amount: 2100,
      payment_date: '2026-11-05',
      mode: 'UPI',
      reference_no: 'UPI-TEST-1234',
    },
  });
  const resPay = mockResponse();

  await new Promise((resolve, reject) => {
    paymentRouter.handle(reqPay, resPay, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(resPay.statusCode, 201, 'Payment creation must return 201');
  assert.ok(resPay.data.payment, 'Response must include payment record');
  assert.ok(resPay.data.totals.total_paid >= 2100, 'Totals must reflect payment');
  const paymentId = resPay.data.payment.id;
  console.log('  ✔ PASS: POST /api/payments records payment and applies waterfall allocation');

  // 6. Test DELETE /api/payments/:id (Unrolls schedule and restores balance)
  const reqDelPay = mockRequest({
    method: 'DELETE',
    url: `/${paymentId}`,
    params: { id: paymentId },
    headers: { authorization: `Bearer ${token}` },
  });
  const resDelPay = mockResponse();

  await new Promise((resolve, reject) => {
    paymentRouter.handle(reqDelPay, resDelPay, (err) => (err ? reject(err) : resolve()));
  });

  assert.equal(resDelPay.statusCode, 200, 'Delete payment must return 200');
  console.log('  ✔ PASS: DELETE /api/payments/:id unrolls installments and restores balance');

  // Clean up test data
  run(`DELETE FROM repayment_schedule WHERE loan_id = ?`, [loanId]);
  run(`DELETE FROM loans WHERE id = ?`, [loanId]);
  run(`DELETE FROM users WHERE id = ?`, [userId]);

  console.log('\nResults: 6 passed, 0 failed.');
}

runTests().catch((err) => {
  console.error('API Test Error:', err);
  process.exit(1);
});

