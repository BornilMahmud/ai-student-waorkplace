import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { HealthResponse } from '../src/types.ts';
import { getGeminiConfig, runAssistant, runInsights, runPlanner, runSuggest } from './ai.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 3000;

function safeBody(body: unknown): Record<string, unknown> {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return {};
}

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  const { apiKey, model, models } = getGeminiConfig();
  const payload: HealthResponse = {
    ok: true,
    aiMode: apiKey ? 'live' : 'offline',
    model,
    models,
    timestamp: new Date().toISOString(),
  };
  res.json(payload);
});

app.post('/api/ai/planner', async (req, res) => {
  try {
    const result = await runPlanner(safeBody(req.body));
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Planner failed' });
  }
});

app.post('/api/ai/assistant', async (req, res) => {
  try {
    const result = await runAssistant(safeBody(req.body));
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Assistant failed' });
  }
});

app.post('/api/ai/insights', async (req, res) => {
  try {
    const result = await runInsights(safeBody(req.body));
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Insights failed' });
  }
});

app.post('/api/ai/suggest', async (req, res) => {
  try {
    const result = await runSuggest(safeBody(req.body));
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Suggest failed' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send('Build output missing index.html');
    }
  });
}

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
);

app.listen(port, () => {
  const { apiKey, model } = getGeminiConfig();
  console.log(
    `Server listening on http://localhost:${port} (aiMode=${apiKey ? 'live' : 'offline'}, model=${model})`
  );
});
