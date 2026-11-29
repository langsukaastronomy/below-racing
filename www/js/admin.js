// Mode ADMIN otomatis: koin & diamond tak terbatas, semua terbuka, tanpa login.
let coins = Infinity;
let diamonds = Infinity;
const UPGRADES = { mesin: 10, turbo: 10, ban: 10, rem: 10, suspensi: 10, nos: 10 }; // semua MAX
const Wallet = {
  buy() { return true; },          // beli apa pun selalu berhasil, saldo tidak berkurang
  coinLabel() { return '💰 ∞ UNLIMITED'; },
  diaLabel() { return '💎 ∞'; }
};
