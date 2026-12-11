/**
 * VendorLoan Tracker - SMS Provider Interface
 * Supports 'mock' provider (default for testing/demo) and live providers (Twilio).
 */

class MockSMSProvider {
  async sendSMS({ to, message, loan_id, schedule_id }) {
    console.log(`\n📱 [SMS MOCK DELIVERY]`);
    console.log(`   To: +91 ${to}`);
    console.log(`   Message: "${message}"`);
    console.log(`   Schedule ID: ${schedule_id || 'N/A'}\n`);

    return {
      success: true,
      provider: 'mock',
      messageId: `mock-sms-${Date.now()}`,
    };
  }
}

class TwilioSMSProvider {
  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  async sendSMS({ to, message, loan_id, schedule_id }) {
    const hasValidCreds =
      this.accountSid &&
      this.authToken &&
      this.fromNumber &&
      !this.accountSid.startsWith('your_') &&
      !this.authToken.startsWith('your_') &&
      !this.fromNumber.startsWith('your_');

    if (!hasValidCreds) {
      console.warn('⚠️ Twilio credentials missing in .env. Falling back to MockSMSProvider.');
      const fallback = new MockSMSProvider();
      return fallback.sendSMS({ to, message, loan_id, schedule_id });
    }

    try {
      const formattedTo = to.startsWith('+') ? to : `+91${to.replace(/^0+/, '')}`;
      const url = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`;

      const params = new URLSearchParams();
      params.append('To', formattedTo);
      params.append('From', this.fromNumber);
      params.append('Body', message);

      const authHeader = 'Basic ' + Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64');

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Twilio SMS failed to send');
      }

      return {
        success: true,
        provider: 'twilio',
        messageId: data.sid,
      };
    } catch (err) {
      console.error('Twilio SMS Error:', err.message);
      return {
        success: false,
        provider: 'twilio',
        error: err.message,
      };
    }
  }
}

function getSMSProvider() {
  const provider = (process.env.SMS_PROVIDER || 'mock').toLowerCase();
  if (provider === 'twilio') {
    return new TwilioSMSProvider();
  }
  return new MockSMSProvider();
}

module.exports = {
  getSMSProvider,
  MockSMSProvider,
  TwilioSMSProvider,
};

