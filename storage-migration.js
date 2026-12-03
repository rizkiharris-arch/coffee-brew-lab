(function (root, factory) {
  'use strict';
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.CoffeeStorageMigration = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  class StorageMigrationError extends Error {
    constructor(code, message, primaryWritten = false, cause) {
      super(message);
      this.name = 'StorageMigrationError';
      this.code = code;
      this.primaryWritten = primaryWritten;
      if (cause) this.cause = cause;
    }
  }
  const reject = (code, message, primaryWritten, cause) => {
    throw new StorageMigrationError(code, message, primaryWritten, cause);
  };
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const RECOVERY_LIMIT = 1000;
  const recoveryKeyAt = (key, index) => key + ':pre-v2' + (index ? ':' + index : '');
  function listRecoverySnapshots(storage, key) {
    const snapshots = [];
    if (typeof storage.key === 'function' && Number.isSafeInteger(storage.length) && storage.length >= 0) {
      const base = key + ':pre-v2';
      for (let position = 0; position < storage.length; position++) {
        const candidate = storage.key(position);
        const suffix = typeof candidate === 'string' && candidate.startsWith(base + ':') ? candidate.slice(base.length + 1) : null;
        const index = candidate === base ? 0 : suffix !== null && /^[1-9]\d{0,2}$/.test(suffix) ? Number(suffix) : -1;
        if (index < 0 || index >= RECOVERY_LIMIT) continue;
        const raw = storage.getItem(candidate);
        if (raw !== null) snapshots.push({ key: candidate, index, raw });
      }
      return snapshots.sort((a, b) => a.index - b.index);
    }
    // Minimal storage adapters used in tests need not expose Storage.key().
    for (let index = 0; index < RECOVERY_LIMIT; index++) {
      const recoveryKey = recoveryKeyAt(key, index);
      const raw = storage.getItem(recoveryKey);
      if (raw !== null) snapshots.push({ key: recoveryKey, index, raw });
    }
    return snapshots;
  }
  function equal(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== 'object' || typeof right !== 'object' || Array.isArray(left) !== Array.isArray(right)) return false;
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && equal(left[key], right[key]));
  }
  function preservesLegacy(source, migrated) {
    if (!Array.isArray(source.recipes) || source.recipes.length !== migrated.recipes.length) return false;
    const textFields = ['date', 'tool', 'beans', 'grind', 'process', 'ingredients', 'tastingNotes'];
    const numberFields = ['coffeeGrams', 'waterMl', 'temperatureC', 'durationSeconds'];
    const scoreFields = ['sweetness', 'acidity', 'bitterness', 'body', 'overall'];
    return source.recipes.every((recipe, index) => {
      const nextRecipe = migrated.recipes[index];
      if (!isObject(recipe) || !isObject(nextRecipe) || recipe.id !== nextRecipe.id || !Array.isArray(recipe.versions) || !Array.isArray(nextRecipe.versions) || recipe.versions.length !== nextRecipe.versions.length) return false;
      return recipe.versions.every(version => {
        const next = nextRecipe.versions.find(item => item.id === version.id);
        if (!next || version.number !== next.number || version.category !== next.category || typeof version.name !== 'string' || version.name.trim() !== next.name) return false;
        if (!textFields.every(key => (version[key] ?? '') === next[key])) return false;
        if (!numberFields.every(key => (version[key] ?? null) === next[key])) return false;
        return scoreFields.every(key => (version.scores?.[key] ?? null) === next.scores?.[key]);
      });
    });
  }

  // This helper does not read browser globals or change UI state. localStorage
  // writes are atomic per key, but the read/compare/write sequence is not a CAS.
  // Production callers must hold the origin's exclusive Web Lock named key.
  // Historical application versions cannot be made to join that lock here.
  function migrateStorage(storage, options = {}) {
    const { key, expectedRaw, normalize } = options;
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function' || typeof key !== 'string' || !key || typeof expectedRaw !== 'string' || typeof normalize !== 'function') {
      reject('invalid-data', 'Data untuk migrasi belum lengkap. Catatan lama belum diubah.');
    }
    let source, data, serialized;
    try {
      source = JSON.parse(expectedRaw);
      if (!isObject(source) || ![1, 2].includes(source.schemaVersion)) throw new Error('Unsupported source schema');
      data = normalize(JSON.parse(expectedRaw));
      if (!isObject(data) || data.schemaVersion !== 2 || !Array.isArray(data.recipes)) throw new Error('Migration must produce schema 2');
      if (source.schemaVersion === 1 && !preservesLegacy(source, data)) throw new Error('Legacy fields changed during migration');
      serialized = JSON.stringify(data);
      const roundTrip = normalize(JSON.parse(serialized));
      if (!equal(data, roundTrip)) throw new Error('Migration round-trip changed data');
    } catch (error) {
      reject('invalid-data', 'Migrasi dibatalkan karena data belum lolos pemeriksaan. Catatan lama belum diubah. Unduh data lama untuk diperiksa sebelum mencoba lagi.', false, error);
    }
    const read = (target, primaryWritten = false) => {
      try { return storage.getItem(target); }
      catch (error) {
        reject('storage-read', primaryWritten ? 'Migrasi sudah ditulis, tapi hasilnya belum bisa dibaca. Muat ulang aplikasi sebelum lanjut; jangan menimpa data.' : 'Penyimpanan belum bisa dibaca. Migrasi belum mengubah catatan utama.', primaryWritten, error);
      }
    };
    const requireUnchanged = () => {
      if (read(key) !== expectedRaw) reject('conflict', 'Catatan berubah di tab lain. Migrasi dibatalkan. Tutup tab lama dan muat ulang aplikasi sebelum lanjut.');
    };
    requireUnchanged();
    if (source.schemaVersion === 2) return { data, raw: expectedRaw, recoveryKey: null };

    let recoveryKey, previousRecovery;
    for (let index = 0; index < RECOVERY_LIMIT; index++) {
      const candidate = recoveryKeyAt(key, index);
      const existing = read(candidate);
      if (existing === null || existing === expectedRaw) { recoveryKey = candidate; previousRecovery = existing; break; }
    }
    if (!recoveryKey) reject('recovery-conflict', 'Batas salinan pemulihan sudah tercapai. Semua salinan lama tetap ada; unduh raw data dan salinan pemulihan untuk diperiksa sebelum lanjut.');
    if (previousRecovery === null) {
      try { storage.setItem(recoveryKey, expectedRaw); }
      catch (error) {
        reject('storage-write', 'Salinan pemulihan belum tersimpan. Ruang penyimpanan mungkin penuh atau diblokir. Catatan utama belum diubah.', false, error);
      }
    }
    if (read(recoveryKey) !== expectedRaw) reject('recovery-conflict', 'Salinan pemulihan belum cocok dengan data lama. Migrasi dibatalkan; catatan utama belum diubah.');
    // Recheck after creating/verifying recovery and immediately before writing.
    requireUnchanged();
    try { storage.setItem(key, serialized); }
    catch (error) {
      reject('storage-write', 'Migrasi belum tersimpan. Ruang penyimpanan mungkin penuh atau diblokir. Catatan utama belum diubah; salinan pemulihan tetap tersedia.', false, error);
    }
    if (read(key, true) !== serialized) {
      // Another tab may own the new value. Never roll it back automatically.
      reject('post-write-conflict', 'Catatan berubah setelah migrasi ditulis. Muat ulang aplikasi sebelum lanjut; data tab lain tidak akan ditimpa.', true);
    }
    return { data, raw: serialized, recoveryKey };
  }

  return { migrateStorage, listRecoverySnapshots, RECOVERY_LIMIT, StorageMigrationError };
});
