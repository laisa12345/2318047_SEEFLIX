const API = '/api';
const IMAGE = 'https://image.tmdb.org/t/p/';
const grid = document.getElementById('movieGrid');
const statusArea = document.getElementById('statusArea');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const homeView = document.getElementById('homeView');
const detailView = document.getElementById('detailView');
const detailContent = document.getElementById('detailContent');
const browseView = document.getElementById('browseView');
let browseKind = 'genre', browsePage = 1, browseTotalPages = 1, browseValue = 'all', browseItems = [];
const sectionTitle = document.getElementById('sectionTitle');
const sectionEyebrow = document.getElementById('sectionEyebrow');
const resultCount = document.getElementById('resultCount');
const heroBackdrop = document.getElementById('heroBackdrop');
const heroTitle = document.getElementById('heroTitle');
const heroMeta = document.getElementById('heroMeta');
const heroOverview = document.getElementById('heroOverview');
const trailerBtn = document.getElementById('trailerBtn');
const detailBtn = document.getElementById('detailBtn');

let currentPage = 1, totalPages = 1, currentMode = 'trending', currentQuery = '';
let searchTimer, requestController, movies = [], selectedIndex = 0, selectedMovie = null, trailerUrl = '', trailerKey = '';
const trailerModal = document.getElementById('trailerModal');
const trailerFrame = document.getElementById('trailerFrame');
const openTrailerYoutube = document.getElementById('openTrailerYoutube');
function openTrailer(key, title = 'Watch Trailer') {
  if (!key) return;
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(key)}`;
  trailerFrame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}?autoplay=1&rel=0`;
  openTrailerYoutube.href = watchUrl;
  document.getElementById('trailerModalTitle').textContent = title;
  trailerModal.hidden = false; document.body.classList.add('modal-open');
}
function closeTrailer() { trailerFrame.src = ''; trailerModal.hidden = true; document.body.classList.remove('modal-open'); }

function escapeHtml(value = '') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function posterUrl(path, size = 'w500') { return path ? `${IMAGE}${size}${path}` : ''; }
function yearOf(date) { return date && date.length >= 4 ? date.slice(0, 4) : 'Tahun tidak diketahui'; }
function showStatus(type, title, message) {
  const icon = type === 'loading' ? '<div class="spinner"></div>' : '';
  statusArea.innerHTML = `<div class="status-box">${icon}<strong>${escapeHtml(title)}</strong><span>${escapeHtml(message)}</span></div>`;
}
function clearStatus() { statusArea.innerHTML = ''; }
async function apiFetch(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Permintaan gagal. Silakan coba lagi.');
  return data;
}

function renderRail(list) {
  grid.innerHTML = list.map((movie, index) => {
    const title = movie.title || movie.original_title || 'Tanpa judul';
    const poster = posterUrl(movie.poster_path);
    return `<article class="movie-card ${index === selectedIndex ? 'selected' : ''}" data-index="${index}" data-id="${Number(movie.id)}" tabindex="0" role="button" aria-label="Pilih ${escapeHtml(title)}">
      ${poster ? `<img src="${poster}" alt="Poster ${escapeHtml(title)}" loading="lazy" onerror="this.style.display='none'">` : '<div class="poster-fallback">No Poster</div>'}
      <span class="rail-rating"><span>★</span> ${Number(movie.vote_average || 0).toFixed(1)}</span>
      <span class="rail-title">${escapeHtml(title)}</span>
    </article>`;
  }).join('');
}

