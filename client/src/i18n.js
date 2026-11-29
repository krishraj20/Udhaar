import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      // Navigation
      nav_home: 'Home',
      nav_dashboard: 'Dashboard',
      nav_loans: 'Loans',
      nav_repayments: 'Repayments',
      nav_sales: 'Sales',
      nav_insights: 'Insights',
      nav_reports: 'Reports',
      nav_settings: 'Settings',
      nav_help: 'Help',
      nav_login: 'Login',
      nav_register: 'Get Started',
      nav_logout: 'Logout',

      // Common Plain Wording
      money_you_owe: 'Money you owe',
      money_you_earned_today: 'Money you earned today',
      total_borrowed: 'Total borrowed',
      total_repaid: 'Total repaid',
      balance_due: 'Balance due',
      next_due: 'Next due',
      overdue: 'Overdue',
      paid: 'Paid',
      pending: 'Pending',
      safe: 'Safe',
      watch: 'Watch',
      risky: 'Risky',

      // Quick Actions
      btn_record_payment: '+ Record Repayment',
      btn_log_sales: '+ Log Daily Sales',
      btn_add_loan: '+ Add New Loan',
      btn_download_pdf: 'Download PDF ↓',
      btn_download_excel: 'Download Excel ↓',
      btn_preview: 'Preview Report',

      // Headers & Subtitles
      app_tagline: 'Track your loans. Protect your business.',
      dashboard_subtitle: 'Your loan pulse and daily earnings at a glance.',
      loans_title: 'My Micro-Loans',
      loans_subtitle: 'All your borrowing records, balances, and installment plans.',
      repayments_title: 'Repayment Records',
      repayments_subtitle: 'History of all payments made toward your active and closed loans.',
      sales_title: 'Daily Cashbook',
      sales_subtitle: 'Track everyday sales and stall expenses in seconds.',
      insights_title: 'Smart Insights',
      insights_subtitle: 'Plain-language health, credit score, and what-if calculations.',
      reports_title: 'Reports & Certificates',
      reports_subtitle: 'Generate bank statements, tax records, and proof of repayment.',
      settings_title: 'Settings',
      settings_subtitle: 'Manage your profile, automated reminders, and language.',
      help_title: 'Help & FAQ',
      help_subtitle: 'Answers to common questions about using VendorLoan Tracker.',
    },
  },
  hi: {
    translation: {
      // Navigation
      nav_home: 'होम',
      nav_dashboard: 'डैशबोर्ड',
      nav_loans: 'लोन',
      nav_repayments: 'किस्त भुगतान',
      nav_sales: 'दैनिक बिक्री',
      nav_insights: 'स्मार्ट समझ',
      nav_reports: 'रिपोर्ट्स',
      nav_settings: 'सेटिंग्स',
      nav_help: 'सहायता',
      nav_login: 'लॉग इन',
      nav_register: 'शुरू करें',
      nav_logout: 'लॉग आउट',

      // Common Plain Wording
      money_you_owe: 'उधार की कुल राशि',
      money_you_earned_today: 'आज की कमाई',
      total_borrowed: 'कुल लिया गया उधार',
      total_repaid: 'कुल चुकाई गई रकम',
      balance_due: 'बकाया किस्त राशि',
      next_due: 'अगली किस्त',
      overdue: 'अतिदेय (तारीख निकली)',
      paid: 'भुगतान सफल',
      pending: 'लंबित',
      safe: 'सुरक्षित',
      watch: 'सावधानी रखें',
      risky: 'जोखिम भरा',

      // Quick Actions
      btn_record_payment: '+ किस्त जमा दर्ज करें',
      btn_log_sales: '+ आज की बिक्री दर्ज करें',
      btn_add_loan: '+ नया लोन जोड़ें',
      btn_download_pdf: 'PDF डाउनलोड करें ↓',
      btn_download_excel: 'Excel डाउनलोड करें ↓',
      btn_preview: 'रिपोर्ट देखें',

      // Headers & Subtitles
      app_tagline: 'अपने लोन को ट्रैक करें। अपने व्यापार को सुरक्षित रखें।',
      dashboard_subtitle: 'आपके लोन की स्थिति और आज की कमाई का पूरा ब्योरा।',
      loans_title: 'मेरे माइक्रो-लोन',
      loans_subtitle: 'आपके सभी ऋण, ब्याज दर और भुगतान तारीखें एक जगह।',
      repayments_title: 'भुगतान इतिहास',
      repayments_subtitle: 'अब तक जमा की गई सभी किस्तों का पूरा रिकॉर्ड।',
      sales_title: 'दैनिक बिक्री खाता',
      sales_subtitle: 'हर रोज़ की दुकान की बिक्री और ख़र्च आसानी से लिखें।',
      insights_title: 'स्मार्ट समझ',
      insights_subtitle: 'आसान भाषा में आपके व्यापार की वित्तीय स्थिति और स्कोर।',
      reports_title: 'रिपोर्ट और प्रमाण-पत्र',
      reports_subtitle: 'बैंक और स्व-सहायता समूह (SHG) के लिए आधिकारिक दस्तावेज।',
      settings_title: 'सेटिंग्स',
      settings_subtitle: 'अपनी प्रोफ़ाइल, SMS/ईमेल रिमाइंडर और भाषा बदलें।',
      help_title: 'सहायता और सामान्य प्रश्न',
      help_subtitle: 'VendorLoan Tracker से जुड़े अक्सर पूछे जाने वाले सवाल।',
    },
  },
};

const savedLanguage = localStorage.getItem('vlt_lang') || 'en';

i18n.use(initReactI18next).init({
  resources,
  lng: savedLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;

