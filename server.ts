import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'API key Gemini tidak valid atau tidak memiliki izin. Periksa kembali GEMINI_API_KEY di panel Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Kuota Gemini API sedang penuh atau mencapai batas permintaan. Silakan tunggu beberapa saat atau periksa kuota API key di Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: `Model AI (${MODEL_NAME}) tidak ditemukan pada endpoint saat ini. (${raw})`,
    };
  }
  return {
    status: 500,
    message: `Gagal menghubungi layanan Gemini AI: ${raw}`,
  };
}

function extractJsonText(outputText: string | undefined): string {
  if (!outputText) return '';
  const trimmed = outputText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function computeScheduleDates(
  startDateStr: string,
  count: number,
  frequency: string,
  preferredTimes: string[]
): Array<{ date: string; time: string }> {
  const safeTimes =
    preferredTimes.length > 0 ? preferredTimes : ['09:00', '12:30', '17:00', '19:30'];

  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 1);
    start.setTime(fallback.getTime());
    start.setHours(0, 0, 0, 0);
  }

  const results: Array<{ date: string; time: string }> = [];
  const cursor = new Date(start);

  const toISO = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  let idx = 0;
  let guard = 0;
  while (results.length < count && guard < 180) {
    guard++;
    const dayOfWeek = cursor.getDay(); // 0=Sun..6=Sat

    let include = false;
    if (frequency === 'Harian') {
      include = true;
    } else if (frequency === 'Hari Kerja') {
      include = dayOfWeek >= 1 && dayOfWeek <= 5;
    } else if (frequency === '3x Seminggu') {
      include = dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5;
    } else if (frequency === 'Selang Sehari') {
      include = idx % 2 === 0;
    } else if (frequency === 'Mingguan') {
      include = idx % 7 === 0;
    } else {
      include = true;
    }

    if (include) {
      results.push({
        date: toISO(cursor),
        time: safeTimes[results.length % safeTimes.length],
      });
    }

    cursor.setDate(cursor.getDate() + 1);
    idx++;
  }

  return results;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/gemini/generate-ideas', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY belum dikonfigurasi pada server. Tambahkan API key Gemini di panel Settings > Secrets agar fitur AI Content Idea Generator dapat berjalan.',
    });
    return;
  }

  const body = req.body ?? {};
  const topic = String(body.topic ?? '').trim();
  const audience = String(body.audience ?? '').trim();
  const platform = String(body.platform ?? 'Instagram').trim();
  const goal = String(body.goal ?? 'Edukasi').trim();
  const countRaw = Number(body.count ?? 4);
  const count = Math.max(1, Math.min(10, Number.isFinite(countRaw) ? Math.round(countRaw) : 4));

  if (!topic || !audience) {
    res.status(400).json({
      error: 'Topik utama dan target audiens wajib diisi.',
    });
    return;
  }

  const prompt = `Buatkan ${count} ide konten media sosial yang segar, spesifik, tidak berulang, dan memiliki variasi sudut pandang berbeda dalam Bahasa Indonesia.

Detail brief:
- Topik utama: ${topic}
- Target audiens: ${audience}
- Platform publikasi utama: ${platform}
- Tujuan konten: ${goal}

Ketentuan penting:
1. Setiap ide harus memiliki sudut pandang berbeda (misalnya: mitos vs fakta, studi kasus, tutorial langkah cepat, cerita di balik layar, perbandingan, pertanyaan interaktif, atau kesalahan umum).
2. Pastikan relevan dengan konteks audiens Indonesia.
3. Buat contoh hook/pembuka yang kuat, natural, dan langsung menarik perhatian di 3 detik pertama atau baris pertama.
4. Sertakan rekomendasi format yang cocok (misalnya: Reels, Carousel, Video Pendek, Artikel, Thread, Infografis, Live, Story, Newsletter).
5. Pastikan field category berisi salah satu kategori yang sesuai (Edukasi, Promosi, Informasi, Engagement, Branding, Inspirasi, Tips & Trik, Studi Kasus).
6. Pastikan field recommendedPlatform sesuai dengan platform yang diminta atau variasi platform relevan (Instagram, TikTok, LinkedIn, YouTube, X / Twitter, Blog, Facebook, Newsletter).`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'Anda adalah seorang Strategist Konten dan Editor Media Sosial senior berbahasa Indonesia. Hasilkan ide konten yang aplikatif, spesifik, tidak klise, dan siap dieksekusi tim produksi.',
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
                description: 'Judul konten yang ringkas dan menarik.',
              },
              concept: {
                type: 'string',
                description: 'Konsep atau sudut pandang inti konten dalam 1 kalimat.',
              },
              description: {
                type: 'string',
                description: 'Penjelasan alur atau isi utama konten dalam 2-3 kalimat.',
              },
              recommendedFormat: {
                type: 'string',
                description: 'Rekomendasi format konten (misal: Carousel, Reels, Video Pendek, Thread, Artikel).',
              },
              recommendedPlatform: {
                type: 'string',
                description: 'Rekomendasi platform publikasi utama.',
              },
              hook: {
                type: 'string',
                description: 'Contoh kalimat pembuka atau hook yang kuat.',
              },
              category: {
                type: 'string',
                description: 'Kategori konten yang sesuai.',
              },
              suggestedCaption: {
                type: 'string',
                description: 'Draf caption singkat siap pakai beserta ajakan bertindak (CTA).',
              },
            },
            required: [
              'title',
              'concept',
              'description',
              'recommendedFormat',
              'recommendedPlatform',
              'hook',
              'category',
              'suggestedCaption',
            ],
          },
        },
      },
    });

    const jsonText = extractJsonText(interaction.output_text);
    if (!jsonText) {
      res.status(502).json({
        error: 'AI tidak mengembalikan hasil. Silakan coba lagi beberapa saat.',
      });
      return;
    }

    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) {
      res.status(502).json({
        error: 'Format respons AI tidak sesuai. Silakan ulangi permintaan.',
      });
      return;
    }

    res.json({ ideas: parsed.slice(0, count) });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/gemini/auto-plan', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY belum dikonfigurasi pada server. Tambahkan API key Gemini di panel Settings > Secrets agar fitur pembuatan ide dan penjadwalan otomatis dapat berjalan.',
    });
    return;
  }

  const body = req.body ?? {};
  const topic = String(body.topic ?? '').trim();
  const audience = String(body.audience ?? '').trim();
  const platforms: string[] = Array.isArray(body.platforms) && body.platforms.length > 0
    ? body.platforms.map((p: unknown) => String(p)).filter(Boolean)
    : ['Instagram'];
  const goals: string[] = Array.isArray(body.goals) && body.goals.length > 0
    ? body.goals.map((g: unknown) => String(g)).filter(Boolean)
    : ['Edukasi', 'Engagement'];
  const countRaw = Number(body.count ?? 6);
  const count = Math.max(2, Math.min(14, Number.isFinite(countRaw) ? Math.round(countRaw) : 6));
  const startDate = String(body.startDate ?? '').trim() || new Date().toISOString().slice(0, 10);
  const frequency = String(body.frequency ?? '3x Seminggu').trim();
  const timeSlots: string[] = Array.isArray(body.timeSlots) && body.timeSlots.length > 0
    ? body.timeSlots.map((t: unknown) => String(t)).filter((t: string) => /^\d{2}:\d{2}$/.test(t))
    : ['09:00', '12:30', '17:30', '19:30'];

  if (!topic || !audience) {
    res.status(400).json({
      error: 'Topik kampanye dan target audiens wajib diisi.',
    });
    return;
  }

  const slotPlan = computeScheduleDates(startDate, count, frequency, timeSlots);
  const slotSummary = slotPlan
    .map((slot, index) => `${index + 1}. ${slot.date} pukul ${slot.time}`)
    .join('\n');

  const prompt = `Susun rencana konten editorial lengkap beserta penjadwalannya untuk ${count} konten berurutan dalam Bahasa Indonesia.

Brief kampanye:
- Topik utama: ${topic}
- Target audiens: ${audience}
- Platform yang digunakan: ${platforms.join(', ')}
- Tujuan konten (variasikan secara seimbang): ${goals.join(', ')}
- Pola jadwal: ${frequency}

Slot tanggal & jam publikasi yang harus diikuti secara berurutan:
${slotSummary}

Ketentuan:
1. Buat alur kampanye yang kohesif dari konten pertama hingga terakhir (misalnya: pembuka/awareness -> edukasi/mendalami masalah -> pembuktian/studi kasus -> interaksi/engagement -> ajakan bertindak/promosi).
2. Distribusikan platform secara merata dari daftar platform yang dipilih: ${platforms.join(', ')}.
3. Pastikan setiap item memiliki sudut pandang berbeda dan format yang relevan dengan platformnya.
4. Sertakan publicationDate (format YYYY-MM-DD) dan publicationTime (format HH:mm) sesuai slot yang diberikan, serta optimalTimeReason singkat (1 kalimat kenapa waktu/urutan tersebut cocok).
5. Gunakan status awal yang realistis (gunakan salah satu dari: "Ide", "Draft", "Siap Publikasi" — mayoritas "Ide" atau "Draft", konten paling dekat boleh "Draft").`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'Anda adalah Head of Content Strategy berpengalaman berbahasa Indonesia yang ahli merancang kalender editorial terstruktur, berimbang, dan siap langsung dijadwalkan ke kalender produksi.',
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              concept: { type: 'string' },
              description: { type: 'string' },
              category: { type: 'string' },
              platform: { type: 'string' },
              format: { type: 'string' },
              hook: { type: 'string' },
              caption: { type: 'string' },
              publicationDate: { type: 'string' },
              publicationTime: { type: 'string' },
              status: { type: 'string' },
              scheduleNote: { type: 'string' },
            },
            required: [
              'title',
              'concept',
              'description',
              'category',
              'platform',
              'format',
              'hook',
              'caption',
              'publicationDate',
              'publicationTime',
              'status',
              'scheduleNote',
            ],
          },
        },
      },
    });

    const jsonText = extractJsonText(interaction.output_text);
    if (!jsonText) {
      res.status(502).json({
        error: 'AI tidak mengembalikan rencana jadwal. Silakan coba lagi.',
      });
      return;
    }

    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) {
      res.status(502).json({
        error: 'Format rencana otomatis tidak sesuai. Silakan ulangi permintaan.',
      });
      return;
    }

    const allowedStatuses = new Set(['Ide', 'Draft', 'Dalam Produksi', 'Siap Publikasi', 'Sudah Dipublikasikan']);

    const plan = parsed.slice(0, count).map((item: Record<string, unknown>, idx: number) => {
      const slot = slotPlan[idx] ?? slotPlan[slotPlan.length - 1];
      const rawDate = String(item.publicationDate ?? '');
      const rawTime = String(item.publicationTime ?? '');
      const rawStatus = String(item.status ?? 'Draft');
      return {
        title: String(item.title ?? `Konten #${idx + 1}`),
        concept: String(item.concept ?? ''),
        description: String(item.description ?? ''),
        category: String(item.category ?? goals[idx % goals.length] ?? 'Edukasi'),
        platform: String(item.platform ?? platforms[idx % platforms.length] ?? 'Instagram'),
        format: String(item.format ?? 'Carousel'),
        hook: String(item.hook ?? ''),
        caption: String(item.caption ?? ''),
        publicationDate: /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : slot.date,
        publicationTime: /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : slot.time,
        status: allowedStatuses.has(rawStatus) ? rawStatus : idx === 0 ? 'Draft' : 'Ide',
        scheduleNote: String(item.scheduleNote ?? ''),
      };
    });

    res.json({ plan });
  } catch (error) {
    const formatted = formatGeminiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Content Planner server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
