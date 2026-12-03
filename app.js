(function (root) {
  'use strict';

  const Bean = typeof module === 'object' && module.exports && typeof require === 'function' ? require('./bean-intelligence.js') : root.CoffeeBeanIntelligence;
  const STORAGE_KEY = 'coffee-brew-lab:data:v1';
  const BACKUP_KEY = 'coffee-brew-lab:last-backup';
  const BACKUP_MAX_BYTES = 5 * 1024 * 1024;
  const SCORE_LABELS = {
    sweetness: 'Sweetness · kemanisan', acidity: 'Acidity · keasaman',
    bitterness: 'Bitterness · kepahitan', body: 'Body · berat di mulut',
    overall: 'Nilai keseluruhan'
  };
  const CATEGORIES = { manual: 'Manual brew', cold: 'Cold brew', other: 'Lainnya' };
  const EMPTY = () => ({ schemaVersion: 2, recipes: [] });
  const VERSION_KEYS = ['id', 'number', 'name', 'date', 'category', 'tool', 'beans', 'coffeeGrams', 'waterMl', 'temperatureC', 'grind', 'durationSeconds', 'process', 'ingredients', 'tastingNotes', 'scores', 'beanMetadata'];
  const ROAST_LABELS = { light: 'Light', 'light-medium': 'Light-medium', medium: 'Medium', 'medium-dark': 'Medium-dark', dark: 'Dark', unknown: 'Nggak diketahui' };
  const SPECIES_LABELS = { arabica: 'Arabica', robusta: 'Robusta', liberica: 'Liberica', blend: 'Blend', other: 'Lainnya', unknown: 'Nggak diketahui' };
  const METADATA_LABELS = { roastDate: 'Tanggal roasting', roastLevel: 'Roast level', species: 'Spesies kopi', processingMethod: 'Proses pascapanen', packageOpeningDate: 'Kemasan dibuka', storageMethod: 'Cara penyimpanan', grinderIdentity: 'Grinder', grinderSetting: 'Setelan grinder' };

  class BrewError extends Error {
    constructor(message, field) { super(message); this.name = 'BrewError'; this.field = field; }
  }
  const fail = (message, field) => { throw new BrewError(message, field); };
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  function knownKeys(value, keys, label) {
    if (Object.keys(value).some(key => !keys.includes(key))) fail(label + ' memuat field yang belum didukung. Data tidak diubah agar informasi tambahan tetap aman.');
  }
  const uid = () => root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() : 'brew-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const textValue = (value, label, max = 10000) => {
    if (value === undefined || value === null) return '';
    if (typeof value !== 'string' || value.length > max) fail(label + ' tidak valid atau terlalu panjang.');
    return value;
  };
  const numericValue = (value, label, positive = false, integer = false) => {
    if (value === undefined || value === null) return null;
    if (typeof value !== 'number' || !Number.isFinite(value) || (positive ? value <= 0 : value < 0) || (integer && !Number.isSafeInteger(value))) {
      fail(label + ' harus berupa angka ' + (positive ? 'lebih dari nol.' : 'nol atau lebih.'));
    }
    return value;
  };
  const dateValid = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

  function validateVersion(input) {
    if (!isObject(input)) fail('Versi eksperimen tidak valid.');
    knownKeys(input, VERSION_KEYS, 'Versi ini');
    if (typeof input.id !== 'string' || !input.id.trim() || input.id.length > 200) fail('Identitas versi tidak valid.');
    if (!Number.isSafeInteger(input.number) || input.number < 1) fail('Nomor versi tidak valid.');
    const name = textValue(input.name, 'Nama resep', 120).trim();
    if (!name) fail('Isi nama resep dulu.', 'recipe-name');
    if (!Object.hasOwn(CATEGORIES, input.category)) fail('Pilih dulu kategori seduhannya.', 'category');
    const date = textValue(input.date, 'Tanggal', 10);
    if (date && !dateValid(date)) fail('Tanggal seduhnya belum valid. Cek lagi, ya.', 'brew-date');
    if (input.scores !== undefined && !isObject(input.scores)) fail('Format skor tasting tidak valid.');
    if (input.scores) knownKeys(input.scores, Object.keys(SCORE_LABELS), 'Skor ini');
    const scores = {};
    for (const key of Object.keys(SCORE_LABELS)) {
      const value = input.scores && input.scores[key];
      if (value === undefined || value === null) scores[key] = null;
      else if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) scores[key] = value;
      else fail(SCORE_LABELS[key] + ' harus berupa bilangan bulat 1–5 atau belum dinilai.', key);
    }
    return {
      id: input.id, number: input.number, name, date, category: input.category,
      tool: textValue(input.tool, 'Alat', 200), beans: textValue(input.beans, 'Biji kopi', 200),
      coffeeGrams: numericValue(input.coffeeGrams, 'Dosis kopi', true),
      waterMl: numericValue(input.waterMl, 'Air seduh', true),
      temperatureC: numericValue(input.temperatureC, 'Suhu air'),
      grind: textValue(input.grind, 'Ukuran giling', 200),
      durationSeconds: numericValue(input.durationSeconds, 'Durasi', false, true),
      process: textValue(input.process, 'Catatan proses'),
      ingredients: textValue(input.ingredients, 'Bahan tambahan'),
      tastingNotes: textValue(input.tastingNotes, 'Tasting notes'), scores,
      beanMetadata: Bean.validateMetadata(input.beanMetadata, { brewDate: date })
    };
  }

  function normalizeData(input) {
    if (!isObject(input) || ![1, 2].includes(input.schemaVersion) || !Array.isArray(input.recipes)) {
      fail('Format cadangan ini belum dikenali. Pakai file JSON Coffee Brew Lab dengan versi format 1 atau 2.');
    }
    knownKeys(input, ['app', 'schemaVersion', 'exportedAt', 'recipes'], 'Cadangan ini');
    if (input.app !== undefined && input.app !== 'Coffee Brew Lab') fail('File ini bukan cadangan Coffee Brew Lab.');
    const ids = new Set();
    const recipes = input.recipes.map(recipe => {
      if (!isObject(recipe) || typeof recipe.id !== 'string' || !recipe.id.trim() || recipe.id.length > 200 || ids.has(recipe.id)) fail('Identitas resep kosong atau berulang.');
      knownKeys(recipe, ['id', 'versions'], 'Resep ini');
      ids.add(recipe.id);
      if (!Array.isArray(recipe.versions) || recipe.versions.length === 0) fail('Setiap resep harus memiliki setidaknya satu versi.');
      const numbers = new Set();
      const versions = recipe.versions.map(item => {
        if (input.schemaVersion === 1 && isObject(item) && item.beanMetadata !== undefined) fail('Metadata biji perlu memakai format cadangan 2. File format 1 ini belum diubah.');
        const version = validateVersion(item);
        if (ids.has(version.id) || numbers.has(version.number)) fail('Identitas atau nomor versi berulang.');
        ids.add(version.id); numbers.add(version.number);
        return version;
      }).sort((a, b) => a.number - b.number);
      return { id: recipe.id, versions };
    });
    return { schemaVersion: 2, recipes };
  }

  function parseBackup(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch { fail('File ini nggak bisa dibaca sebagai JSON. Pilih file cadangan Coffee Brew Lab yang utuh.'); }
    return normalizeData(parsed);
  }
  function serializeBackup(data, now = new Date().toISOString()) {
    const clean = normalizeData(data);
    return JSON.stringify({ app: 'Coffee Brew Lab', schemaVersion: 2, exportedAt: now, recipes: clean.recipes }, null, 2);
  }
  function importableBackupText(text) {
    if (new TextEncoder().encode(text).byteLength > BACKUP_MAX_BYTES) fail('Cadangan JSON ini lebih dari 5 MiB dan belum bisa dipulihkan lewat aplikasi. Cadangan standar tidak diunduh. Gunakan Unduh raw data untuk pemulihan dan jangan hapus jurnal ini.');
    return text;
  }
  function createRecipe(data, fields) {
    const next = normalizeData(data);
    next.recipes.push({ id: uid(), versions: [validateVersion({ ...fields, id: uid(), number: 1 })] });
    return next;
  }
  function findVersion(data, recipeId, versionId) {
    const recipe = data.recipes.find(item => item.id === recipeId);
    const version = recipe && recipe.versions.find(item => item.id === versionId);
    if (!version) fail('Versi ini nggak ketemu. Buka lagi resepnya dari koleksi.');
    return { recipe, version };
  }
  function duplicateVersion(data, recipeId, versionId, fields = {}) {
    const next = normalizeData(data);
    const { recipe, version } = findVersion(next, recipeId, versionId);
    recipe.versions.push(validateVersion({ ...version, ...fields, id: uid(), number: Math.max(...recipe.versions.map(item => item.number)) + 1 }));
    return next;
  }
  function updateVersion(data, recipeId, versionId, fields) {
    const next = normalizeData(data);
    const { recipe, version } = findVersion(next, recipeId, versionId);
    recipe.versions[recipe.versions.indexOf(version)] = validateVersion({ ...version, ...fields, id: version.id, number: version.number });
    return next;
  }
  function parseDecimal(input, label = 'Nilai', options = {}) {
    const text = String(input === undefined || input === null ? '' : input).trim();
    if (!text) return null;
    if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) fail(label + ' perlu diisi angka. Koma atau titik boleh dipakai untuk desimal.');
    const value = Number(text.replace(',', '.'));
    return numericValue(value, label, Boolean(options.positive));
  }
  const formatNumber = value => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(value);
  function ratio(coffeeGrams, waterMl) {
    if (!(coffeeGrams > 0) || !(waterMl > 0) || !Number.isFinite(waterMl / coffeeGrams)) return null;
    return '1:' + formatNumber(waterMl / coffeeGrams);
  }
  function formatDuration(seconds) {
    if (seconds === null || seconds === undefined) return 'Belum dicatat';
    const parts = [];
    const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds % 3600 / 60), rest = seconds % 60;
    if (hours) parts.push(hours + ' jam');
    if (minutes) parts.push(minutes + ' menit');
    if (rest || !parts.length) parts.push(rest + ' detik');
    return parts.join(' ');
  }
  function formatDate(value) {
    return value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value + 'T12:00:00')) : 'Belum dicatat';
  }
  function formatMetadata(version, key) {
    const value = version.beanMetadata && version.beanMetadata[key];
    if (key === 'roastLevel') return ROAST_LABELS[value] || 'Belum dicatat';
    if (key === 'species') return SPECIES_LABELS[value] || 'Belum dicatat';
    if (['roastDate', 'packageOpeningDate'].includes(key)) return formatDate(value);
    return value === null || value === undefined || value === '' ? 'Belum dicatat' : String(value);
  }
  function compareVersions(left, right) {
    const rows = [];
    const add = (key, label, a, b) => rows.push({ key, label, left: a, right: b, different: a !== b });
    const blank = value => value === null || value === undefined || value === '' ? 'Belum dicatat' : String(value);
    const unit = (value, suffix) => value === null || value === undefined ? 'Belum dicatat' : formatNumber(value) + ' ' + suffix;
    add('name', 'Nama resep', left.name, right.name);
    add('date', 'Tanggal', formatDate(left.date), formatDate(right.date));
    add('category', 'Kategori', CATEGORIES[left.category], CATEGORIES[right.category]);
    for (const [key, label] of [['tool', 'Alat / metode'], ['beans', 'Biji kopi']]) add(key, label, blank(left[key]), blank(right[key]));
    for (const [key, label, suffix] of [['coffeeGrams', 'Dosis kopi', 'g'], ['waterMl', 'Air seduh', 'ml'], ['temperatureC', 'Suhu air', '°C']]) {
      add(key, label, unit(left[key], suffix), unit(right[key], suffix));
      rows[rows.length - 1].different = left[key] !== right[key];
    }
    add('ratio', 'Rasio kopi : air', ratio(left.coffeeGrams, left.waterMl) || 'Belum dicatat', ratio(right.coffeeGrams, right.waterMl) || 'Belum dicatat');
    add('grind', 'Ukuran giling', blank(left.grind), blank(right.grind));
    add('durationSeconds', 'Durasi seduh', formatDuration(left.durationSeconds), formatDuration(right.durationSeconds));
    for (const [key, label] of [['process', 'Langkah / proses'], ['ingredients', 'Bahan tambahan'], ['tastingNotes', 'Tasting notes']]) add(key, label, blank(left[key]), blank(right[key]));
    for (const [key, label] of Object.entries(SCORE_LABELS)) {
      const a = left.scores && left.scores[key], b = right.scores && right.scores[key];
      const score = value => value === undefined || value === null ? 'Belum dinilai' : value + ' / 5';
      add(key, label, score(a), score(b));
    }
    for (const [key, label] of Object.entries(METADATA_LABELS)) add('beanMetadata.' + key, label, formatMetadata(left, key), formatMetadata(right, key));
    const age = version => {
      const days = Bean.roastAgeDays(version.beanMetadata && version.beanMetadata.roastDate, version.date);
      return days === null ? 'Belum diketahui' : days + ' hari';
    };
    add('roastAgeDays', 'Umur biji saat diseduh', age(left), age(right));
    return rows;
  }

  const core = { STORAGE_KEY, BACKUP_MAX_BYTES, importableBackupText, SCORE_LABELS, CATEGORIES, EMPTY, validateVersion, normalizeData, parseBackup, serializeBackup, createRecipe, duplicateVersion, updateVersion, parseDecimal, ratio, formatDuration, compareVersions };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  if (!root.document) return;

  const document = root.document;
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const state = { data: EMPTY(), raw: null, corruptRaw: null, storageProblem: false, migrationPending: false, writing: false, view: 'home', recipeId: null, versionId: null, editor: null, dirty: false, pending: null, pendingSchema: null, compareFilter: 'all', confirm: null };
  // Navigation belongs to this tab's history, never to the journal's storage schema.
  const navigation = { session: uid(), index: 0, current: null, busy: false, resume: null, homeScroll: 0 };
  const countVersions = data => data.recipes.reduce((sum, recipe) => sum + recipe.versions.length, 0);
  const latest = recipe => recipe.versions[recipe.versions.length - 1];
  const today = () => { const now = new Date(); return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-'); };
  function notify(message, tone = 'success') {
    $('global-message').textContent = message;
    $('global-message').dataset.tone = tone;
    $('global-message').hidden = false;
  }
  function load() {
    try {
      state.raw = root.localStorage.getItem(STORAGE_KEY);
      state.data = state.raw === null ? EMPTY() : parseBackup(state.raw);
      state.migrationPending = state.raw !== null && JSON.parse(state.raw).schemaVersion === 1;
      $('migration-warning').hidden = !state.migrationPending;
    } catch (error) {
      state.storageProblem = true;
      state.corruptRaw = state.raw;
      $('storage-warning').textContent = 'Catatan belum bisa dibaca. Data lama belum diubah. Buka Cadangan untuk mengunduh data yang belum terbaca, atau pulihkan file cadangan yang valid. ' + (state.raw === null ? 'Cek izin penyimpanan situs di Chrome.' : '');
      $('storage-warning').hidden = false;
    }
  }
  function markUncertainWrite() {
    state.storageProblem = true;
    $('storage-warning').textContent = 'Penyimpanan berubah atau belum bisa dibaca setelah penulisan. Salinan pemulihan tetap ada. Salin isian yang belum disimpan, lalu muat ulang; aplikasi tidak mengembalikan data lama secara otomatis.';
    $('storage-warning').hidden = false;
    $('activate-v2').disabled = true;
    renderBackup();
  }
  async function withJournalWrite(action) {
    if (state.writing) fail('Penyimpanan masih diproses. Isian tetap ada; tunggu sebentar sebelum mencoba lagi.');
    if (root.isSecureContext !== true || !root.navigator?.locks?.request) fail('Simpan dan migrasi perlu HTTPS serta Web Locks di Chrome yang mendukungnya. Isian belum diubah. Kalkulator dan unduhan raw tetap bisa dipakai.');
    state.writing = true;
    const controls = [...document.querySelectorAll('#recipe-form input, #recipe-form select, #recipe-form textarea, #recipe-form button, .main-nav button, #import-file, #restore-button, #activate-v2')].map(control => [control, control.disabled]);
    controls.forEach(([control]) => { control.disabled = true; });
    let entered = false;
    try {
      return await root.navigator.locks.request(STORAGE_KEY, { mode: 'exclusive' }, () => { entered = true; return action(); });
    } catch (error) {
      if (error.name === 'BrewError' || error.name === 'StorageMigrationError') throw error;
      if (entered) { markUncertainWrite(); fail('Proses penyimpanan terhenti dan hasilnya belum bisa dipastikan. Isian tetap ada; muat ulang sebelum melanjutkan. Tidak ada rollback otomatis.'); }
      fail('Kunci penyimpanan belum bisa diperoleh. Isian dan data lama tetap dipertahankan. Coba lagi setelah tab lain selesai atau muat ulang Chrome.');
    } finally {
      state.writing = false;
      controls.forEach(([control, disabled]) => { control.disabled = disabled; });
      if (state.storageProblem) $('activate-v2').disabled = true;
    }
  }
  async function persist(next, restoring = false) {
    const clean = normalizeData(next);
    if (state.migrationPending) fail('Aktifkan format V1.2 dari pemberitahuan di atas dulu. Data lama dan isian di sini belum diubah.');
    if (state.storageProblem && !restoring) fail('Penyimpanan belum bisa dibaca. Isian di sini tetap ada. Pulihkan cadangan yang valid atau cek izin penyimpanan situs di Chrome.');
    return withJournalWrite(() => {
      let current;
      try { current = root.localStorage.getItem(STORAGE_KEY); }
      catch { fail('Penyimpanan browser belum bisa diakses. Isian di sini tetap ada. Cek izin penyimpanan situs di Chrome.'); }
      if (current !== state.raw) fail('Catatan berubah di tab lain. Isian di sini tetap ada. Salin dulu isian yang belum disimpan, lalu muat ulang halaman untuk membuka data terbaru.');
      const serialized = JSON.stringify(clean);
      try { root.localStorage.setItem(STORAGE_KEY, serialized); }
      catch { fail('Catatan belum tersimpan. Penyimpanan browser mungkin penuh atau diblokir. Isian di sini tetap ada. Cek ruang HP dan izin penyimpanan situs.'); }
      let verified;
      try { verified = root.localStorage.getItem(STORAGE_KEY) === serialized; } catch { verified = false; }
      if (!verified) { markUncertainWrite(); fail('Hasil penulisan belum bisa dipastikan. Isian tetap ada; muat ulang untuk melihat data terbaru. Tidak ada rollback otomatis.'); }
      state.data = clean; state.raw = serialized; state.storageProblem = false; state.corruptRaw = null;
      $('storage-warning').hidden = true;
      return clean;
    });
  }
  async function activateV2() {
    if (!state.migrationPending || navigation.busy || state.confirm || state.writing) return;
    if (!await ask('Aktifkan format V1.2?', 'Tutup tab Coffee Brew Lab versi lama dulu. Salinan data lama akan disimpan untuk pemulihan sebelum format jurnal diperbarui. Backup baru memakai format 2 dan perlu V1.2 untuk dibuka. Kalau ruang browser penuh atau ada konflik, aktivasi dihentikan.', 'Aktifkan V1.2')) return;
    try {
      const result = await withJournalWrite(() => root.CoffeeStorageMigration.migrateStorage(root.localStorage, { key: STORAGE_KEY, expectedRaw: state.raw, normalize: normalizeData }));
      state.data = result.data; state.raw = result.raw; state.migrationPending = false;
      $('migration-warning').hidden = true;
      renderBackup();
      notify('Format V1.2 aktif. ID, versi, dan catatan lama tetap ada. Salinan sebelum migrasi tersimpan di browser ini.');
    } catch (error) {
      if (error.primaryWritten) markUncertainWrite();
      notify(error.message, 'error');
    }
  }
  function ask(title, description, confirmText = 'Lanjutkan') {
    if (state.confirm) return Promise.resolve(false);
    return new Promise(resolve => {
      const dialog = $('confirm-dialog');
      const opener = document.activeElement;
      $('dialog-title').textContent = title; $('dialog-description').textContent = description; $('dialog-confirm').textContent = confirmText;
      const finish = value => {
        if (!state.confirm) return;
        state.confirm = null;
        dialog.close();
        if (opener && opener.isConnected && !opener.closest('[hidden]')) opener.focus({ preventScroll: true });
        resolve(value);
      };
      state.confirm = finish;
      $('dialog-cancel').onclick = () => finish(false);
      $('dialog-confirm').onclick = () => finish(true);
      dialog.oncancel = event => { event.preventDefault(); finish(false); };
      dialog.showModal();
      $('dialog-cancel').focus();
    });
  }
  async function canLeave() {
    if (state.writing) { notify('Penyimpanan masih diproses. Tunggu sebelum pindah layar.', 'info'); return false; }
    if (!state.dirty) return true;
    const allowed = await ask('Keluar tanpa menyimpan?', 'Catatan ini belum disimpan. Kalau keluar sekarang, perubahan akan dibuang.', 'Buang perubahan');
    if (allowed) state.dirty = false;
    return allowed;
  }
  function routeSnapshot() {
    return {
      app: 'Coffee Brew Lab', session: navigation.session, index: navigation.index,
      view: state.view, recipeId: state.recipeId, versionId: state.versionId,
      editor: state.editor, compareLeft: $('compare-left').value, compareRight: $('compare-right').value,
      compareFilter: state.compareFilter, scrollY: root.scrollY
    };
  }
  function rememberScroll() {
    if (!navigation.current) return;
    navigation.current = { ...navigation.current, scrollY: root.scrollY };
    if (navigation.current.view === 'home') navigation.homeScroll = root.scrollY;
    root.history.replaceState(navigation.current, '');
  }
  function syncRoute() {
    navigation.current = routeSnapshot();
    root.history.replaceState(navigation.current, '');
  }
  function showView(view, { record = 'push', scrollY = 0 } = {}) {
    if (record !== 'none') rememberScroll();
    state.view = view;
    document.body.dataset.view = view;
    document.querySelectorAll('.view').forEach(section => { section.hidden = section.id !== view + '-view'; });
    document.querySelectorAll('[data-nav]').forEach(button => {
      const active = button.dataset.nav === (view === 'backup' ? 'backup' : view === 'tools' ? 'tools' : view === 'editor' ? 'new' : 'home');
      if (button.classList.contains('nav-button')) {
        button.classList.toggle('is-active', active);
        if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
      }
    });
    const title = { home: 'Jurnal Seduhan', editor: 'Catat Eksperimen', detail: 'Detail Resep', compare: 'Bandingkan Versi', backup: 'Cadangan Jurnal', tools: 'Brew Tools' }[view];
    document.title = 'Coffee Brew Lab — ' + title;
    if (record === 'push') navigation.index++;
    if (record !== 'none') {
      navigation.current = { ...routeSnapshot(), scrollY };
      root.history[record === 'push' ? 'pushState' : 'replaceState'](navigation.current, '');
    }
    root.scrollTo({ top: scrollY, behavior: 'instant' });
    $('main-content').focus({ preventScroll: true });
  }
  function travelHistory(delta) {
    return new Promise(resolve => {
      navigation.resume = resolve;
      root.history.go(delta);
    });
  }
  function restoreRoute(route) {
    // History can refer to versions removed by a successfully restored backup.
    // Clear hidden comparison DOM as well, so old tasting notes cannot reappear.
    clearComparison();
    state.recipeId = route.recipeId;
    state.versionId = route.versionId;
    state.compareFilter = route.compareFilter === 'different' ? 'different' : 'all';
    try {
      if (route.view === 'editor') {
        const editor = route.editor;
        if (!editor || !['new', 'edit', 'duplicate'].includes(editor.mode)) throw new Error('Invalid editor');
        openEditor(editor.mode, editor.mode === 'new' ? null : selected().version, { record: 'none', scrollY: route.scrollY });
      } else if (route.view === 'detail' || route.view === 'compare') {
        const recipe = state.data.recipes.find(item => item.id === state.recipeId);
        if (!recipe) throw new Error('Recipe no longer available');
        if (!recipe.versions.some(version => version.id === state.versionId)) state.versionId = latest(recipe).id;
        renderDetail();
        const view = route.view === 'compare' && !prepareCompare(route.compareLeft, route.compareRight) ? 'detail' : route.view;
        showView(view, { record: 'none', scrollY: view === route.view ? route.scrollY : 0 });
      } else {
        if (route.view === 'backup') renderBackup(); else if (route.view !== 'tools') renderHome();
        showView(['backup', 'tools'].includes(route.view) ? route.view : 'home', { record: 'none', scrollY: route.scrollY });
      }
    } catch {
      // A restored backup may no longer contain a recipe from an older history entry.
      state.recipeId = null; state.versionId = null; state.dirty = false;
      renderHome(); showView('home', { record: 'none' });
    }
    syncRoute();
  }
  async function onHistoryChange(event) {
    if (navigation.resume) {
      const resume = navigation.resume; navigation.resume = null; resume(); return;
    }
    const target = event.state;
    if (!target || target.session !== navigation.session || !Number.isInteger(target.index)) return;
    const current = navigation.current;
    const delta = target.index - navigation.index;
    if (!delta || navigation.busy) return;
    navigation.busy = true;
    try {
      if (state.confirm || state.dirty || state.writing) {
        // Return to the untouched editor before asking; cancel preserves both DOM and history.
        await travelHistory(-delta);
        if (state.confirm) { state.confirm(false); return; }
        if (state.writing) return;
        if (!await canLeave()) return;
        await travelHistory(delta);
      }
      navigation.index = target.index;
      navigation.current = target;
      $('global-message').hidden = true;
      restoreRoute(target);
    } finally {
      navigation.busy = false;
      if (navigation.current === current) root.scrollTo({ top: current.scrollY, behavior: 'instant' });
    }
  }
  function renderHome() {
    const recipes = [...state.data.recipes].reverse();
    $('recipe-count').textContent = recipes.length;
    $('version-count').textContent = countVersions(state.data);
    $('collection-caption').textContent = recipes.length ? recipes.length + ' resep · ' + countVersions(state.data) + ' versi eksperimen' : 'Mulai dari satu resep dulu';
    $('empty-state').hidden = recipes.length !== 0;
    $('home-view').classList.toggle('has-recipes', recipes.length !== 0);
    $('recipe-list').innerHTML = recipes.map(recipe => {
      const version = latest(recipe);
      const score = version.scores.overall;
      return '<article class="recipe-card"><div class="recipe-card-top"><span class="method-badge">' + escape(CATEGORIES[version.category]) + '</span><span class="version-badge">V' + version.number + '</span></div><h3><button type="button" class="card-link" data-open="' + escape(recipe.id) + '">' + escape(version.name) + '</button></h3><p class="recipe-meta">' + escape(version.beans || 'Biji kopi belum dicatat') + '</p><div class="recipe-details"><span>' + (version.coffeeGrams === null ? 'Dosis —' : escape(formatNumber(version.coffeeGrams)) + ' g') + '</span><span>' + escape(ratio(version.coffeeGrams, version.waterMl) || 'Rasio —') + '</span><span>' + escape(version.durationSeconds === null ? 'Durasi —' : formatDuration(version.durationSeconds)) + '</span><span>' + escape(version.tool || CATEGORIES[version.category]) + '</span></div><div class="recipe-footer"><span>' + escape(formatDate(version.date)) + '</span><span class="recipe-version-count">' + recipe.versions.length + ' versi</span><span class="card-rating">' + (score === null ? 'Belum dinilai' : '★ ' + score + ' / 5') + '</span></div></article>';
    }).join('');
  }
  function selected() { return findVersion(state.data, state.recipeId, state.versionId); }
  function renderDetail() {
    const { recipe, version } = selected();
    $('detail-title').textContent = version.name;
    $('detail-subtitle').textContent = [version.beans || 'Biji kopi belum dicatat', formatDate(version.date)].join(' · ');
    $('detail-method').textContent = CATEGORIES[version.category];
    $('compare-button').disabled = recipe.versions.length < 2;
    $('compare-button').title = recipe.versions.length < 2 ? 'Bikin satu versi lagi biar bisa dibandingkan.' : '';
    $('compare-help').hidden = recipe.versions.length >= 2;
    $('version-tabs').innerHTML = recipe.versions.map(item => '<button type="button" class="version-tab' + (item.id === version.id ? ' is-active' : '') + '" aria-pressed="' + (item.id === version.id) + '" data-version="' + escape(item.id) + '">V' + item.number + '<span>' + escape(formatDate(item.date)) + '</span></button>').join('');
    const unit = (value, suffix) => value === null ? 'Belum dicatat' : formatNumber(value) + ' ' + suffix;
    const rows = [['Dosis kopi', unit(version.coffeeGrams, 'g')], ['Air seduh', unit(version.waterMl, 'ml')], ['Rasio kopi : air', ratio(version.coffeeGrams, version.waterMl) || 'Belum dicatat'], ['Suhu air', unit(version.temperatureC, '°C')], ['Ukuran giling', version.grind || 'Belum dicatat'], ['Durasi seduh', formatDuration(version.durationSeconds)], ['Alat / metode', version.tool || 'Belum dicatat']];
    const notes = (title, content) => '<section class="detail-card"><h2>' + escape(title) + '</h2><p class="notes-text">' + escape(content || 'Belum dicatat') + '</p></section>';
    const scores = Object.entries(SCORE_LABELS).map(([key, label]) => {
      const value = version.scores[key];
      const meter = value === null ? '' : '<span class="score-meter" aria-hidden="true">' + Array.from({ length: 5 }, (_, index) => '<span class="' + (index < value ? 'is-filled' : '') + '"></span>').join('') + '</span>';
      return '<div class="score-tile' + (key === 'overall' ? ' is-overall' : '') + '"><span class="score-name">' + escape(label) + '</span><strong class="score-value">' + (value === null ? '<span class="score-unrated">Belum dinilai</span>' : value + '<small> / 5</small>') + '</strong>' + meter + '</div>';
    }).join('');
    $('detail-content').innerHTML = '<div class="detail-grid"><section class="detail-card"><h2>Detail seduhan <span class="version-badge">V' + version.number + '</span></h2><dl class="detail-list">' + rows.map(([label, value]) => '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join('') + '</dl></section><section class="detail-card"><h2>Karakter rasa</h2><div class="score-summary">' + scores + '</div><p class="score-hint">1 = rendah, 5 = tinggi. Intensitas bukan soal enak atau nggak. Nilai keseluruhan: seberapa cocok rasanya di lidah gw.</p></section>' + notes('Tasting notes', version.tastingNotes) + notes('Langkah / catatan proses', version.process) + notes('Bahan tambahan', version.ingredients) + '</div>';
    const beanRows = Object.entries(METADATA_LABELS).map(([key, label]) => [label, formatMetadata(version, key)]);
    const roastDays = Bean.roastAgeDays(version.beanMetadata && version.beanMetadata.roastDate, version.date);
    beanRows.push(['Umur biji saat diseduh', roastDays === null ? 'Belum diketahui' : roastDays + ' hari']);
    $('detail-content').innerHTML += '<section class="detail-card bean-detail"><h2>Biji, grinder &amp; penyimpanan</h2><dl class="detail-list">' + beanRows.map(([label, value]) => '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join('') + '</dl><p class="score-hint">Umur biji dihitung dari tanggal roasting ke tanggal seduh yang dicatat, bukan hari ini. Ini bukan tanggal kedaluwarsa.</p></section>';
  }
  function renderCompare() {
    const { recipe } = selected();
    const a = recipe.versions.find(version => version.id === $('compare-left').value);
    const b = recipe.versions.find(version => version.id === $('compare-right').value);
    $('compare-left-date').textContent = a ? formatDate(a.date) : '';
    $('compare-right-date').textContent = b ? formatDate(b.date) : '';
    if (!a || !b) return;
    const rows = compareVersions(a, b);
    const differences = rows.filter(row => row.different).length;
    $('comparison-summary').textContent = a.id === b.id ? 'Ini versi yang sama. Pilih versi lain buat lihat bedanya.' : differences ? differences + ' bagian berbeda antara V' + a.number + ' dan V' + b.number + '.' : 'Isi kedua versi ini masih sama.';
    const visible = rows.filter(row => state.compareFilter !== 'different' || row.different);
    $('comparison-empty').hidden = visible.length !== 0;
    $('comparison-list').hidden = visible.length === 0;
    document.querySelectorAll('[data-compare-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.compareFilter === state.compareFilter)));
    $('comparison-list').innerHTML = visible.map(row => '<div class="comparison-row' + (row.different ? ' is-different' : '') + (['process', 'ingredients', 'tastingNotes'].includes(row.key) ? ' is-long' : '') + '" data-compare-key="' + row.key + '"><div class="comparison-label">' + escape(row.label) + (row.different ? '<span class="difference-tag">Berbeda</span>' : '') + '</div><div class="comparison-values"><div class="comparison-value"><small>V' + a.number + '</small><strong>' + escape(row.left) + '</strong></div><div class="comparison-value"><small>V' + b.number + '</small><strong>' + escape(row.right) + '</strong></div></div></div>').join('');
  }
  function clearComparison() {
    for (const id of ['compare-left', 'compare-right']) {
      $(id).innerHTML = ''; $(id).value = '';
      $(id + '-date').textContent = '';
    }
    $('compare-subtitle').textContent = '';
    $('comparison-summary').textContent = '';
    $('comparison-list').innerHTML = ''; $('comparison-list').hidden = true;
    $('comparison-empty').hidden = true;
  }
  function prepareCompare(leftId, rightId) {
    clearComparison();
    const { recipe } = selected();
    if (recipe.versions.length < 2) return false;
    $('compare-subtitle').textContent = latest(recipe).name + ' · Yang berubah ditandai.';
    const options = recipe.versions.map(version => '<option value="' + escape(version.id) + '">V' + version.number + '</option>').join('');
    $('compare-left').innerHTML = options; $('compare-right').innerHTML = options;
    $('compare-left').value = recipe.versions.some(version => version.id === leftId) ? leftId : recipe.versions[Math.max(0, recipe.versions.length - 2)].id;
    $('compare-right').value = recipe.versions.some(version => version.id === rightId) ? rightId : latest(recipe).id;
    renderCompare();
    return true;
  }
  function openCompare() {
    if (navigation.busy || state.writing || selected().recipe.versions.length < 2) return;
    state.compareFilter = 'all';
    if (prepareCompare()) showView('compare');
  }
  function updateRatio() {
    let value = null;
    try { value = ratio(parseDecimal($('coffee-grams').value), parseDecimal($('water-ml').value)); } catch { /* Keep the hint while typing. */ }
    $('ratio-preview').textContent = value ? 'Rasio kopi : air  ' + value + ' · Bahan tambahan nggak ikut dihitung.' : 'Isi dosis kopi dan air buat lihat rasio.';
  }
  const fieldIds = { name: 'recipe-name', date: 'brew-date', category: 'category', tool: 'tool', beans: 'beans', coffeeGrams: 'coffee-grams', waterMl: 'water-ml', temperatureC: 'temperature', grind: 'grind', process: 'process', ingredients: 'ingredients', tastingNotes: 'tasting-notes' };
  const metadataFieldIds = { roastDate: 'bean-roast-date', roastLevel: 'bean-roast-level', species: 'bean-species', processingMethod: 'bean-processing', packageOpeningDate: 'bean-open-date', storageMethod: 'bean-storage', grinderIdentity: 'bean-grinder', grinderSetting: 'bean-grinder-setting' };
  function setDateInputValue(id, value) {
    const input = $(id);
    input.type = 'date'; input.removeAttribute('inputmode'); input.removeAttribute('placeholder');
    input.value = value;
    // Native date inputs can clear valid legacy ISO year 0000. Keep the exact
    // accepted date editable instead of silently dropping it on the next save.
    if (value && input.value !== value) {
      input.type = 'text'; input.setAttribute('inputmode', 'text'); input.setAttribute('placeholder', 'YYYY-MM-DD'); input.value = value;
    }
  }
  function updateEditorRoastAge() {
    try {
      const days = Bean.roastAgeDays($('bean-roast-date').value, $('brew-date').value);
      $('editor-roast-age').textContent = days === null ? 'Isi tanggal roasting dan tanggal seduh untuk melihat umur biji saat diseduh.' : 'Umur biji saat diseduh: ' + days + ' hari. Ini bukan tanggal kedaluwarsa.';
    } catch (error) { $('editor-roast-age').textContent = error.message; }
  }
  function clearFormErrors() {
    $('form-error').hidden = true;
    $('recipe-form').querySelectorAll('[aria-invalid]').forEach(field => {
      field.removeAttribute('aria-invalid');
      const errorId = field.id + '-error';
      const descriptions = (field.getAttribute('aria-describedby') || '').split(' ').filter(id => id && id !== errorId);
      if (descriptions.length) field.setAttribute('aria-describedby', descriptions.join(' ')); else field.removeAttribute('aria-describedby');
    });
    $('recipe-form').querySelectorAll('.field-error').forEach(error => error.remove());
  }
  function setScore(key, value) {
    $(key).querySelectorAll('input[type="radio"]').forEach(input => { input.checked = input.value === String(value ?? ''); });
  }
  function readScore(key) {
    const input = $(key).querySelector('input:checked');
    return !input || input.value === '' ? null : Number(input.value);
  }
  function openEditor(mode, source = null, options = {}) {
    state.editor = { mode, recipeId: state.recipeId, versionId: state.versionId };
    $('recipe-form').reset(); clearFormErrors();
    for (const [key, id] of Object.entries(fieldIds)) {
      const value = source ? source[key] ?? '' : key === 'date' ? today() : '';
      if (key === 'date') setDateInputValue(id, value); else $(id).value = value;
    }
    for (const [key, id] of Object.entries(metadataFieldIds)) {
      const value = source && source.beanMetadata ? source.beanMetadata[key] ?? '' : '';
      if (['roastDate', 'packageOpeningDate'].includes(key)) setDateInputValue(id, value); else $(id).value = value;
    }
    updateEditorRoastAge();
    for (const key of Object.keys(SCORE_LABELS)) setScore(key, source ? source.scores[key] : null);
    if (source && source.durationSeconds !== null) {
      $('duration-hours').value = Math.floor(source.durationSeconds / 3600);
      $('duration-minutes').value = Math.floor(source.durationSeconds % 3600 / 60);
      $('duration-seconds').value = source.durationSeconds % 60;
    }
    const number = mode === 'new' ? 1 : mode === 'edit' ? source.number : Math.max(...selected().recipe.versions.map(version => version.number)) + 1;
    $('editor-version').textContent = 'V' + number;
    $('editor-eyebrow').textContent = mode === 'new' ? 'MULAI NGULIK' : mode === 'edit' ? 'RAPIKAN CATATAN' : 'COBA VERSI BARU';
    $('editor-title').textContent = mode === 'new' ? 'Catat hasil seduhan.' : mode === 'edit' ? 'Rapikan catatan V' + number + '.' : 'Coba racikan V' + number + '.';
    $('save-button').textContent = mode === 'edit' ? 'Simpan perubahan' : 'Simpan catatan';
    state.dirty = false; updateRatio(); showView('editor', options);
  }
  function readForm() {
    const fields = {};
    for (const [key, id] of Object.entries(fieldIds)) fields[key] = $(id).value.trim();
    for (const id of ['bean-roast-date', 'bean-open-date']) if ($(id).validity.badInput) fail('Tanggalnya belum lengkap atau belum valid. Cek lagi, ya.', id);
    try {
      fields.beanMetadata = Bean.validateMetadata(Object.fromEntries(Object.entries(metadataFieldIds).map(([key, id]) => [key, $(id).value])), { brewDate: fields.date });
    } catch (error) { error.field = metadataFieldIds[error.field] || (error.field === 'brewDate' ? 'brew-date' : null); throw error; }
    if (!fields.name) fail('Isi nama resep dulu.', 'recipe-name');
    if (!Object.hasOwn(CATEGORIES, fields.category)) fail('Pilih dulu kategori seduhannya.', 'category');
    if ($('brew-date').validity.badInput) fail('Tanggal seduhnya belum valid. Cek lagi, ya.', 'brew-date');
    for (const [key, label, positive] of [['coffeeGrams', 'Dosis kopi', true], ['waterMl', 'Air seduh', true], ['temperatureC', 'Suhu air', false]]) {
      try { fields[key] = parseDecimal(fields[key], label, { positive }); }
      catch (error) { error.field = fieldIds[key]; throw error; }
    }
    const ids = ['duration-hours', 'duration-minutes', 'duration-seconds'];
    const values = ids.map((id, index) => {
      const text = $(id).value;
      if ($(id).validity.badInput || (text && !/^\d+$/.test(text))) fail('Isi durasi pakai angka bulat, mulai dari 0.', id);
      const value = text === '' ? 0 : Number(text);
      if (!Number.isSafeInteger(value) || (index > 0 && value > 59)) fail(index > 0 ? 'Menit dan detik cuma 0–59. Kalau lebih lama, pakai kolom Jam.' : 'Angka jamnya belum valid. Pakai angka bulat mulai dari 0.', id);
      return value;
    });
    fields.durationSeconds = ids.every(id => $(id).value === '') ? null : values[0] * 3600 + values[1] * 60 + values[2];
    fields.scores = {};
    for (const key of Object.keys(SCORE_LABELS)) fields.scores[key] = readScore(key);
    return fields;
  }
  function formError(error) {
    $('form-error').textContent = error.message; $('form-error').hidden = false;
    if (error.field && $(error.field)) {
      const field = $(error.field), errorId = error.field + '-error';
      const details = field.closest('details');
      if (details) details.open = true;
      const message = document.createElement('p');
      message.className = 'field-error'; message.id = errorId; message.textContent = error.message;
      const target = field.closest('.field') || field.parentElement;
      target.append(message);
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), errorId].filter(Boolean).join(' '));
      (field.querySelector('input') || field).focus();
    }
    else $('form-error').scrollIntoView({ block: 'center' });
  }
  async function saveForm(event) {
    event.preventDefault();
    if (navigation.busy || state.confirm || state.writing) return;
    clearFormErrors();
    try {
      const fields = readForm();
      const editor = state.editor;
      let next;
      if (editor.mode === 'new') next = createRecipe(state.data, fields);
      else if (editor.mode === 'duplicate') next = duplicateVersion(state.data, editor.recipeId, editor.versionId, fields);
      else next = updateVersion(state.data, editor.recipeId, editor.versionId, fields);
      const result = await persist(next);
      if (editor.mode === 'new') { const recipe = result.recipes[result.recipes.length - 1]; state.recipeId = recipe.id; state.versionId = latest(recipe).id; }
      else { state.recipeId = editor.recipeId; state.versionId = editor.mode === 'duplicate' ? latest(result.recipes.find(recipe => recipe.id === editor.recipeId)).id : editor.versionId; }
      state.dirty = false; renderHome(); renderDetail(); showView('detail', { record: 'replace' }); notify('Catatan V' + selected().version.number + ' tersimpan di browser ini.');
    } catch (error) { formError(error); }
  }
  function renderBackup() {
    $('backup-count').textContent = state.data.recipes.length + ' resep · ' + countVersions(state.data) + ' versi eksperimen';
    $('export-button').disabled = state.storageProblem;
    $('export-raw-button').hidden = false;
    try {
      const snapshots = root.CoffeeStorageMigration.listRecoverySnapshots(root.localStorage, STORAGE_KEY);
      $('recovery-list').innerHTML = snapshots.length ? snapshots.map(snapshot => '<button type="button" class="button button-secondary" data-recovery-key="' + escape(snapshot.key) + '">Unduh salinan sebelum migrasi ' + (snapshot.index ? '#' + (snapshot.index + 1) : '#1') + '</button>').join(' ') : '<p>Belum ada salinan sebelum migrasi di browser ini.</p>';
    } catch { $('recovery-list').textContent = 'Daftar salinan pemulihan belum bisa dibaca. Cek izin penyimpanan Chrome.'; }
    try {
      const last = root.localStorage.getItem(BACKUP_KEY);
      $('last-backup').textContent = last && !Number.isNaN(Date.parse(last)) ? 'Unduhan terakhir dimulai: ' + new Date(last).toLocaleString('id-ID') + '. Cek file di Downloads.' : 'File cadangan bisa diunduh ke HP.';
    } catch { $('last-backup').textContent = 'File cadangan bisa diunduh ke HP.'; }
  }
  function currentPrimaryRaw() {
    try { return root.localStorage.getItem(STORAGE_KEY); }
    catch {
      if (state.corruptRaw !== null) return state.corruptRaw;
      fail('Raw data belum bisa dibaca. Cek izin penyimpanan Chrome; jangan hapus data situs.');
    }
  }
  function prepareStandardBackup(now = new Date().toISOString()) {
    if (state.writing) fail('Penyimpanan masih diproses. Tunggu sebelum membuat cadangan.');
    if (state.storageProblem) fail('Catatan belum bisa dipastikan dari penyimpanan. Muat ulang atau unduh raw data dulu sebelum membuat cadangan.');
    let raw;
    try { raw = root.localStorage.getItem(STORAGE_KEY); } catch { fail('Penyimpanan belum bisa dibaca. Gunakan unduhan raw untuk pemulihan bila tersedia.'); }
    if (raw !== state.raw) fail('Catatan berubah di tab lain. Cadangan dari memori lama tidak diunduh. Muat ulang untuk membuat cadangan data terbaru; raw data tetap bisa diunduh.');
    return importableBackupText(serializeBackup(state.data, now));
  }
  function download(text, filename) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob), anchor = document.createElement('a');
    anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
    root.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function importFile(event) {
    if (state.writing) return;
    state.pending = null; state.pendingSchema = null; $('restore-button').disabled = true;
    const file = event.target.files[0];
    if (!file) { $('import-summary').hidden = true; return; }
    const token = file;
    $('import-summary').textContent = 'Lagi cek file…'; $('import-summary').hidden = false; $('import-summary').dataset.tone = 'info';
    try {
      if (file.size > BACKUP_MAX_BYTES) fail('File terlalu besar. Batasnya 5 MiB.');
      const text = await file.text();
      const data = parseBackup(text);
      if ($('import-file').files[0] !== token) return;
      state.pending = data; state.pendingSchema = JSON.parse(text).schemaVersion;
      $('import-summary').textContent = 'File format ' + state.pendingSchema + ' siap dipulihkan: ' + data.recipes.length + ' resep dan ' + countVersions(data) + ' versi. ' + (state.pendingSchema === 1 ? 'Backup lama ini belum membawa metadata biji V1.2. ' : '') + 'Kalau dilanjutkan, seluruh catatan saat ini termasuk metadata akan diganti dengan isi file ini. Unduh cadangan catatan yang sekarang dulu kalau masih ingin disimpan.';
      $('import-summary').dataset.tone = 'success'; $('restore-button').disabled = false;
    } catch (error) {
      if ($('import-file').files[0] !== token) return;
      $('import-summary').textContent = error.message + ' Catatan saat ini belum diubah.'; $('import-summary').dataset.tone = 'error';
    }
  }
  async function restore() {
    if (!state.pending || state.writing || state.confirm) return;
    const data = state.pending;
    if (!await ask('Ganti seluruh catatan?', 'Pulihkan ' + data.recipes.length + ' resep dan ' + countVersions(data) + ' versi dari file ini. Seluruh catatan dan metadata saat ini akan diganti. ' + (state.pendingSchema === 1 ? 'File format 1 ini belum membawa metadata biji V1.2. ' : '') + 'Unduh cadangan catatan yang sekarang dulu kalau masih ingin disimpan.', 'Ganti dan pulihkan')) return;
    try {
      await persist(data, true); state.pending = null; state.pendingSchema = null; state.recipeId = null; state.versionId = null;
      clearComparison(); state.compareFilter = 'all';
      $('import-file').value = ''; $('import-summary').hidden = true; $('restore-button').disabled = true;
      renderHome(); renderBackup(); notify('Cadangan berhasil dipulihkan. Resep, versi, dan skor sudah ada di koleksi.');
    } catch (error) { notify(error.message, 'error'); }
  }
  async function navigate(target) {
    if (navigation.busy || state.confirm || state.writing) return;
    if (['home', 'backup', 'tools'].includes(target) && state.view === target) return;
    if (!await canLeave()) return;
    $('global-message').hidden = true;
    if (target === 'new') openEditor('new');
    else if (target === 'tools') showView('tools');
    else if (target === 'backup') { renderBackup(); showView('backup'); }
    else { renderHome(); showView('home', { scrollY: navigation.homeScroll }); }
  }
  async function backFromEditor() {
    if (navigation.busy || state.confirm || state.writing) return;
    if (!await canLeave()) return;
    $('global-message').hidden = true;
    if (navigation.index > 0) root.history.back();
    else { renderHome(); showView('home', { record: 'replace', scrollY: navigation.homeScroll }); }
  }
  function backToDetail() {
    if (navigation.busy || state.confirm || state.writing) return;
    if (navigation.index > 0) root.history.back();
    else { renderDetail(); showView('detail', { record: 'replace' }); }
  }
  function updateViewport() {
    const viewport = root.visualViewport;
    // Chrome normally resizes the layout viewport for the keyboard. This also handles overlay keyboards.
    const offset = viewport ? Math.max(0, root.innerHeight - viewport.height - viewport.offsetTop) : 0;
    document.documentElement.style.setProperty('--keyboard-offset', Math.round(offset) + 'px');
  }
  function updateNavigationSpace() {
    const height = document.querySelector('.main-nav').getBoundingClientRect().height;
    if (height > 0) document.documentElement.style.setProperty('--bottom-nav-space', Math.ceil(height + 22) + 'px');
  }
  function editableDecimal(value) {
    const [coefficient, exponent] = String(value).split('e');
    if (exponent === undefined) return coefficient;
    const digits = coefficient.replace('.', '');
    const point = (coefficient.includes('.') ? coefficient.indexOf('.') : coefficient.length) + Number(exponent);
    return point <= 0 ? '0.' + '0'.repeat(-point) + digits : point >= digits.length ? digits + '0'.repeat(point - digits.length) : digits.slice(0, point) + '.' + digits.slice(point);
  }
  async function useCalculatedRecipe({ coffeeGrams, waterMl, source }) {
    if (navigation.busy || state.confirm || state.writing) return false;
    if (!['target', 'actual'].includes(source) || !Number.isFinite(coffeeGrams) || coffeeGrams <= 0 || !Number.isFinite(waterMl) || waterMl <= 0) return false;
    if (!await canLeave()) return false;
    openEditor('new');
    $('coffee-grams').value = editableDecimal(coffeeGrams);
    $('water-ml').value = editableDecimal(waterMl);
    state.dirty = true; updateRatio();
    notify('Kopi dan air ' + (source === 'actual' ? 'aktual' : 'target') + ' sudah diisi ke resep baru. Angkanya masih bisa diedit dan belum disimpan. Metadata biji di Brew Tools tidak ikut disalin.');
    return true;
  }
  function start() {
    root.CoffeeBrewToolsUI.mount({ element: $('tools-view'), onUseRecipe: useCalculatedRecipe });
    load(); renderHome();
    if ('scrollRestoration' in root.history) root.history.scrollRestoration = 'manual';
    const saved = root.history.state;
    if (saved && saved.app === 'Coffee Brew Lab' && typeof saved.session === 'string' && Number.isInteger(saved.index)) {
      navigation.session = saved.session; navigation.index = saved.index;
      if (saved.view === 'home') navigation.homeScroll = saved.scrollY || 0;
      if (saved.view === 'editor') showView('home', { record: 'replace' }); else restoreRoute(saved);
    } else showView('home', { record: 'replace' });
    root.addEventListener('popstate', onHistoryChange);
    let scrollFrame = null;
    root.addEventListener('scroll', () => {
      if (scrollFrame !== null || navigation.busy) return;
      scrollFrame = root.requestAnimationFrame(() => {
        scrollFrame = null;
        if (!navigation.busy) rememberScroll();
      });
    }, { passive: true });
    updateViewport();
    updateNavigationSpace();
    if (root.ResizeObserver) new root.ResizeObserver(updateNavigationSpace).observe(document.querySelector('.main-nav'));
    root.addEventListener('resize', updateNavigationSpace);
    if (root.visualViewport) {
      root.visualViewport.addEventListener('resize', updateViewport);
      root.visualViewport.addEventListener('scroll', updateViewport);
    }
    document.querySelector('.brand').addEventListener('click', event => { event.preventDefault(); navigate('home'); });
    document.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || navigation.busy || state.writing) return;
      if (button.dataset.recoveryKey) {
        try {
          const allowed = root.CoffeeStorageMigration.listRecoverySnapshots(root.localStorage, STORAGE_KEY).find(snapshot => snapshot.key === button.dataset.recoveryKey);
          if (!allowed) { notify('Salinan pemulihan ini belum tersedia. Buka ulang Cadangan.', 'info'); return; }
          download(allowed.raw, 'coffee-brew-lab-sebelum-v1.2-' + (allowed.index + 1) + '.json');
          notify('Unduhan salinan pemulihan dimulai. Cek file di Downloads.', 'info');
        } catch { notify('Salinan pemulihan belum bisa diakses. Cek izin penyimpanan Chrome.', 'error'); }
      }
      else if (button.dataset.nav) await navigate(button.dataset.nav);
      else if (button.dataset.action === 'new') await navigate('new');
      else if (button.dataset.action === 'back') await backFromEditor();
      else if (button.dataset.action === 'detail') backToDetail();
      else if (button.dataset.open) {
        const recipe = state.data.recipes.find(item => item.id === button.dataset.open);
        if (recipe) { state.recipeId = recipe.id; state.versionId = latest(recipe).id; $('global-message').hidden = true; renderDetail(); showView('detail'); }
      } else if (button.dataset.version) {
        state.versionId = button.dataset.version; renderDetail(); syncRoute();
        const active = $('version-tabs').querySelector('[aria-pressed="true"]');
        active.focus({ preventScroll: true });
      } else if (button.dataset.compareFilter) {
        state.compareFilter = button.dataset.compareFilter === 'different' ? 'different' : 'all';
        renderCompare(); syncRoute();
      }
    });
    $('recipe-form').addEventListener('submit', saveForm);
    $('recipe-form').addEventListener('input', () => { state.dirty = true; });
    $('recipe-form').addEventListener('change', () => { state.dirty = true; });
    for (const id of ['bean-roast-date', 'brew-date']) $(id).addEventListener('input', updateEditorRoastAge);
    $('activate-v2').addEventListener('click', activateV2);
    $('download-legacy').addEventListener('click', () => { if (state.migrationPending && state.raw !== null) download(state.raw, 'coffee-brew-lab-sebelum-v1.2.json'); });
    $('coffee-grams').addEventListener('input', updateRatio); $('water-ml').addEventListener('input', updateRatio);
    $('edit-button').addEventListener('click', () => { if (navigation.busy || state.writing) return; $('global-message').hidden = true; openEditor('edit', selected().version); });
    $('duplicate-button').addEventListener('click', () => { if (navigation.busy || state.writing) return; $('global-message').hidden = true; openEditor('duplicate', selected().version); });
    $('compare-button').addEventListener('click', openCompare);
    for (const id of ['compare-left', 'compare-right']) $(id).addEventListener('change', () => { renderCompare(); syncRoute(); });
    $('export-button').addEventListener('click', () => {
      try {
        const now = new Date().toISOString();
        const text = prepareStandardBackup(now);
        download(text, 'coffee-brew-lab-' + now.replace(/[:.]/g, '-') + '.json');
        try { root.localStorage.setItem(BACKUP_KEY, now); } catch { /* Export remains usable if only metadata fails. */ }
        renderBackup(); notify('Unduhan cadangan dimulai. Cek file di folder Downloads.');
      } catch (error) { notify(error.message, 'error'); }
    });
    $('export-raw-button').addEventListener('click', () => {
      try {
        const raw = currentPrimaryRaw();
        if (raw === null) { notify('Belum ada raw data di penyimpanan browser ini.', 'info'); return; }
        download(raw, 'coffee-brew-lab-raw-untuk-pemulihan.json');
        notify('Unduhan raw data dimulai. File ini untuk pemulihan; jika lebih dari 5 MiB, impor biasa belum mendukungnya.', 'info');
      } catch (error) { notify(error.message, 'error'); }
    });
    $('import-file').addEventListener('change', importFile); $('restore-button').addEventListener('click', restore);
    root.addEventListener('beforeunload', event => { if (state.dirty || state.writing) { event.preventDefault(); event.returnValue = ''; } });
    root.addEventListener('storage', event => { if (event.key === STORAGE_KEY || event.key === null) notify('Catatan berubah di tab lain. Salin dulu isian yang belum disimpan, lalu muat ulang halaman sebelum lanjut.', 'info'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(typeof globalThis !== 'undefined' ? globalThis : this);