async function selectFeatured(index, updateRail = true) {
  if (!movies.length) return;
  selectedIndex = (index + movies.length) % movies.length;
  const movie = movies[selectedIndex];
  selectedMovie = movie;
  if (updateRail) {
    [...grid.children].forEach((card, i) => card.classList.toggle('selected', i === selectedIndex));
    const active = grid.children[selectedIndex];
    active?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }
  const backdrop = posterUrl(movie.backdrop_path, 'original') || posterUrl(movie.poster_path, 'original');
  heroBackdrop.classList.remove('loaded');
  heroBackdrop.style.backgroundImage = backdrop ? `url("${backdrop}")` : 'none';
  if (backdrop) {
    const image = new Image();
    image.onload = () => heroBackdrop.classList.add('loaded');
    image.onerror = () => heroBackdrop.classList.remove('loaded');
    image.src = backdrop;
  }
  heroTitle.textContent = movie.title || movie.original_title || 'Tanpa judul';
  heroMeta.innerHTML = `<span class="meta-rating"><b>TMDb</b> ${Number(movie.vote_average || 0).toFixed(1)}</span><span>${escapeHtml(yearOf(movie.release_date))}</span><span>Rating ${Number(movie.vote_count || 0).toLocaleString('id-ID')}</span>`;
  heroOverview.textContent = movie.overview || 'Sinopsis belum tersedia untuk film ini.';
  trailerBtn.disabled = true;
  detailBtn.disabled = false;
  trailerUrl = '';
  trailerKey = '';
  try {
    const detail = await apiFetch(`${API}/movies/${movie.id}`);
    if (selectedMovie?.id !== movie.id) return;
    const genres = (detail.genres || []).map(g => g.name).slice(0, 3).join(' · ');
    const runtime = detail.runtime ? `${detail.runtime} menit` : '';
    heroMeta.innerHTML = `<span class="meta-rating"><b>TMDb</b> ${Number(detail.vote_average || 0).toFixed(1)}</span><span>${escapeHtml(yearOf(detail.release_date))}</span>${runtime ? `<span>${runtime}</span>` : ''}${genres ? `<span>${escapeHtml(genres)}</span>` : ''}`;
    const videos = detail.videos?.results || [];
    const trailer = videos.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official && v.key) || videos.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.key) || videos.find(v => v.site === 'YouTube' && v.key);
    if (trailer) { trailerKey = trailer.key; trailerUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}`; }
    trailerBtn.disabled = !trailerKey;
    trailerBtn.title = trailerKey ? 'Putar trailer' : 'Trailer belum tersedia di TMDb';
  } catch (error) {
    console.warn('Detail film unggulan belum tersedia:', error.message);
  }
}

function renderMovies(list) {
  movies = list || [];
  selectedIndex = 0;
  if (!movies.length) {
    grid.innerHTML = '';
    showStatus('empty', 'Film tidak ditemukan', 'Coba gunakan kata kunci atau judul film yang berbeda.');
    return;
  }
  clearStatus();
  renderRail(movies);
  selectFeatured(0, false);
}

async function loadMovies({ reset = true } = {}) {
  if (requestController) requestController.abort();
  requestController = new AbortController();
  if (reset) {
    currentPage = 1; movies = []; grid.innerHTML = '';
    showStatus('loading', 'Sedang memuat film', 'Mengambil rekomendasi film dari TMDb...');
  } else { loadMoreBtn.disabled = true; loadMoreBtn.textContent = 'Memuat...'; }
  try {
    const page = reset ? 1 : currentPage + 1;
    const data = await apiFetch(`${API}/movies?type=${currentMode}&page=${page}`, { signal: requestController.signal });
    currentPage = data.page || page; totalPages = data.total_pages || 1;
    clearStatus();
    if (reset) renderMovies(data.results || []);
    else {
      const previousLength = movies.length;
      movies = [...movies, ...(data.results || [])];
      renderRail(movies);
      selectedIndex = Math.max(0, previousLength - 1);
      selectFeatured(selectedIndex, false);
    }
    resultCount.textContent = `${Number(data.total_results || 0).toLocaleString('id-ID')} film tersedia`;
    loadMoreBtn.hidden = currentPage >= totalPages;
  } catch (error) {
    if (error.name === 'AbortError') return;
    showStatus('error', 'Film belum dapat dimuat', error.message);
  } finally { loadMoreBtn.disabled = false; loadMoreBtn.innerHTML = 'Muat lebih banyak <span>↓</span>'; }
}

async function searchMovies(query, page = 1, append = false) {
  if (requestController) requestController.abort();
  requestController = new AbortController();
  if (!append) { grid.innerHTML = ''; movies = []; showStatus('loading', 'Mencari film', `Menelusuri judul “${query}”...`); }
  else { loadMoreBtn.disabled = true; loadMoreBtn.textContent = 'Memuat...'; }
  try {
    const data = await apiFetch(`${API}/search?q=${encodeURIComponent(query)}&page=${page}`, { signal: requestController.signal });
    currentPage = data.page || page; totalPages = data.total_pages || 1;
    if (append) {
      const oldLength = movies.length;
      movies = [...movies, ...(data.results || [])]; renderRail(movies); selectFeatured(oldLength, false);
    } else renderMovies(data.results || []);
    resultCount.textContent = `${Number(data.total_results || 0).toLocaleString('id-ID')} hasil pencarian`;
    loadMoreBtn.hidden = currentPage >= totalPages || !data.results?.length;
  } catch (error) {
    if (error.name === 'AbortError') return;
    showStatus('error', 'Pencarian bermasalah', error.message);
  } finally { loadMoreBtn.disabled = false; loadMoreBtn.innerHTML = 'Muat lebih banyak <span>↓</span>'; }
}

async function openMovie(id) {
  return openContent('movie', id);
}

async function openContent(type, id) {
  homeView.hidden = true; browseView.hidden = true; detailView.hidden = false;
  detailContent.innerHTML = `<div class="status-box"><div class="spinner"></div><strong>Memuat detail ${type === 'tv' ? 'serial' : 'film'}</strong><span>Mohon tunggu sebentar...</span></div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  try {
    const endpoint = type === 'tv' ? `${API}/tv/${id}` : `${API}/movies/${id}`;
    const content = await apiFetch(endpoint);
    renderDetail(content, type);
  } catch (error) { detailContent.innerHTML = `<div class="status-box"><strong>Detail belum tersedia</strong><span>${escapeHtml(error.message)}</span></div>`; }
}

