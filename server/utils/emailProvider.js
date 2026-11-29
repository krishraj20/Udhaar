const nodemailer = require('nodemailer');

/**
 * VendorLoan Tracker - Email Reminder Template & Delivery
 * Uses Nodemailer with fallback to mock logger when SMTP credentials are unset.
 */

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    // Return null to signify mock mode
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: { user, pass },
  });
}

/**
 * Generate branded HTML email matching the VendorLoan Tracker design system
 * (Off-white #F7F5EF, Sage #9CAF88, Ink #26301F, Stamp-ticket styling)
 */
function renderEmailHTML({ vendorName, title, message, amountDue, dueDate, lenderName, isOverdue }) {
  const statusBadgeColor = isOverdue ? '#B5533C' : '#9CAF88';
  const statusBadgeText = isOverdue ? 'OVERDUE' : 'UPCOMING DUE';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #F7F5EF;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #26301F;
    }
    .wrapper {
      max-width: 580px;
      margin: 30px auto;
      background: #ffffff;
      border: 2px solid #26301F;
      border-radius: 16px;
      box-shadow: 4px 4px 0px #26301F;
      overflow: hidden;
    }
    .header {
      background-color: #9CAF88;
      padding: 24px;
      border-bottom: 2px solid #26301F;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 20px;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #26301F;
      font-weight: 900;
    }
    .header p {
      margin: 4px 0 0;
      font-size: 12px;
      color: #26301F;
      opacity: 0.85;
      font-weight: 600;
    }
    .content {
      padding: 30px 24px;
      background-color: #ffffff;
    }
    .greeting {
      font-size: 15px;
      font-weight: 600;
      margin-bottom: 12px;
    }
    .msg-box {
      background-color: #F7F5EF;
      border: 1px dashed #26301F;
      border-radius: 12px;
      padding: 16px;
      margin: 16px 0;
    }
    .stamp-badge {
      display: inline-block;
      border: 2px solid ${statusBadgeColor};
      color: ${statusBadgeColor};
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.1em;
      padding: 2px 8px;
      text-transform: uppercase;
      border-radius: 4px;
      margin-bottom: 8px;
    }
    .amount {
      font-size: 28px;
      font-weight: 900;
      color: #26301F;
      margin: 4px 0;
    }
    .details-row {
      font-size: 13px;
      color: #26301F;
      opacity: 0.8;
      margin-top: 4px;
    }
    .btn {
      display: inline-block;
      margin-top: 20px;
      background-color: #9CAF88;
      color: #26301F;
      font-size: 13px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      padding: 12px 24px;
      border: 2px solid #26301F;
      border-radius: 9999px;
      box-shadow: 3px 3px 0px #26301F;
      text-decoration: none;
    }
    .footer {
      background-color: #E4EBDB;
      padding: 16px 24px;
      border-top: 1px solid #26301F;
      font-size: 11px;
      color: #26301F;
      opacity: 0.75;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>VendorLoan Tracker</h1>
      <p>Micro-loan & Sales Companion for Small Vendors</p>
    </div>
    <div class="content">
      <div class="greeting">Namaste, ${vendorName || 'Vendor'}!</div>
      <p style="font-size: 14px; line-height: 1.5; margin: 0 0 16px;">
        ${message}
      </p>

      <div class="msg-box">
        <span class="stamp-badge">${statusBadgeText}</span>
        <div class="amount">₹${Number(amountDue || 0).toLocaleString('en-IN')}</div>
        <div class="details-row"><strong>Lender:</strong> ${lenderName || 'Loan'}</div>
        <div class="details-row"><strong>Due Date:</strong> ${dueDate || 'Today'}</div>
      </div>

      <div style="text-align: center;">
        <a href="http://localhost:5173/dashboard" class="btn">View Dashboard & Pay →</a>
      </div>
    </div>
    <div class="footer">
      This is an automated payment reminder sent according to your VendorLoan notification preferences.<br>
      To adjust notification settings, visit your Settings page.
    </div>
  </div>
</body>
</html>
  `;
}

async function sendEmail({ to, subject, html, text }) {
  const transporter = createTransporter();

  if (!transporter) {
    console.log(`\n📧 [EMAIL MOCK DELIVERY]`);
    console.log(`   To: ${to}`);
    console.log(`   Subject: "${subject}"`);
    console.log(`   Preview: "${text ? text.slice(0, 100) : 'HTML Template'}"\n`);
    return {
      success: true,
      provider: 'mock',
      messageId: `mock-email-${Date.now()}`,
    };
  }

  try {
    const from = process.env.SMTP_FROM || '"VendorLoan Tracker" <reminders@vendorloantracker.com>';
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text: text || subject,
      html,
    });

    console.log(`📧 Email delivered to ${to} (MessageId: ${info.messageId})`);
    return {
      success: true,
      provider: 'smtp',
      messageId: info.messageId,
    };
  } catch (err) {
    console.error('Nodemailer SMTP Error:', err.message);
    return {
      success: false,
      provider: 'smtp',
      error: err.message,
    };
  }
}

module.exports = {
  sendEmail,
  renderEmailHTML,
};

