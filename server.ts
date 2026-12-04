import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const IMAGES_BASE_DIR = path.resolve(process.cwd(), 'src', 'assets', 'images');

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.'
    );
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

function resolveImageInput(imageInput: string): {
  mimeType: string;
  base64Data: string;
} {
  if (typeof imageInput !== 'string' || !imageInput.trim()) {
    throw new Error('An image payload is required.');
  }

  // Case 1: Base64 Data URL uploaded from user's browser
  const dataUrlMatch = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    imageInput.trim()
  );
  if (dataUrlMatch) {
    const [, mimeType, base64Data] = dataUrlMatch;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new Error('Unsupported image format. Please upload JPG, PNG, or WebP.');
    }
    if (base64Data.length > 8 * 1024 * 1024) {
      throw new Error('Uploaded image exceeds maximum allowed size.');
    }
    return { mimeType, base64Data };
  }

  // Case 2: Local demo image path confined strictly inside src/assets/images/
  if (imageInput.startsWith('/src/assets/images/')) {
    const relativeName = imageInput.slice('/src/assets/images/'.length);
    const resolvedPath = path.resolve(IMAGES_BASE_DIR, relativeName);
    if (!resolvedPath.startsWith(IMAGES_BASE_DIR + path.sep)) {
      throw new Error('Invalid image asset path.');
    }
    if (!fs.existsSync(resolvedPath)) {
      throw new Error('Referenced demo image asset was not found.');
    }
    const ext = path.extname(resolvedPath).toLowerCase();
    const mimeType =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : 'image/jpeg';
    const base64Data = fs.readFileSync(resolvedPath).toString('base64');
    return { mimeType, base64Data };
  }

  throw new Error('Invalid image format. Upload a local photo or select a demo image.');
}

const ALLOWED_SEVERITIES = new Set(['Low', 'Medium', 'High', 'Critical']);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractRawErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { message?: string; status?: string; code?: number };
        message?: string;
      };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    } catch {
      // keep raw string
    }
  }
  return trimmed || 'Unable to analyze pothole photograph.';
}

function isTransientModelError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  return (
    raw.includes('503') ||
    raw.includes('429') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    /high demand|overloaded|temporarily unavailable|ECONNRESET|ETIMEDOUT/i.test(
      raw
    )
  );
}

function formatFriendlyError(err: unknown): { status: number; message: string } {
  const msg = extractRawErrorMessage(err);
  if (
    msg.includes('Invalid') ||
    msg.includes('Missing') ||
    msg.includes('Unsupported') ||
    msg.includes('exceeds') ||
    msg.includes('required')
  ) {
    return { status: 400, message: msg };
  }
  if (
    msg.includes('GEMINI_API_KEY') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 500,
      message:
        'Gemini API key is missing or invalid. Please check Settings > Secrets.',
    };
  }
  if (isTransientModelError(err)) {
    return {
      status: 503,
      message:
        'The AI inspection service is temporarily busy due to high demand. Please click Retry Estimate in a few seconds.',
    };
  }
  return { status: 500, message: msg };
}