function renderDetail(movie, type = 'movie') {
  const isTv = type === 'tv';
  const title = movie.title || movie.name || movie.original_title || movie.original_name || 'Tanpa judul';
  const backdrop = posterUrl(movie.backdrop_path, 'original'), poster = posterUrl(movie.poster_path);
  const genres = (movie.genres || []).map(g => `<span class="genre-chip">${escapeHtml(g.name)}</span>`).join('');
  const cast = (movie.credits?.cast || []).slice(0, 8).map(person => {
    const photo = posterUrl(person.profile_path, 'w185');
    return `<div class="cast-card">${photo ? `<img src="${photo}" alt="${escapeHtml(person.name)}" loading="lazy">` : '<div class="cast-placeholder"></div>'}<strong>${escapeHtml(person.name)}</strong><span>${escapeHtml(person.character || '')}</span></div>`;
  }).join('');
  const date = isTv ? movie.first_air_date : movie.release_date;
  const runtime = isTv
    ? `${movie.number_of_seasons || 0} season · ${movie.number_of_episodes || 0} episode`
    : (movie.runtime ? `${movie.runtime} menit` : 'Tidak tersedia');
  const release = date ? new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' }) : 'Belum tersedia';
  const videos = movie.videos?.results || [];
  const trailer = videos.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official && v.key) || videos.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.key) || videos.find(v => v.site === 'YouTube' && v.key);
  const trailerAction = trailer ? `<button type="button" class="primary-btn detail-trailer" data-trailer-key="${escapeHtml(trailer.key)}" data-trailer-title="${escapeHtml(title)}">▶ Watch Trailer</button>` : '<span class="trailer-unavailable">Trailer belum tersedia di TMDb.</span>';
  detailContent.innerHTML = `<section class="detail-hero">${backdrop ? `<img class="detail-backdrop" src="${backdrop}" alt="">` : ''}<div class="detail-shade"></div><div class="detail-main">${poster ? `<img class="detail-poster" src="${poster}" alt="Poster ${escapeHtml(title)}">` : ''}<div class="detail-copy"><span class="eyebrow">${isTv ? 'TV SERIES DETAILS' : 'MOVIE DETAILS'}</span><h1>${escapeHtml(title)}</h1><div class="detail-meta"><span class="meta-pill">★ ${Number(movie.vote_average || 0).toFixed(1)} / 10</span><span class="meta-pill">${escapeHtml(yearOf(date))}</span><span class="meta-pill">${escapeHtml(runtime)}</span></div><p>${escapeHtml(movie.overview || 'Sinopsis untuk konten ini belum tersedia.')}</p><div class="detail-actions">${trailerAction}</div></div></div></section><section class="detail-lower"><div><h3>Genre</h3><div class="genre-list">${genres || '<span class="movie-year">Belum tersedia</span>'}</div><h3 style="margin-top:26px">Informasi</h3><p class="movie-year">${isTv ? 'Tanggal tayang perdana' : 'Tanggal rilis'}: ${escapeHtml(release)}<br>Bahasa asli: ${escapeHtml((movie.original_language || '-').toUpperCase())}<br>Status: ${escapeHtml(movie.status || '-')}</p></div><div><h3>Pemeran utama</h3><div class="cast-list">${cast || '<span class="movie-year">Informasi pemeran belum tersedia.</span>'}</div></div></section>`;
}

