(function (root) {
  'use strict';

  const mounted = new WeakMap();
  const BEAN_FIELDS = ['roastDate', 'roastLevel', 'species', 'processingMethod', 'packageOpeningDate', 'storageMethod', 'grinderIdentity', 'grinderSetting'];
  const CALCULATOR_FIELDS = { mode: 'tools-mode', coffeeGrams: 'tools-coffee', waterMl: 'tools-water', ratioDenominator: 'tools-ratio', actualWaterMl: 'tools-actual-water' };
  const BEAN_CONTROLS = Object.fromEntries(BEAN_FIELDS.map(key => [key, 'tools-bean-' + key]));
  Object.assign(BEAN_CONTROLS, { brewDate: 'tools-bean-date', baselineTemperatureC: 'tools-bean-temperature', freshnessReferenceDays: 'tools-bean-freshness' });
  const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  const belowDisplayPrecision = value => value > 0 && value < 0.01;
  const format = value => belowDisplayPrecision(value) ? '<0,01' : numberFormat.format(value);
  const formatRatio = value => '1:' + (belowDisplayPrecision(value) ? '(' + format(value) + ')' : format(value));
  const formatDeviation = value => value === 0 ? '0' : (value > 0 ? '+' : '-') + (belowDisplayPrecision(Math.abs(value)) ? '<0,01' : numberFormat.format(Math.abs(value)));
  function inputDecimal(value) {
    const [coefficient, exponent] = String(value).split('e');
    if (exponent === undefined) return coefficient;
    const digits = coefficient.replace('.', '');
    const point = (coefficient.includes('.') ? coefficient.indexOf('.') : coefficient.length) + Number(exponent);
    return point <= 0 ? '0.' + '0'.repeat(-point) + digits : point >= digits.length ? digits + '0'.repeat(point - digits.length) : digits.slice(0, point) + '.' + digits.slice(point);
  }

  function mount({ element, onUseRecipe } = {}) {
    if (!element || !root.document) throw new Error('Layar Brew Tools belum tersedia.');
    if (mounted.has(element)) return mounted.get(element);
    const calculator = root.CoffeeBrewCalculator;
    const beans = root.CoffeeBeanIntelligence;
    if (!calculator || !beans) throw new Error('Modul Brew Tools belum tersedia.');
    const document = element.ownerDocument;
    const $ = id => element.querySelector('#' + id);
    const text = (id, value) => { $(id).textContent = value; };
    let result = null, usingRecipe = false;

    // All HTML here is static interface copy. User values and knowledge entries
    // are assigned as text, never interpreted as markup.
    element.innerHTML = `
      <div class="page-heading"><div><p class="eyebrow">HITUNG DULU, NGULIK LAGI</p><h1 id="tools-title">Brew Tools.</h1><p class="lede">Cari dosis, air, dan rasio buat seduhan berikutnya.</p></div></div>
      <section class="bt-card" aria-labelledby="tools-calculator-title">
        <h2 id="tools-calculator-title">Kalkulator seduhan</h2>
        <p class="bt-help">Rasio 1:15 berarti 1 g kopi untuk 15 ml air. Angka desimal boleh pakai koma atau titik.</p>
        <form id="tools-calculator-form" novalidate>
          <div class="field bt-mode"><label for="tools-mode">Mau hitung apa?</label><select id="tools-mode"><option value="water">Hitung air target</option><option value="coffee">Hitung dosis kopi</option><option value="ratio">Hitung rasio</option></select></div>
          <div class="bt-input-grid">
            <div class="field" id="tools-coffee-field"><label for="tools-coffee">Dosis kopi (g)</label><input id="tools-coffee" type="text" inputmode="decimal" autocomplete="off" value="15"></div>
            <div class="field" id="tools-water-field"><label for="tools-water">Air target (ml)</label><input id="tools-water" type="text" inputmode="decimal" autocomplete="off" value="225"></div>
            <div class="field" id="tools-ratio-field"><label for="tools-ratio">Angka rasio setelah 1:</label><input id="tools-ratio" type="text" inputmode="decimal" autocomplete="off" value="15" aria-describedby="tools-ratio-help"><small id="tools-ratio-help">Contoh: isi 15 untuk rasio 1:15.</small></div>
          </div>
          <fieldset id="tools-presets" class="bt-presets"><legend>Pilihan rasio</legend><div id="tools-preset-buttons" class="bt-preset-buttons"></div></fieldset>
          <div class="field bt-actual-input"><label for="tools-actual-water">Air aktual (ml, opsional)</label><input id="tools-actual-water" type="text" inputmode="decimal" autocomplete="off" aria-describedby="tools-actual-help"><small id="tools-actual-help">Isi jumlah air yang benar-benar dipakai. Air target tetap jadi pembanding.</small></div>
          <p id="tools-calculation-error" class="notice" data-tone="error" role="alert" hidden></p>
          <div class="bt-actions"><button type="submit" class="button button-primary">Hitung seduhan</button><button type="button" class="button button-secondary" id="tools-reset">Kembali ke awal</button></div>
        </form>
        <div id="tools-results" class="bt-results" aria-live="polite" aria-atomic="true">
          <div class="bt-result-block"><p class="eyebrow">RENCANA SEDUHAN</p><dl id="tools-target-values" class="bt-result-grid"><div id="tools-target-coffee-cell"><dt>Dosis kopi</dt><dd id="tools-target-coffee"></dd></div><div id="tools-target-water-cell"><dt>Air target</dt><dd id="tools-target-water"></dd></div><div id="tools-target-ratio-cell"><dt>Rasio target</dt><dd id="tools-target-ratio"></dd></div></dl></div>
          <div id="tools-actual-results" class="bt-result-block bt-actual-results" hidden><p class="eyebrow">YANG BENAR-BENAR DIPAKAI</p><dl class="bt-result-grid"><div><dt>Air aktual</dt><dd id="tools-result-actual-water"></dd></div><div><dt>Rasio aktual</dt><dd id="tools-actual-ratio"></dd></div><div><dt>Selisih air dari target</dt><dd id="tools-water-deviation"></dd></div></dl></div>
        </div>
        <p id="tools-result-empty" class="bt-help" hidden>Lengkapi angka yang dipakai di mode ini untuk melihat hasilnya.</p>
        <p class="bt-help">Tampilan dibulatkan sampai 2 desimal. Tanda &lt;0,01 berarti nilainya lebih kecil dari 0,01, bukan nol. Saat dipakai ke resep, angka hasil hitung tetap utuh.</p>
        <div class="bt-actions bt-use-actions"><button type="button" id="tools-use-target" class="button button-primary">Pakai target ke resep baru</button><button type="button" id="tools-use-actual" class="button button-secondary" disabled>Pakai aktual ke resep baru</button></div>
        <p class="bt-help">Hanya dosis kopi dan air yang disalin ke formulir baru. Resep belum disimpan sampai gw menekan Simpan catatan.</p>
        <p id="tools-use-message" class="bt-help" role="status" hidden></p>
      </section>

      <details id="tools-bean-intelligence" class="bt-bean-panel">
        <summary>Bean Intelligence <span>Opsional · kenali konteks biji kopi</span></summary>
        <div class="bt-bean-content">
          <p class="bt-help">Kalkulator tetap bisa dipakai tanpa info biji. Isian di sini hanya untuk eksplorasi di tab ini dan tidak ikut disalin ke resep.</p>
          <form id="tools-bean-form" novalidate>
            <div class="bt-input-grid">
              <div class="field"><label for="tools-bean-method">Metode yang mau dicoba</label><select id="tools-bean-method"><option value="">Pilih metode</option><option value="v60">V60</option><option value="other">Metode lain</option></select></div>
              <div class="field"><label for="tools-bean-date">Tanggal seduh rencana</label><input id="tools-bean-date" type="date" aria-describedby="tools-bean-date-help"><small id="tools-bean-date-help">Awalnya memakai tanggal lokal hari ini. Ubah kalau merencanakan hari lain.</small></div>
              <div class="field"><label for="tools-bean-roastDate">Tanggal roasting (opsional)</label><input id="tools-bean-roastDate" type="date"></div>
              <div class="field"><label for="tools-bean-roastLevel">Roast level (opsional)</label><select id="tools-bean-roastLevel"><option value="">Belum dicatat</option></select></div>
              <div class="field"><label for="tools-bean-species">Jenis kopi (opsional)</label><select id="tools-bean-species"><option value="">Belum dicatat</option></select></div>
              <div class="field"><label for="tools-bean-processingMethod">Proses pascapanen (opsional)</label><input id="tools-bean-processingMethod" type="text" maxlength="200" placeholder="Contoh: washed, natural"></div>
              <div class="field"><label for="tools-bean-packageOpeningDate">Tanggal kemasan dibuka (opsional)</label><input id="tools-bean-packageOpeningDate" type="date"></div>
              <div class="field"><label for="tools-bean-storageMethod">Cara penyimpanan (opsional)</label><input id="tools-bean-storageMethod" type="text" maxlength="200" placeholder="Contoh: kemasan asli, tempat sejuk"></div>
              <div class="field"><label for="tools-bean-grinderIdentity">Grinder (opsional)</label><input id="tools-bean-grinderIdentity" type="text" maxlength="200" placeholder="Nama atau model grinder"></div>
              <div class="field"><label for="tools-bean-grinderSetting">Setelan grinder (opsional)</label><input id="tools-bean-grinderSetting" type="text" maxlength="200" placeholder="Catat sesuai grinder yang dipakai"></div>
              <div class="field"><label for="tools-bean-temperature">Suhu biasa gw (°C, opsional)</label><input id="tools-bean-temperature" type="text" inputmode="decimal" value="92" aria-describedby="tools-bean-temperature-help"><small id="tools-bean-temperature-help">Baseline percobaan pribadi, bukan suhu wajib. Bisa diubah atau dikosongkan.</small></div>
              <div class="field"><label for="tools-bean-freshness">Acuan freshness (hari)</label><input id="tools-bean-freshness" type="text" inputmode="numeric" value="21" aria-describedby="tools-bean-freshness-help"><small id="tools-bean-freshness-help">21 hari hanya nilai awal yang bisa diubah, bukan kedaluwarsa atau pemicu koreksi.</small></div>
            </div>
            <p id="tools-bean-baseline" class="bt-help"></p>
            <p id="tools-bean-error" class="notice" data-tone="error" role="alert" hidden></p>
            <section class="bt-hypothesis" aria-labelledby="tools-hypothesis-title"><p class="eyebrow">HIPOTESIS PRIBADI</p><h3 id="tools-hypothesis-title">H001 · coba kenali kopi yang lebih tua</h3><p>Pengamatan pemilik: Arabica medium yang lebih tua kadang terasa lebih cocok saat V60 memakai rasio lebih pekat, air sedikit lebih panas dari kebiasaan 92°C, dan grind sedikit lebih halus.</p><p>Ini belum terbukti sebagai hubungan ilmiah universal. H001 hanya untuk eksplorasi V60, Arabica, dan roast medium yang diketahui.</p></section>
            <button type="submit" class="button button-secondary" id="tools-explore">Lihat konteks &amp; hipotesis H001</button>
          </form>
          <section class="bt-experiment" aria-labelledby="tools-experiment-title"><p class="eyebrow">USULAN EKSPERIMEN</p><h3 id="tools-experiment-title">Coba satu parameter dulu.</h3><p class="bt-help">Usulan baru muncul setelah tombol Lihat konteks &amp; hipotesis H001 ditekan. Angka kalkulator, isian, dan resep tidak diubah otomatis.</p><div id="tools-experiment-result" aria-live="polite" hidden></div></section>
          <section class="bt-evidence" aria-labelledby="tools-evidence-title"><p class="eyebrow">BUKTI ILMIAH</p><h3 id="tools-evidence-title">Baca konteks dan batas penelitiannya.</h3><p class="bt-help">Referensi lokal untuk memahami kopi. Riset immersion, grinding, penyimpanan, dan drip punya kondisi berbeda; tidak semuanya langsung berlaku untuk V60. Tidak ada rumus suhu atau grind wajib hanya dari umur kopi.</p><div id="tools-bean-context" class="bt-bean-context" aria-live="polite" hidden></div><h4 class="bt-archive-title">Semua referensi</h4><div id="tools-knowledge-list" class="bt-knowledge-list"></div><p class="bt-help">Isi referensi tersedia offline bersama aplikasi. Membuka tautan sumber membutuhkan internet dan membuka situs lain.</p></section>
        </div>
      </details>`;

    const calcForm = $('tools-calculator-form');
    const beanForm = $('tools-bean-form');
    function node(tag, content, className) {
      const item = document.createElement(tag);
      if (content !== undefined) item.textContent = content;
      if (className) item.className = className;
      return item;
    }
    function clearError(form, id) {
      $(id).hidden = true; text(id, '');
      form.querySelectorAll('[aria-invalid]').forEach(input => {
        input.removeAttribute('aria-invalid');
        const descriptions = (input.getAttribute('aria-describedby') || '').split(' ').filter(value => value && value !== id);
        if (descriptions.length) input.setAttribute('aria-describedby', descriptions.join(' '));
        else input.removeAttribute('aria-describedby');
      });
    }
    function reportError(form, id, error, fields) {
      clearError(form, id);
      text(id, error.message || 'Isian belum bisa diproses. Cek lagi, ya.'); $(id).hidden = false;
      const input = fields[error.field] && $(fields[error.field]);
      if (input && !input.disabled) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), id].filter(Boolean).join(' '));
        input.focus();
      } else $(id).scrollIntoView({ block: 'nearest' });
    }
    function hideExperiment() {
      for (const id of ['tools-experiment-result', 'tools-bean-context']) { $(id).hidden = true; $(id).replaceChildren(); }
    }
    function setUseAvailability() {
      $('tools-use-target').disabled = usingRecipe || !result || typeof onUseRecipe !== 'function';
      $('tools-use-actual').disabled = usingRecipe || !result || result.actualWaterMl === null || typeof onUseRecipe !== 'function';
    }
    function renderResult() {
      $('tools-results').hidden = !result; $('tools-result-empty').hidden = !!result;
      setUseAvailability();
      text('tools-bean-baseline', result ? 'Rasio baseline dari kalkulator: ' + formatRatio(result.ratioDenominator) + '. Usulan tidak mengganti angka ini.' : 'Isi kalkulator dulu kalau mau melihat usulan rasio. Konteks biji tetap bisa dijelajahi.');
      const primaryId = { water: 'tools-target-water-cell', coffee: 'tools-target-coffee-cell', ratio: 'tools-target-ratio-cell' }[$('tools-mode').value];
      const primary = primaryId && $(primaryId);
      if (primary) {
        for (const key of ['coffee', 'water', 'ratio']) $('tools-target-' + key + '-cell').setAttribute('data-primary', String($('tools-target-' + key + '-cell') === primary));
        // Keep the reading order aligned with the result emphasized visually.
        $('tools-target-values').prepend(primary);
      }
      if (!result) return;
      text('tools-target-coffee', format(result.coffeeGrams) + ' g');
      text('tools-target-water', format(result.targetWaterMl) + ' ml');
      text('tools-target-ratio', formatRatio(result.ratioDenominator));
      const actual = result.actualWaterMl !== null;
      $('tools-actual-results').hidden = !actual;
      if (actual) {
        text('tools-result-actual-water', format(result.actualWaterMl) + ' ml');
        text('tools-actual-ratio', formatRatio(result.actualRatioDenominator));
        text('tools-water-deviation', formatDeviation(result.waterDeviationMl) + ' ml');
      }
    }
    function calculate(report) {
      clearError(calcForm, 'tools-calculation-error');
      try {
        result = calculator.calculate({ mode: $('tools-mode').value, coffeeGrams: $('tools-coffee').value, waterMl: $('tools-water').value, ratioDenominator: $('tools-ratio').value, actualWaterMl: $('tools-actual-water').value });
      } catch (error) {
        result = null;
        if (report) reportError(calcForm, 'tools-calculation-error', error, CALCULATOR_FIELDS);
      }
      renderResult();
    }
    function configureMode() {
      const inactive = { water: 'water', coffee: 'coffee', ratio: 'ratio' }[$('tools-mode').value];
      for (const key of ['coffee', 'water', 'ratio']) {
        $('tools-' + key + '-field').hidden = key === inactive;
        $('tools-' + key).disabled = key === inactive;
      }
      $('tools-presets').hidden = inactive === 'ratio';
      $('tools-presets').disabled = inactive === 'ratio';
    }
    function addOptions(id, entries, labels) {
      for (const value of entries) {
        const option = node('option', labels[value] || value); option.value = value; $(id).append(option);
      }
    }
    addOptions('tools-bean-roastLevel', beans.ROAST_LEVELS, { light: 'Light', 'light-medium': 'Light-medium', medium: 'Medium', 'medium-dark': 'Medium-dark', dark: 'Dark', unknown: 'Belum tahu' });
    addOptions('tools-bean-species', beans.SPECIES, { arabica: 'Arabica', robusta: 'Robusta', liberica: 'Liberica', blend: 'Blend', other: 'Lainnya', unknown: 'Belum tahu' });
    for (const preset of calculator.PRESETS) {
      const button = node('button', '1:' + preset, 'bt-preset'); button.type = 'button'; button.dataset.ratio = String(preset);
      button.addEventListener('click', () => { $('tools-ratio').value = String(preset); hideExperiment(); calculate(true); });
      $('tools-preset-buttons').append(button);
    }
    const methodNames = { all: 'Pengetahuan umum kopi', 'hot-immersion': 'Hot immersion', 'cold-immersion': 'Cold immersion', 'full-immersion': 'Full immersion', grinding: 'Grinding', drip: 'Drip brew', 'drip-filter': 'Drip filter' };
    const sourceTypes = { 'science-communication': 'Ringkasan sains SCA', 'narrative-review': 'Tinjauan literatur naratif', 'controlled-study': 'Studi terkontrol', 'experimental-model': 'Model dan pengujian eksperimen' };
    const knowledgeEntries = root.CoffeeKnowledgeBase?.entries || [];
    function sourceLink(url, label) {
      let parsed;
      try { parsed = new URL(url); } catch { return node('span', label); }
      if (parsed.protocol !== 'https:') return node('span', label);
      const link = node('a', label); link.href = parsed.href; link.target = '_blank'; link.rel = 'noopener noreferrer'; return link;
    }
    for (const entry of knowledgeEntries) {
      const details = node('details', undefined, 'bt-knowledge');
      details.append(node('summary', entry.id + ' · ' + entry.claim));
      const content = node('div', undefined, 'bt-knowledge-content');
      content.append(node('p', entry.explanation), node('p', 'Konteks: ' + entry.applicableMethods.map(method => methodNames[method] || method).join(', ') + '.'), node('p', 'Batas penelitian: ' + entry.limitations), node('p', entry.sourceTitle + (entry.publicationYear === null ? ' · tahun belum terverifikasi' : ' · ' + entry.publicationYear)));
      const access = entry.sourceAccess === 'full-text' ? 'Isi sumber ditinjau' : 'Metadata dan abstrak ditinjau';
      content.append(node('p', (sourceTypes[entry.sourceType] || 'Referensi ilmiah') + ' · ' + access + ' · review ' + entry.reviewDate + '.', 'bt-help'), sourceLink(entry.sourceUrl, 'Buka sumber ' + entry.id + ' ↗'));
      if (entry.correctionUrl) { content.append(node('p', entry.correctionNote || 'Sumber ini memiliki koreksi penulis.'), sourceLink(entry.correctionUrl, 'Baca koreksi penulis ↗')); }
      details.append(content); $('tools-knowledge-list').append(details);
    }
    function renderBeanContext(metadata, method) {
      const output = $('tools-bean-context');
      output.append(node('h4', 'Konteks dari isian ini'));
      const cards = [];
      function context(id, reason) {
        const entry = knowledgeEntries.find(item => item.id === id);
        if (!entry) return;
        const card = node('div', undefined, 'bt-context-card');
        card.append(node('p', reason, 'bt-context-trigger'), node('p', id + ' · ' + entry.claim), node('p', 'Batas: ' + entry.limitations, 'bt-help'), sourceLink(entry.sourceUrl, 'Baca sumber ' + id + ' ↗'));
        cards.push(card);
      }
      if (metadata?.roastDate) {
        context('KB-001', 'Tanggal roasting sudah dicatat; degassing relevan untuk memahami kondisi biji.');
        context('KB-002', 'Umur biji punya konteks perubahan aroma, tetapi tanggal saja tidak mengukur rasa atau menetapkan kedaluwarsa.');
      }
      if (metadata?.roastLevel && metadata.roastLevel !== 'unknown') context('KB-003', 'Roast level sudah diketahui. Riset ini bisa jadi bahan baca, dengan batas metode dan roast level yang diuji.');
      if (metadata?.packageOpeningDate || metadata?.storageMethod) context('KB-006', 'Info pembukaan atau penyimpanan tersedia. Kondisi kemasan perlu diperhatikan tanpa menilai metode penyimpanan gw dari nama isian saja.');
      if (metadata?.grinderIdentity || metadata?.grinderSetting) context('KB-005', 'Info grinder tersedia. Setelan dicatat sesuai alat sendiri; penelitian ini tidak menyediakan konversi klik antargrinder.');
      if (method === 'v60') context('KB-007', 'Metode yang dipilih V60. Penelitian drip ini memberi konteks suhu dan ekstraksi, dengan hasil yang tidak otomatis sama pada V60.');
      for (const card of cards) output.append(card);
      if (!cards.length) output.append(node('p', 'Belum ada metadata yang cukup untuk memilih konteks khusus. Semua referensi tetap bisa dibaca di bawah.'));
      if (metadata?.processingMethod) output.append(node('p', 'Proses pascapanen sudah dicatat. Tidak ada koreksi angka resep yang diturunkan dari isian proses ini.', 'bt-help'));
      output.append(node('p', 'Konteks ilmiah ini tidak menetapkan suhu, rasio, atau grind terbaik. Usulan H001 tetap hipotesis pribadi yang perlu dicoba satu parameter per percobaan.', 'bt-help'));
      output.hidden = false;
    }
    function optionalTemperature(value) {
      if (!value.trim()) return null;
      if (!/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value.trim())) throw Object.assign(new Error('Suhu baseline perlu diisi angka. Koma atau titik boleh dipakai.'), { field: 'baselineTemperatureC' });
      const parsed = Number(value.trim().replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100) throw Object.assign(new Error('Isi suhu baseline di atas 0 sampai 100°C, atau kosongkan dulu.'), { field: 'baselineTemperatureC' });
      return parsed;
    }
    function explore(event) {
      event.preventDefault(); clearError(beanForm, 'tools-bean-error'); hideExperiment();
      try {
        for (const [field, label] of [['brewDate', 'Tanggal seduh rencana'], ['roastDate', 'Tanggal roasting'], ['packageOpeningDate', 'Tanggal kemasan dibuka']]) {
          if ($(BEAN_CONTROLS[field]).validity?.badInput) throw Object.assign(new Error(label + ' belum lengkap. Cek tanggalnya lagi, ya.'), { field });
        }
        const brewDate = $('tools-bean-date').value;
        const metadata = beans.validateMetadata(Object.fromEntries(BEAN_FIELDS.map(key => [key, $(BEAN_CONTROLS[key]).value])), { brewDate });
        const preview = beans.exploreHypothesis({ method: $('tools-bean-method').value, metadata, brewDate, baselineRatioDenominator: result ? result.ratioDenominator : null, baselineTemperatureC: optionalTemperature($('tools-bean-temperature').value), freshnessReferenceDays: Number($('tools-bean-freshness').value.replace(',', '.')) });
        renderBeanContext(metadata, $('tools-bean-method').value);
        const output = $('tools-experiment-result');
        output.append(node('p', preview.roastAgeDays === null ? 'Umur setelah roasting belum diketahui.' : 'Umur pada tanggal seduh: ' + preview.roastAgeDays + ' hari setelah roasting.'));
        if (preview.roastAgeDays !== null) output.append(node('p', preview.pastFreshnessReference ? 'Sudah mencapai acuan pribadi ' + preview.freshnessReferenceDays + ' hari. Ini bukan tanda kedaluwarsa atau perintah mengubah resep.' : 'Masih di bawah acuan pribadi ' + preview.freshnessReferenceDays + ' hari. Acuan ini bukan jaminan freshness atau kualitas rasa.'));
        if (!preview.applicable) { output.append(node('p', 'H001 belum sesuai dengan konteks yang diisi.')); for (const reason of preview.reasons) output.append(node('p', reason, 'bt-help')); }
        else {
          const steps = node('ul', undefined, 'bt-experiment-steps');
          if (preview.ratioDenominator !== null) steps.append(node('li', 'Percobaan rasio: ' + formatRatio(preview.ratioDenominator) + ' (penyebut baseline dikurangi 2).'));
          if (preview.temperatureC !== null) steps.append(node('li', 'Percobaan suhu: ' + format(preview.temperatureC) + '°C (baseline ditambah 2°C).'));
          if (preview.grindSuggestion) steps.append(node('li', preview.grindSuggestion));
          output.append(steps);
        }
        for (const note of preview.notes) output.append(node('p', note, 'bt-help'));
        output.append(node('p', preview.warning, 'bt-experiment-warning')); output.hidden = false;
      } catch (error) { reportError(beanForm, 'tools-bean-error', error, BEAN_CONTROLS); }
    }
    calcForm.addEventListener('submit', event => { event.preventDefault(); hideExperiment(); calculate(true); });
    calcForm.addEventListener('input', event => {
      // A select emits input before change. Keep the previous valid plan until
      // the mode handler has filled the inputs that are about to become active.
      if (event.target === $('tools-mode')) return;
      hideExperiment(); $('tools-use-message').hidden = true; calculate(false);
    });
    $('tools-mode').addEventListener('change', () => {
      if (result) {
        $('tools-coffee').value = inputDecimal(result.coffeeGrams);
        $('tools-water').value = inputDecimal(result.targetWaterMl);
        $('tools-ratio').value = inputDecimal(result.ratioDenominator);
      }
      configureMode(); hideExperiment(); calculate(false);
    });
    beanForm.addEventListener('submit', explore);
    beanForm.addEventListener('input', () => { hideExperiment(); clearError(beanForm, 'tools-bean-error'); });
    beanForm.addEventListener('change', () => { hideExperiment(); clearError(beanForm, 'tools-bean-error'); });
    $('tools-reset').addEventListener('click', () => {
      $('tools-mode').value = calculator.DEFAULTS.mode;
      for (const [key, id] of Object.entries(CALCULATOR_FIELDS)) if (key !== 'mode') $(id).value = calculator.DEFAULTS[key] === null ? '' : String(calculator.DEFAULTS[key]);
      $('tools-use-message').hidden = true; configureMode(); hideExperiment(); calculate(false);
    });
    async function useRecipe(source) {
      if (usingRecipe || !result || (source === 'actual' && result.actualWaterMl === null) || typeof onUseRecipe !== 'function') return;
      usingRecipe = true; setUseAvailability(); $('tools-use-message').hidden = true;
      try { await onUseRecipe({ coffeeGrams: result.coffeeGrams, waterMl: source === 'actual' ? result.actualWaterMl : result.targetWaterMl, source }); }
      catch (error) { text('tools-use-message', 'Formulir belum bisa dibuka. Hasil hitung tetap ada; coba lagi, ya.'); $('tools-use-message').hidden = false; }
      finally { usingRecipe = false; setUseAvailability(); }
    }
    $('tools-use-target').addEventListener('click', () => useRecipe('target'));
    $('tools-use-actual').addEventListener('click', () => useRecipe('actual'));
    $('tools-bean-date').value = beans.localDate();
    configureMode(); calculate(false);
    const draftIds = [...Object.values(CALCULATOR_FIELDS), 'tools-bean-method', ...Object.values(BEAN_CONTROLS)];
    const controller = Object.freeze({
      getDraft() { return { fields: Object.fromEntries(draftIds.map(id => [id, $(id).value])), beanOpen: $('tools-bean-intelligence').open }; },
      restoreDraft(draft) {
        if (!draft || !draft.fields || typeof draft.fields !== 'object') return;
        for (const id of draftIds) if (typeof draft.fields[id] === 'string') $(id).value = draft.fields[id];
        $('tools-bean-intelligence').open = draft.beanOpen === true;
        configureMode(); hideExperiment(); calculate(false); clearError(beanForm, 'tools-bean-error');
      }
    });
    mounted.set(element, controller); return controller;
  }

  const api = Object.freeze({ mount });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CoffeeBrewToolsUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