async function generateAnalysisWithModel(
  ai: GoogleGenAI,
  model: string,
  mimeType: string,
  base64Data: string,
  promptText: string,
  useThinkingLow: boolean
) {
  return ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        { text: promptText },
      ],
    },
    config: {
      ...(useThinkingLow
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isRoadDamage: {
            type: Type.BOOLEAN,
            description:
              'True if the photograph shows a road, pothole, or pavement defect.',
          },
          severity: {
            type: Type.STRING,
            enum: ['Low', 'Medium', 'High', 'Critical'],
            description: 'Estimated structural severity level.',
          },
          estimatedCostINR: {
            type: Type.INTEGER,
            description:
              'Estimated repair cost in Indian Rupees (INR), rounded to nearest 500.',
          },
          estimatedAreaSqM: {
            type: Type.NUMBER,
            description: 'Approximate damaged surface area in square meters.',
          },
          recommendedMethod: {
            type: Type.STRING,
            description:
              'Concise engineering repair method (e.g., Hot-mix bituminous patching with tack coat).',
          },
          summary: {
            type: Type.STRING,
            description:
              '2-sentence plain-language field assessment describing the observed defect.',
          },
        },
        required: [
          'isRoadDamage',
          'severity',
          'estimatedCostINR',
          'estimatedAreaSqM',
          'recommendedMethod',
          'summary',
        ],
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.post('/api/analyze-pothole', async (req, res) => {
    try {
      const body = req.body as {
        image?: string;
        roadName?: string;
        village?: string;
      };
      if (!body || typeof body.image !== 'string') {
        res.status(400).json({ error: 'Missing image field in request body.' });
        return;
      }

      const { mimeType, base64Data } = resolveImageInput(body.image);
      const ai = getGeminiClient();

      const safeRoad =
        typeof body.roadName === 'string'
          ? body.roadName.trim().slice(0, 120)
          : '';
      const safeVillage =
        typeof body.village === 'string'
          ? body.village.trim().slice(0, 120)
          : '';

      const contextHint = [
        safeRoad ? `Road: ${safeRoad}` : '',
        safeVillage ? `Village/Panchayat: ${safeVillage}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const promptText = `Inspect this road photograph for a Gram Panchayat road repair portal in India.
Evaluate surface damage severity, approximate damaged area in square meters, and a realistic local Panchayat civil repair cost estimate in Indian Rupees (INR).
Pricing calibration guidelines for rural Indian asphalt/bitumen roads:
- Low (small surface crack/minor patch < 1 sqm): ₹6,000 – ₹15,000
- Medium (moderate pothole 1–3 sqm): ₹18,000 – ₹45,000
- High (deep cratered pothole / edge failure 3–8 sqm): ₹45,000 – ₹1,10,000
- Critical (major carriageway washout / culvert subsidence > 8 sqm): ₹1,20,000 – ₹4,50,000
If the photo does not show road or pavement damage, set isRoadDamage to false and explain politely in summary.
${contextHint ? `Context: ${contextHint}` : ''}`;

      const attempts: Array<{ model: string; thinkingLow: boolean; delayMs: number }> = [
        { model: 'gemini-4-hydrogen', thinkingLow: true, delayMs: 0 },
        { model: 'gemini-4-hydrogen', thinkingLow: true, delayMs: 900 },
        { model: 'gemini-3.1-flash-lite', thinkingLow: false, delayMs: 700 },
      ];

      let responseText = '';
      let lastError: unknown;

      for (const attempt of attempts) {
        if (attempt.delayMs > 0) {
          await sleep(attempt.delayMs);
        }
        try {
          const response = await generateAnalysisWithModel(
            ai,
            attempt.model,
            mimeType,
            base64Data,
            promptText,
            attempt.thinkingLow
          );
          const candidateText = (response.text ?? '').trim();
          if (candidateText) {
            responseText = candidateText;
            break;
          }
          lastError = new Error('Empty analysis response received from Gemini API.');
        } catch (err) {
          lastError = err;
          if (!isTransientModelError(err)) {
            throw err;
          }
        }
      }

      if (!responseText) {
        throw lastError ?? new Error('Empty analysis response received from Gemini API.');
      }

      const parsed = JSON.parse(responseText) as {
        isRoadDamage?: unknown;
        severity?: unknown;
        estimatedCostINR?: unknown;
        estimatedAreaSqM?: unknown;
        recommendedMethod?: unknown;
        summary?: unknown;
      };

      const isRoadDamage = Boolean(parsed.isRoadDamage);
      const severity =
        typeof parsed.severity === 'string' && ALLOWED_SEVERITIES.has(parsed.severity)
          ? parsed.severity
          : 'Medium';
      const rawCost = Number(parsed.estimatedCostINR);
      const estimatedCostINR = isRoadDamage
        ? Math.max(1000, Math.round((Number.isFinite(rawCost) ? rawCost : 25000) / 500) * 500)
        : 0;
      const rawArea = Number(parsed.estimatedAreaSqM);
      const estimatedAreaSqM = isRoadDamage && Number.isFinite(rawArea)
        ? Math.max(0.2, Number(rawArea.toFixed(1)))
        : 0;

      res.json({
        isRoadDamage,
        severity,
        estimatedCostINR,
        estimatedAreaSqM,
        recommendedMethod:
          typeof parsed.recommendedMethod === 'string'
            ? parsed.recommendedMethod.trim()
            : '',
        summary:
          typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
      });
    } catch (err: unknown) {
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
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
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ROADCARE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