function renderExploreRail(targetId, items, type = 'movie') {
  const target = document.getElementById(targetId);
  if (!target) return;
  if (!items?.length) {
    target.innerHTML = '<p class="rail-empty">Konten belum tersedia.</p>';
    return;
  }
  target.innerHTML = items.slice(0, 12).map(item => {
    const title = item.title || item.name || item.original_title || 'Tanpa judul';
    const date = item.release_date || item.first_air_date || '';
    const image = posterUrl(item.poster_path);
    return `<article class="explore-card" data-content-type="${type}" data-id="${Number(item.id)}" tabindex="0" role="button" aria-label="Lihat detail ${escapeHtml(title)}">
      <div class="explore-poster">${image ? `<img src="${image}" alt="Poster ${escapeHtml(title)}" loading="lazy" onerror="this.style.display='none'">` : '<div class="poster-fallback">No Poster</div>'}
        <span class="explore-rating">★ ${Number(item.vote_average || 0).toFixed(1)}</span>
      </div><div class="explore-card-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(yearOf(date))}</span></div>
    </article>`;
  }).join('');
}

async function loadExploreSections() {
  const genreChips = document.getElementById('genreChips');
  const countryChips = document.getElementById('countryChips');
  try {
    const [genresData, countriesData, movieData, tvData] = await Promise.all([
      apiFetch(`${API}/genres`), apiFetch(`${API}/countries`),
      apiFetch(`${API}/movies?type=popular&page=1`), apiFetch(`${API}/tv?page=1`)
    ]);
    const genres = (genresData.genres || []).slice(0, 12);
    genreChips.innerHTML = `<button class="filter-chip" data-filter="all">All</button>` + genres.map((g, i) => `<button class="filter-chip ${i === 0 ? 'active' : ''}" data-filter="${Number(g.id)}">${escapeHtml(g.name)}</button>`).join('');
    const preferredCountries = ['ID','KR','JP','US','GB','IN','TH','FR','CN','ES'];
    const countries = (countriesData || []).filter(c => preferredCountries.includes(c.iso_3166_1));
    countries.sort((a,b) => preferredCountries.indexOf(a.iso_3166_1) - preferredCountries.indexOf(b.iso_3166_1));
    countryChips.innerHTML = `<button class="filter-chip" data-country="all">All</button>` + countries.map(c => `<button class="filter-chip ${c.iso_3166_1 === 'KR' ? 'active' : ''}" data-country="${escapeHtml(c.iso_3166_1)}">${escapeHtml(c.english_name || c.native_name)}</button>`).join('');
    renderExploreRail('moviesRail', movieData.results || []);
    renderExploreRail('tvRail', tvData.results || [], 'tv');
    const initialGenre = genres[0];
    if (initialGenre) {
      const genreData = await apiFetch(`${API}/discover?genre=${initialGenre.id}&page=1`);
      renderExploreRail('genreRail', genreData.results || []);
    }
    const initialCountry = countries.find(c => c.iso_3166_1 === 'KR') || countries[0];
    if (initialCountry) {
      const countryData = await apiFetch(`${API}/discover?country=${encodeURIComponent(initialCountry.iso_3166_1)}&page=1`);
      renderExploreRail('countryRail', countryData.results || []);
    }
  } catch (error) {
    [genreChips, countryChips].forEach(el => { if (el) el.innerHTML = '<span class="chip-skeleton">Kategori belum dapat dimuat.</span>'; });
    ['genreRail','countryRail','moviesRail','tvRail'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.children.length) el.innerHTML = `<p class="rail-empty">${escapeHtml(error.message)}</p>`;
    });
  }
}

