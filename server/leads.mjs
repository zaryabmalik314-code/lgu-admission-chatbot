/**
 * Lead capture — collects name + phone from chatbot users.
 *
 * In-memory for fast reads + appends to data/leads.json so leads survive
 * Railway redeploys. The file is the source of truth on cold start.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { existsSync } from 'node:fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PERSIST_DIR = '/persist';
const LEADS_FILE = existsSync(PERSIST_DIR)
  ? join(PERSIST_DIR, 'leads.json')
  : join(ROOT, 'data', 'leads.json');

let leads = [];
let loaded = false;

async function ensureLoaded() {
  if (loaded) return;
  try {
    const raw = await readFile(LEADS_FILE, 'utf8');
    leads = JSON.parse(raw);
  } catch {
    leads = [];
  }
  loaded = true;
}

async function persist() {
  try {
    await mkdir(dirname(LEADS_FILE), { recursive: true });
    await writeFile(LEADS_FILE, JSON.stringify(leads, null, 2));
  } catch (err) {
    console.error('leads: failed to persist', err.message);
  }
}

export async function addLead({ name, phone, program, sessionId }) {
  await ensureLoaded();

  const clean = {
    name: String(name || '').trim().slice(0, 100),
    phone: String(phone || '').trim().slice(0, 20),
    program: program ? String(program).trim().slice(0, 100) : '',
    sessionId: sessionId ? String(sessionId).slice(0, 60) : '',
    at: new Date().toISOString(),
  };

  if (!clean.name || !clean.phone) {
    return { ok: false, error: 'name and phone are required' };
  }

  // Basic phone validation — Pakistani numbers
  const digits = clean.phone.replace(/\D/g, '');
  if (digits.length < 10) {
    return { ok: false, error: 'please enter a valid phone number' };
  }

  // Dedup by phone within the same session
  const dup = leads.find(
    (l) => l.phone.replace(/\D/g, '') === digits && l.sessionId === clean.sessionId
  );
  if (dup) {
    return { ok: true, duplicate: true };
  }

  leads.unshift(clean);
  await persist();
  return { ok: true };
}

export async function getLeads() {
  await ensureLoaded();
  return leads;
}

export async function leadsCount() {
  await ensureLoaded();
  return leads.length;
}
