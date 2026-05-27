import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Parse JSON payloads
  app.use(express.json());

  // Safe lazy-loader for the Google GenAI SDK
  let aiClient: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not defined in the environment secrets.');
      }
      aiClient = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
    return aiClient;
  }

  // 1. Health Probe API
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // 2. Gemini Analysis Endpoint
  app.post('/api/gemini/analyze', async (req, res) => {
    try {
      const { monthName, records } = req.body;

      if (!records || !Array.isArray(records)) {
        res.status(400).json({ error: 'Missing or invalid records array in payload.' });
        return;
      }

      const totalCount = records.length;
      if (totalCount === 0) {
        res.json({ analysis: '### No Data Recorded\nThere were no sentiment records for this month to analyze.' });
        return;
      }

      const happyCount = records.filter(r => r.mood === 'happy').length;
      const normalCount = records.filter(r => r.mood === 'normal').length;
      const unhappyCount = records.filter(r => r.mood === 'unhappy').length;
      const positivityScore = Math.round(((happyCount + normalCount * 0.5) / totalCount) * 100);

      // Extract unique notes
      const writtenNotes = records
        .filter(r => r.note && r.note.trim())
        .map(r => `- [${r.mood.toUpperCase()}] ${r.note}`);

      const mainPrompt = `
You are an expert HR Workplace Wellness Consultant. Provide a highly executive, actionable monthly sentiment report based on the following employee check-in telemetry:

**Reporting Month:** ${monthName || 'Current Month'}
**Total Submissions (Votes):** ${totalCount}
**Sentiment Breakdown:**
- 😊 Happy (weighted highly positive): ${happyCount} (${totalCount ? Math.round((happyCount / totalCount) * 100) : 0}%)
- 😐 Normal (weighted stable): ${normalCount} (${totalCount ? Math.round((normalCount / totalCount) * 100) : 0}%)
- 😔 Unhappy (weighted distress/tension): ${unhappyCount} (${totalCount ? Math.round((unhappyCount / totalCount) * 100) : 0}%)

**Calculated Roster Positivity Index:** ${positivityScore}%

**Employee Qualitative Feedback Notes Written:**
${writtenNotes.length ? writtenNotes.join('\n') : 'No notes written by employees this month.'}

Please generate a comprehensive, highly insightful HR analysis with a friendly and constructive tone. Format your response clearly in standard Markdown utilizing headers, bullet lists, bold text, and horizontal rules where appropriate. Focus on:
1. **Executive climate assessment**: Synthesize what the voting volume and positivity index reveal about the general morale and alignment.
2. **Underlying drivers**: Highlight common themes, workload/flow constraints, or success patterns extracted from employee notes. If there are no notes, describe typical factors for a ${positivityScore}% score.
3. **Actionable HR recommendations**: Outline 2-3 specific, low-friction wellness practices, process adjustment buffers, or engagement ideas tailored to support this roster. Keep them pragmatic and realistic.

Do not mention any system infrastructure parameters, Node ports, databases, or AI APIs. Make it a complete, fully readable report.
`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: mainPrompt,
      });

      const analysisText = response.text || 'Gemini returned an empty analysis. Please try refreshing again.';
      res.json({ analysis: analysisText });
    } catch (error: any) {
      console.error('Gemini call error:', error);
      res.status(500).json({ error: error?.message || 'Failed to complete sentiment analysis.' });
    }
  });

  // 3. Vite development server vs production SPA serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[EmoSync] Server listening on port ${PORT}`);
  });
}

startServer();