async function loadGenreRail(genreId) {
  const rail = document.getElementById('genreRail');
  rail.innerHTML = '<p class="rail-empty">Memuat pilihan film...</p>';
  try {
    const data = await apiFetch(`${API}/discover?genre=${encodeURIComponent(genreId)}&page=1`);
    renderExploreRail('genreRail', data.results || []);
  } catch (error) { rail.innerHTML = `<p class="rail-empty">${escapeHtml(error.message)}</p>`; }
}

async function loadCountryRail(countryCode) {
  const rail = document.getElementById('countryRail');
  rail.innerHTML = '<p class="rail-empty">Memuat film dari negara pilihan...</p>';
  try {
    const data = await apiFetch(`${API}/discover?country=${encodeURIComponent(countryCode)}&page=1`);
    renderExploreRail('countryRail', data.results || []);
  } catch (error) { rail.innerHTML = `<p class="rail-empty">${escapeHtml(error.message)}</p>`; }
}

function showExploreResults(title, endpointLabel, url) {
  homeView.hidden = false; detailView.hidden = true;
  currentQuery = ''; searchInput.value = ''; clearSearch.hidden = true;
  sectionTitle.textContent = title;
  sectionEyebrow.textContent = endpointLabel;
  showStatus('loading', 'Memuat katalog', 'Mengambil data terbaru dari TMDb...');
  loadMoreBtn.hidden = true;
  document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
  apiFetch(url).then(data => {
    movies = data.results || []; selectedIndex = 0;
    if (!movies.length) { grid.innerHTML = ''; showStatus('empty', 'Belum ada konten', 'Belum ada data untuk kategori ini.'); return; }
    clearStatus(); renderRail(movies); selectFeatured(0, false);
    resultCount.textContent = `${Number(data.total_results || 0).toLocaleString('id-ID')} hasil`;
    loadMoreBtn.hidden = true;
  }).catch(error => showStatus('error', 'Katalog belum dapat dimuat', error.message));
}

function setActiveNav(id) {
  ['homeNav','genreNav','countryNav','popularNav','tvNav'].forEach(navId => {
    document.getElementById(navId)?.classList.toggle('active', navId === id);
  });
}

function renderBrowseGrid(items, append = false) {
  const target = document.getElementById('browseGrid');
  const cards = (items || []).map(item => {
    const title = item.title || item.name || item.original_title || 'Tanpa judul';
    const date = item.release_date || item.first_air_date || '';
    const image = posterUrl(item.poster_path);
    return `<article class="browse-card" data-content-type="movie" data-id="${Number(item.id)}" tabindex="0" role="button" aria-label="Lihat detail ${escapeHtml(title)}">
      <div class="browse-poster">${image ? `<img src="${image}" alt="Poster ${escapeHtml(title)}" loading="lazy" onerror="this.style.display='none'">` : '<div class="poster-fallback">No Poster</div>'}<span class="explore-rating">★ ${Number(item.vote_average || 0).toFixed(1)}</span></div>
      <div class="browse-card-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(yearOf(date))}</span></div>
    </article>`;
  }).join('');
  if (!append) target.innerHTML = cards || '<div class="browse-empty">Belum ada film untuk kategori ini.</div>';
  else target.insertAdjacentHTML('beforeend', cards);
}

