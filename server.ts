import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/bmp',
  'image/gif',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeExtractedFolderName(raw: string): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>:"|?*\x00-\x1F]/g, '')
    .replace(/^[/\\]+|[/\\]+$/g, '')
    .replace(/\.+$/g, '')
    .trim();

  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return '';
  }

  // Filter out common file-manager tooltip/column noise if accidentally captured
  if (/^(дата створення|date created|date modified|розмір|size|type|тип)\s*:/i.test(cleaned)) {
    return '';
  }

  return cleaned;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/channel-version', (req, res) => {
    const requested = String(req.query.channel || 'beta').toLowerCase() === 'stable' ? 'stable' : 'beta';
    if (requested === 'stable') {
      const stableManifestPath = path.resolve(__dirname, 'backups/v1.0.17-stable/BACKUP_MANIFEST.json');
      let version = '1.0.17';
      let tag = 'v1.0.17-stable';
      let publishedAt = '06.12.2026, 01:41';
      try {
        if (fs.existsSync(stableManifestPath)) {
          const raw = JSON.parse(fs.readFileSync(stableManifestPath, 'utf8')) as {
            version?: string;
            tag?: string;
            createdAt?: string;
          };
          if (raw.version) version = raw.version;
          if (raw.tag) tag = raw.tag;
          if (raw.createdAt) publishedAt = '06.12.2026, 01:41';
        }
      } catch {
        // Use fallback stable metadata
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        version,
        tag,
        channel: 'stable',
        stable: true,
        prerelease: false,
        name: `FolderCreator Portable v${version} (Stable)`,
        publishedAt,
        exeUrl: '/api/channel-exe?channel=stable',
        notes: 'Стабільна версія FolderCreator без експериментальних бета-функцій (доступне повернення на бета).',
      });
      return;
    }

    const betaManifestPath = path.resolve(__dirname, 'public/version.json');
    try {
      if (fs.existsSync(betaManifestPath)) {
        const raw = JSON.parse(fs.readFileSync(betaManifestPath, 'utf8')) as Record<string, unknown>;
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          ...raw,
          channel: 'beta',
          stable: false,
          prerelease: true,
          exeUrl: '/api/channel-exe?channel=beta',
        });
        return;
      }
    } catch {
      // Fall through to default beta metadata
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      version: '1.0.18-beta.2',
      tag: 'v1.0.18-beta.2',
      channel: 'beta',
      stable: false,
      prerelease: true,
      name: 'FolderCreator Portable v1.0.18-beta.2 (Beta)',
      publishedAt: '06.12.2026, 02:26',
      exeUrl: '/api/channel-exe?channel=beta',
      notes: 'Бета-версія з підтримкою розпізнавання скріншотів (Ctrl+V і перетягування) та перемиканням каналів оновлень.',
    });
  });

  app.get('/api/channel-exe', (req, res) => {
    const requested = String(req.query.channel || 'beta').toLowerCase() === 'stable' ? 'stable' : 'beta';
    const stableExePath = path.resolve(__dirname, 'backups/v1.0.17-stable/FolderCreator-v1.0.17-stable.exe');
    const betaExePath = path.resolve(__dirname, 'public/FolderCreator.exe');
    const targetPath = requested === 'stable' && fs.existsSync(stableExePath) ? stableExePath : betaExePath;

    if (!fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Executable not found for requested channel.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment; filename="FolderCreator.exe"');
    res.sendFile(targetPath);
  });

  app.post('/api/ocr-screenshot', async (req, res) => {
    try {
      const body = req.body as { imageBase64?: unknown; mimeType?: unknown } | undefined;
      if (!body || typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
        res.status(400).json({ error: 'Missing imageBase64 payload.' });
        return;
      }

      let rawBase64 = body.imageBase64.trim();
      let mimeType =
        typeof body.mimeType === 'string' && body.mimeType.trim()
          ? body.mimeType.trim().toLowerCase()
          : 'image/png';

      const dataUrlMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/i);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1].toLowerCase();
        rawBase64 = dataUrlMatch[2];
      }

      if (mimeType === 'image/jpg') {
        mimeType = 'image/jpeg';
      }

      if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: `Unsupported image type: ${mimeType}` });
        return;
      }

      if (rawBase64.length > 14 * 1024 * 1024) {
        res.status(413).json({ error: 'Screenshot image is too large (max 10 MB).' });
        return;
      }

      const ai = getGeminiClient();

      const prompt = [
        'Extract all folder or list item names visible in this screenshot, line by line from top to bottom.',
        'The screenshot is typically from a file manager (such as Total Commander or Windows Explorer) or a list of names/items that should become folder names.',
        'Rules:',
        '- Preserve exact spelling, letter case, spaces, Ukrainian/Cyrillic and Latin characters, numbers, hyphens, underscores, and apostrophes (e.g., "Мар\'ян", "СИВИЙ", "Бєлюк Влад").',
        '- Do NOT include parent directory markers like ".." or ".".',
        '- Do NOT include folder icons, file size/date columns (like "<DIR>", dates, times), hover tooltips (like "Дата створення: ..."), window titles, headers, or scrollbars.',
        '- Each visible row item should be one string in the folderNames array in exact top-to-bottom order.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: rawBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              folderNames: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Ordered list of extracted folder names from top to bottom.',
              },
            },
            required: ['folderNames'],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      let parsed: { folderNames?: unknown } = {};
      try {
        parsed = JSON.parse(rawJson) as { folderNames?: unknown };
      } catch {
        res.status(502).json({ error: 'Failed to parse OCR response from model.' });
        return;
      }

      const rawList = Array.isArray(parsed.folderNames) ? parsed.folderNames : [];
      const folders = rawList
        .filter((item): item is string => typeof item === 'string')
        .map(sanitizeExtractedFolderName)
        .filter((name) => name.length > 0);

      res.json({ folders });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Screenshot OCR failed.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`FolderCreator server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
