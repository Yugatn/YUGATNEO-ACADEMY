/* Same-origin bridge between the Academy wallet and the embedded pet. */
(() => {
  'use strict';
  if (window.parent === window) return;
  const ORIGIN = location.origin;
  let applyingWallet = false;
  const send = (type, payload = {}) => window.parent.postMessage({ type, ...payload }, ORIGIN);
  const clamp = (v) => Math.max(0, Math.min(100, Number(v) || 0));

  function say(text) {
    try { if (typeof toast === 'function') toast(text); } catch (_) {}
    try { if (typeof logSay === 'function') logSay(text); } catch (_) {}
  }
  function reportWallet() {
    if (typeof pet !== 'undefined' && pet) send('pet:wallet', { coins: Math.max(0, Math.floor(pet.coins || 0)) });
  }
  if (typeof save === 'function') {
    const originalSave = save;
    save = function academyWalletSave(force) {
      originalSave(force);
      if (!applyingWallet) reportWallet();
    };
  }

  function receiveItem(msg) {
    if (!pet || !pet.stats) return;
    pet.academyReceipts = Array.isArray(pet.academyReceipts) ? pet.academyReceipts : [];
    if (pet.academyReceipts.includes(msg.receiptId)) {
      send('pet:item:ack', { receiptId: msg.receiptId });
      return;
    }
    const skills = pet.skills || (pet.skills = {});
    switch (msg.itemId) {
      case 'food':
        pet.stats.hunger = clamp(pet.stats.hunger + 25);
        pet.stats.mood = clamp(pet.stats.mood + 4);
        say('🍎 Питомец перекусил: сытость +25.');
        break;
      case 'game':
        pet.stats.mood = clamp(pet.stats.mood + 12);
        pet.stats.energy = clamp(pet.stats.energy - 4);
        skills.logic = (skills.logic || 0) + 1;
        say('🕹️ Новая игра: настроение +12, логика +1.');
        break;
      case 'soap':
        pet.stats.clean = clamp(pet.stats.clean + 35);
        say('🧼 Купание: чистота +35.');
        break;
      case 'clothes':
        pet.owned = Array.isArray(pet.owned) ? pet.owned : [];
        if (CLOTHES.some((x) => x.id === 'hoodie') && !pet.owned.includes('hoodie')) pet.owned.push('hoodie');
        pet.outfit = pet.outfit || {};
        if (CLOTHES.some((x) => x.id === 'hoodie')) pet.outfit.shirt = 'hoodie';
        say('🧥 Новая одежда добавлена в гардероб.');
        break;
      case 'computer':
        pet.academyOwnedItems = Array.isArray(pet.academyOwnedItems) ? pet.academyOwnedItems : [];
        if (!pet.academyOwnedItems.includes('computer')) pet.academyOwnedItems.push('computer');
        skills.logic = (skills.logic || 0) + 2;
        say('💻 Компьютер установлен: логика +2.');
        break;
      case 'medicine':
        pet.stats.energy = clamp(pet.stats.energy + 25);
        pet.stats.mood = clamp(pet.stats.mood + 8);
        say('🧪 Лекарство помогло: энергия +25.');
        break;
      default: return;
    }
    pet.academyReceipts.push(msg.receiptId);
    if (pet.academyReceipts.length > 500) pet.academyReceipts.splice(0, pet.academyReceipts.length - 500);
    try { if (typeof renderAll === 'function') renderAll(); } catch (_) {}
    try { if (typeof save === 'function') save(true); } catch (_) {}
    send('pet:item:ack', { receiptId: msg.receiptId });
  }

  window.addEventListener('message', (event) => {
    if (event.origin !== ORIGIN || event.source !== window.parent || !event.data) return;
    const msg = event.data;
    if (msg.type === 'academy:wallet:set' && pet) {
      const coins = Math.max(0, Math.floor(Number(msg.coins) || 0));
      if (pet.coins !== coins) {
        applyingWallet = true;
        pet.coins = coins;
        try { if (typeof renderAll === 'function') renderAll(); } catch (_) {}
        try { if (typeof save === 'function') save(true); } catch (_) {}
        applyingWallet = false;
      }
    } else if (msg.type === 'academy:pet:item' && pet) {
      receiveItem(msg);
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (pet) send('pet:ready', { coins: Math.max(0, Math.floor(pet.coins || 0)) });
  });
})();