async function loadBrowseResults({ append = false } = {}) {
  const gridEl = document.getElementById('browseGrid');
  const countEl = document.getElementById('browseResultCount');
  const more = document.getElementById('browseLoadMore');
  if (!append) {
    browsePage = 1;
    gridEl.innerHTML = '<div class="browse-empty"><div class="spinner"></div>Memuat film dari TMDb...</div>';
    more.hidden = true;
  } else {
    more.disabled = true;
    more.textContent = 'Memuat...';
  }
  const params = new URLSearchParams({ page: String(append ? browsePage + 1 : 1) });
  if (browseValue !== 'all') params.set(browseKind === 'genre' ? 'genre' : 'country', browseValue);
  try {
    const data = await apiFetch(`${API}/discover?${params.toString()}`);
    browsePage = data.page || (append ? browsePage + 1 : 1);
    browseTotalPages = data.total_pages || 1;
    browseItems = append ? [...browseItems, ...(data.results || [])] : (data.results || []);
    renderBrowseGrid(data.results || [], append);
    countEl.textContent = `${Number(data.total_results || 0).toLocaleString('id-ID')} film ditemukan`;
    more.hidden = browsePage >= browseTotalPages || browsePage >= 500;
  } catch (error) {
    if (!append) gridEl.innerHTML = `<div class="browse-empty">${escapeHtml(error.message)}<br><button class="secondary-btn" id="retryBrowse">Coba lagi</button></div>`;
    countEl.textContent = 'Gagal memuat katalog';
    const retry = document.getElementById('retryBrowse');
    retry?.addEventListener('click', () => loadBrowseResults());
  } finally {
    more.disabled = false;
    more.textContent = 'Muat lebih banyak ↓';
  }
}

async function openBrowsePage(kind) {
  browseKind = kind;
  browseValue = 'all';
  homeView.hidden = true;
  detailView.hidden = true;
  browseView.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setActiveNav(kind === 'genre' ? 'genreNav' : 'countryNav');
  const title = kind === 'genre' ? 'Jelajahi Genre' : 'Jelajahi Negara';
  document.getElementById('browseEyebrow').textContent = kind === 'genre' ? 'TEMUKAN CERITA FAVORITMU' : 'SINEMA DARI SELURUH DUNIA';
  document.getElementById('browseTitle').textContent = title;
  document.getElementById('browseDescription').textContent = kind === 'genre'
    ? 'Pilih genre untuk menemukan film sesuai suasana hatimu.'
    : 'Pilih negara asal produksi untuk menjelajahi film dari berbagai negara.';
  document.getElementById('browseResultsTitle').textContent = kind === 'genre' ? 'Semua genre' : 'Semua negara';
  const filters = document.getElementById('browseFilters');
  filters.innerHTML = '<span class="chip-skeleton">Memuat kategori...</span>';
  try {
    if (kind === 'genre') {
      const data = await apiFetch(`${API}/genres`);
      const genres = data.genres || [];
      filters.innerHTML = `<button class="filter-chip active" data-browse-value="all">Semua</button>` + genres.map(g => `<button class="filter-chip" data-browse-value="${Number(g.id)}">${escapeHtml(g.name)}</button>`).join('');
    } else {
      const data = await apiFetch(`${API}/countries`);
      const preferred = ['ID','KR','JP','US','GB','IN','TH','FR','CN','ES','DE','IT','AU','CA','TW','HK','MY','SG'];
      const countries = (data || []).slice().sort((a,b) => {
        const ai = preferred.indexOf(a.iso_3166_1), bi = preferred.indexOf(b.iso_3166_1);
        return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || (a.english_name || '').localeCompare(b.english_name || '');
      });
      filters.innerHTML = `<button class="filter-chip active" data-browse-value="all">Semua negara</button>` + countries.map(c => `<button class="filter-chip" data-browse-value="${escapeHtml(c.iso_3166_1)}">${escapeHtml(c.english_name || c.native_name || c.iso_3166_1)}</button>`).join('');
    }
    await loadBrowseResults();
  } catch (error) {
    filters.innerHTML = `<span class="chip-skeleton">${escapeHtml(error.message)}</span>`;
    document.getElementById('browseGrid').innerHTML = '';
  }
}

