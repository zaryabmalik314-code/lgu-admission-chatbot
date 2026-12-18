/**
 * Daily leads email report — sends new chatbot leads to Zishan at 9 AM PKT.
 *
 * Required env vars:
 *   SMTP_USER       — Gmail address (e.g. yourname@gmail.com)
 *   SMTP_PASS       — Gmail App Password (not your regular password)
 *   LEADS_REPORT_TO — recipient email (Zishan's)
 */
import cron from 'node-cron';
import nodemailer from 'nodemailer';
import { getLeads } from './leads.mjs';

const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const REPORT_TO = process.env.LEADS_REPORT_TO;

let lastSentDate = null;

function isConfigured() {
  return !!(SMTP_USER && SMTP_PASS && REPORT_TO);
}

function createTransport() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

function formatDate(d) {
  return d.toLocaleDateString('en-PK', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

async function buildReport() {
  const leads = await getLeads();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  const newLeads = leads.filter((l) => l.at && l.at.slice(0, 10) >= yesterdayStr);
  const totalLeads = leads.length;

  let html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #1a5632; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0;">LGU Admissions Chatbot — Daily Leads Report</h2>
        <p style="margin: 5px 0 0; opacity: 0.9;">${formatDate(now)}</p>
      </div>
      <div style="padding: 20px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
        <div style="display: flex; gap: 20px; margin-bottom: 20px;">
          <div style="flex: 1; background: #f0f7f3; padding: 15px; border-radius: 8px; text-align: center;">
            <div style="font-size: 28px; font-weight: bold; color: #1a5632;">${newLeads.length}</div>
            <div style="font-size: 12px; color: #666;">New Leads (24h)</div>
          </div>
          <div style="flex: 1; background: #f0f7f3; padding: 15px; border-radius: 8px; text-align: center;">
            <div style="font-size: 28px; font-weight: bold; color: #1a5632;">${totalLeads}</div>
            <div style="font-size: 12px; color: #666;">Total Leads</div>
          </div>
        </div>`;

  if (newLeads.length > 0) {
    html += `
        <h3 style="color: #1a5632; margin-top: 0;">New Leads (Last 24 Hours)</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="background: #f5f5f5;">
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ddd;">#</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ddd;">Name</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ddd;">Phone</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ddd;">Program Interest</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #ddd;">Date</th>
            </tr>
          </thead>
          <tbody>`;

    newLeads.forEach((l, i) => {
      const bg = i % 2 === 0 ? '#fff' : '#fafafa';
      html += `
            <tr style="background: ${bg};">
              <td style="padding: 8px 10px; border-bottom: 1px solid #eee;">${i + 1}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #eee;">${l.name || '—'}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #eee;">${l.phone || '—'}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #eee;">${l.program || '—'}</td>
              <td style="padding: 8px 10px; border-bottom: 1px solid #eee;">${l.at ? new Date(l.at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }) : '—'}</td>
            </tr>`;
    });

    html += `
          </tbody>
        </table>`;
  } else {
    html += `
        <p style="color: #666; text-align: center; padding: 20px;">No new leads in the last 24 hours.</p>`;
  }

  if (totalLeads > 0 && leads.length > newLeads.length) {
    const older = leads.slice(-Math.min(5, leads.length)).reverse();
    html += `
        <h3 style="color: #1a5632; margin-top: 25px;">Recent Leads (All Time — Last 5)</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <thead>
            <tr style="background: #f5f5f5;">
              <th style="padding: 8px; text-align: left; border-bottom: 2px solid #ddd;">Name</th>
              <th style="padding: 8px; text-align: left; border-bottom: 2px solid #ddd;">Phone</th>
              <th style="padding: 8px; text-align: left; border-bottom: 2px solid #ddd;">Program</th>
              <th style="padding: 8px; text-align: left; border-bottom: 2px solid #ddd;">Date</th>
            </tr>
          </thead>
          <tbody>`;

    older.forEach((l, i) => {
      html += `
            <tr style="background: ${i % 2 === 0 ? '#fff' : '#fafafa'};">
              <td style="padding: 6px 8px; border-bottom: 1px solid #eee;">${l.name || '—'}</td>
              <td style="padding: 6px 8px; border-bottom: 1px solid #eee;">${l.phone || '—'}</td>
              <td style="padding: 6px 8px; border-bottom: 1px solid #eee;">${l.program || '—'}</td>
              <td style="padding: 6px 8px; border-bottom: 1px solid #eee;">${l.at ? new Date(l.at).toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }) : '—'}</td>
            </tr>`;
    });

    html += `
          </tbody>
        </table>`;
  }

  html += `
        <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0 15px;">
        <p style="font-size: 12px; color: #999; text-align: center;">
          Automated report from LGU Admissions Chatbot<br>
          Dashboard: lgu-admission-chatbot-production.up.railway.app/dashboard
        </p>
      </div>
    </div>`;

  return {
    subject: `LGU Chatbot Leads — ${today} — ${newLeads.length} new, ${totalLeads} total`,
    html,
    newCount: newLeads.length,
    totalCount: totalLeads,
  };
}

async function sendReport() {
  if (!isConfigured()) return;

  try {
    const report = await buildReport();
    const transport = createTransport();

    await transport.sendMail({
      from: `"LGU Chatbot" <${SMTP_USER}>`,
      to: REPORT_TO,
      subject: report.subject,
      html: report.html,
    });

    lastSentDate = new Date().toISOString();
    console.log(`[email-report] Sent daily report to ${REPORT_TO} (${report.newCount} new, ${report.totalCount} total)`);
  } catch (err) {
    console.error('[email-report] Failed to send:', err.message);
  }
}

export function startEmailCron() {
  if (!isConfigured()) {
    console.log('[email-report] Not configured (set SMTP_USER, SMTP_PASS, LEADS_REPORT_TO)');
    return;
  }

  // 9:00 AM PKT = 4:00 AM UTC (Pakistan is UTC+5)
  cron.schedule('0 4 * * *', () => {
    console.log('[email-report] Triggering daily report...');
    sendReport();
  });

  console.log(`[email-report] Daily leads report scheduled for 9:00 AM PKT → ${REPORT_TO}`);
}

export { sendReport, buildReport, isConfigured as isEmailConfigured };
