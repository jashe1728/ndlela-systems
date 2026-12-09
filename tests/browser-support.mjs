import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { startLocalServer } from '../chatbot/server/local-dev.mjs';

// Own an ephemeral server; never depend on or stop a pre-existing service.
export async function startTestServer() {
  return startLocalServer({ port: 0, envOverrides: { CHATBOT_MOCK: '1', LEAD_WEBHOOK_URL: '' } });
}

export async function launchBrowser() {
  const candidates = [process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, chromium.executablePath(),
    ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(root => [
      path.join(root, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    ]), '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'];
  const executablePath = candidates.find(p => p && existsSync(p));
  if (!executablePath) throw new Error('Chromium not found. Install Chromium or set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.');
  return chromium.launch({ executablePath, headless: true });
}