function showCatalog(mode = 'trending') {
  homeView.hidden = false; detailView.hidden = true; browseView.hidden = true; currentMode = mode; currentQuery = '';
  setActiveNav(mode === 'popular' ? 'popularNav' : 'homeNav');
  searchInput.value = ''; clearSearch.hidden = true;
  sectionTitle.textContent = mode === 'popular' ? 'Film populer' : 'Trending minggu ini';
  sectionEyebrow.textContent = mode === 'popular' ? 'PALING BANYAK DITONTON' : 'PILIHAN UNTUKMU';
  loadMovies({ reset: true });
}

document.getElementById('homeNav').addEventListener('click', () => showCatalog('trending'));
document.getElementById('popularNav').addEventListener('click', () => showCatalog('popular'));
document.getElementById('genreNav').addEventListener('click', () => openBrowsePage('genre'));
document.getElementById('countryNav').addEventListener('click', () => openBrowsePage('country'));
document.getElementById('browseBackBtn').addEventListener('click', () => showCatalog('trending'));
document.getElementById('browseLoadMore').addEventListener('click', () => loadBrowseResults({ append: true }));
document.getElementById('browseFilters').addEventListener('click', event => {
  const chip = event.target.closest('[data-browse-value]');
  if (!chip) return;
  browseValue = chip.dataset.browseValue;
  document.querySelectorAll('#browseFilters .filter-chip').forEach(el => el.classList.toggle('active', el === chip));
  document.getElementById('browseResultsTitle').textContent = browseValue === 'all' ? (browseKind === 'genre' ? 'Semua genre' : 'Semua negara') : chip.textContent;
  loadBrowseResults();
});
const browseGridEl = document.getElementById('browseGrid');
browseGridEl.addEventListener('click', event => { const card = event.target.closest('.browse-card[data-id]'); if (card) openContent('movie', card.dataset.id); });
browseGridEl.addEventListener('keydown', event => { const card = event.target.closest('.browse-card[data-id]'); if (card && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); openContent('movie', card.dataset.id); } });
document.getElementById('tvNav').addEventListener('click', () => { showStatus('empty', 'TV Series', 'Katalog saat ini difokuskan pada film. Data serial TV belum diaktifkan.'); document.getElementById('catalogSection').scrollIntoView({behavior:'smooth'}); });
document.getElementById('prevMovie').addEventListener('click', () => selectFeatured(selectedIndex - 1));
document.getElementById('nextMovie').addEventListener('click', () => selectFeatured(selectedIndex + 1));
trailerBtn.addEventListener('click', () => { if (trailerKey) openTrailer(trailerKey, `${heroTitle.textContent} — Trailer`); });
document.getElementById('closeTrailer').addEventListener('click', closeTrailer);
trailerModal.addEventListener('click', event => { if (event.target === trailerModal) closeTrailer(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !trailerModal.hidden) closeTrailer(); });
detailContent.addEventListener('click', event => { const button = event.target.closest('[data-trailer-key]'); if (button) openTrailer(button.dataset.trailerKey, `${button.dataset.trailerTitle || 'Film'} — Trailer`); });
detailBtn.addEventListener('click', () => { if (selectedMovie) openMovie(selectedMovie.id); });
document.getElementById('backBtn').addEventListener('click', () => { detailView.hidden = true; browseView.hidden = true; homeView.hidden = false; window.scrollTo({top:0,behavior:'smooth'}); });
document.getElementById('searchForm').addEventListener('submit', event => { event.preventDefault(); const query = searchInput.value.trim(); if (query) { currentQuery = query; sectionTitle.textContent = `Hasil: ${query}`; sectionEyebrow.textContent = 'PENCARIAN FILM'; searchMovies(query); document.getElementById('catalogSection').scrollIntoView({behavior:'smooth'}); } });
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim(); clearSearch.hidden = !query; clearTimeout(searchTimer);
  if (!query) { currentQuery = ''; sectionTitle.textContent = currentMode === 'popular' ? 'Film populer' : 'Trending minggu ini'; sectionEyebrow.textContent = 'PILIHAN UNTUKMU'; loadMovies({reset:true}); return; }
  currentQuery = query; sectionTitle.textContent = `Hasil: ${query}`; sectionEyebrow.textContent = 'PENCARIAN FILM';
  searchTimer = setTimeout(() => searchMovies(query), 450);
});
clearSearch.addEventListener('click', () => { searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); searchInput.focus(); });
loadMoreBtn.addEventListener('click', () => currentQuery ? searchMovies(currentQuery, currentPage + 1, true) : loadMovies({reset:false}));
grid.addEventListener('click', event => { const card = event.target.closest('.movie-card'); if (card) selectFeatured(Number(card.dataset.index)); });
grid.addEventListener('keydown', event => { if ((event.key === 'Enter' || event.key === ' ') && event.target.classList.contains('movie-card')) { event.preventDefault(); selectFeatured(Number(event.target.dataset.index)); } });
['genreRail', 'countryRail', 'moviesRail', 'tvRail'].forEach(railId => {
  const rail = document.getElementById(railId);
  rail.addEventListener('click', event => {
    const card = event.target.closest('.explore-card[data-id]');
    if (card) openContent(card.dataset.contentType || 'movie', card.dataset.id);
  });
  rail.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.explore-card[data-id]');
    if (card) { event.preventDefault(); openContent(card.dataset.contentType || 'movie', card.dataset.id); }
  });
});

