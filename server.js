require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const TMDB_BASE = 'https://api.themoviedb.org/3';
const TOKEN = process.env.TMDB_ACCESS_TOKEN;

app.use(express.static(path.join(__dirname, 'public')));

async function tmdbRequest(endpoint) {
  if (!TOKEN || TOKEN === 'isi_token_tmdb_di_sini') {
    const error = new Error('API_KEY_MISSING');
    error.status = 503;
    throw error;
  }

  const response = await fetch(`${TMDB_BASE}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      accept: 'application/json'
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.status_message || 'TMDb tidak dapat memproses permintaan.');
    error.status = response.status;
    throw error;
  }
  return response.json();
}

app.get('/api/movies', async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const type = req.query.type === 'popular' ? 'popular' : 'trending';
    const endpoint = type === 'popular'
      ? `/movie/popular?language=id-ID&page=${page}`
      : `/trending/movie/week?language=id-ID&page=${page}`;
    res.json(await tmdbRequest(endpoint));
  } catch (error) {
    sendApiError(res, error);
  }
});

app.get('/api/genres', async (req, res) => {
  try { res.json(await tmdbRequest('/genre/movie/list?language=id-ID')); }
  catch (error) { sendApiError(res, error); }
});

app.get('/api/countries', async (req, res) => {
  try { res.json(await tmdbRequest('/configuration/countries?language=id-ID')); }
  catch (error) { sendApiError(res, error); }
});

app.get('/api/discover', async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const params = new URLSearchParams({ language: 'id-ID', sort_by: 'popularity.desc', page: String(page), include_adult: 'false' });
    if (req.query.genre) params.set('with_genres', String(req.query.genre));
    if (req.query.country) params.set('with_origin_country', String(req.query.country));
    res.json(await tmdbRequest(`/discover/movie?${params.toString()}`));
  } catch (error) { sendApiError(res, error); }
});

app.get('/api/tv', async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    res.json(await tmdbRequest(`/tv/popular?language=id-ID&page=${page}`));
  } catch (error) { sendApiError(res, error); }
});

app.get('/api/search', async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    if (!query) return res.json({ results: [], page: 1, total_pages: 0 });
    const params = new URLSearchParams({ query, language: 'id-ID', page: String(page), include_adult: 'false' });
    res.json(await tmdbRequest(`/search/movie?${params.toString()}`));
  } catch (error) {
    sendApiError(res, error);
  }
});

app.get('/api/tv/:id', async (req, res) => {
  try {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ message: 'ID serial tidak valid.' });
    const params = new URLSearchParams({ language: 'id-ID', append_to_response: 'credits,videos', include_video_language: 'en,null,id' });
    res.json(await tmdbRequest(`/tv/${req.params.id}?${params.toString()}`));
  } catch (error) { sendApiError(res, error); }
});

app.get('/api/movies/:id', async (req, res) => {
  try {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ message: 'ID film tidak valid.' });
    const params = new URLSearchParams({ language: 'id-ID', append_to_response: 'credits,videos', include_video_language: 'en,null,id' });
    res.json(await tmdbRequest(`/movie/${req.params.id}?${params.toString()}`));
  } catch (error) {
    sendApiError(res, error);
  }
});

function sendApiError(res, error) {
  console.error('[API]', error.message);
  if (error.message === 'API_KEY_MISSING') {
    return res.status(503).json({ message: 'API key TMDb belum diatur. Isi TMDB_ACCESS_TOKEN di file .env, lalu jalankan ulang server.' });
  }
  if (error.name === 'TypeError' && error.message.toLowerCase().includes('fetch')) {
    return res.status(502).json({ message: 'Tidak dapat terhubung ke TMDb. Periksa koneksi internet Anda.' });
  }
  const status = error.status === 401 ? 401 : (error.status >= 400 && error.status < 500 ? error.status : 502);
  const message = error.status === 401
    ? 'Token TMDb tidak valid. Periksa kembali API Read Access Token di file .env.'
    : (error.status === 404 ? 'Data film tidak ditemukan.' : 'Terjadi kendala saat mengambil data film. Silakan coba lagi.');
  res.status(status).json({ message });
}

app.listen(PORT, () => {
  console.log(`Movie Catalog berjalan di http://localhost:${PORT}`);
});