document.getElementById('genreChips').addEventListener('click', event => {
  const chip = event.target.closest('[data-filter]'); if (!chip) return;
  document.querySelectorAll('#genreChips .filter-chip').forEach(el => el.classList.toggle('active', el === chip));
  if (chip.dataset.filter === 'all') {
    document.getElementById('genreRail').innerHTML = '<p class="rail-empty">Pilih genre untuk melihat film.</p>';
  } else loadGenreRail(chip.dataset.filter);
});
document.getElementById('countryChips').addEventListener('click', event => {
  const chip = event.target.closest('[data-country]'); if (!chip) return;
  document.querySelectorAll('#countryChips .filter-chip').forEach(el => el.classList.toggle('active', el === chip));
  if (chip.dataset.country === 'all') {
    document.getElementById('countryRail').innerHTML = '<p class="rail-empty">Pilih negara untuk melihat film.</p>';
  } else loadCountryRail(chip.dataset.country);
});
document.getElementById('moreMoviesBtn').addEventListener('click', () => showCatalog('popular'));
document.getElementById('moreTvBtn').addEventListener('click', async () => {
  const button = document.getElementById('moreTvBtn');
  button.disabled = true; button.textContent = 'Loading...';
  try {
    const data = await apiFetch(`${API}/tv?page=2`);
    const rail = document.getElementById('tvRail');
    const holder = document.createElement('div');
    holder.innerHTML = (data.results || []).map(item => {
      const title = item.name || 'Tanpa judul'; const image = posterUrl(item.poster_path);
      return `<article class="explore-card" data-content-type="tv" data-id="${Number(item.id)}" tabindex="0" role="button" aria-label="Lihat detail ${escapeHtml(title)}"><div class="explore-poster">${image ? `<img src="${image}" alt="Poster ${escapeHtml(title)}" loading="lazy">` : '<div class="poster-fallback">No Poster</div>'}<span class="explore-rating">★ ${Number(item.vote_average || 0).toFixed(1)}</span></div><div class="explore-card-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(yearOf(item.first_air_date))}</span></div></article>`;
    }).join('');
    rail.append(...holder.children); button.textContent = 'Loaded';
  } catch (error) { button.textContent = 'Coba lagi'; console.warn(error); }
  finally { button.disabled = false; }
});

showCatalog('trending');
loadExploreSections();
