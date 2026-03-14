// =============================================
// GAME CONSTANTS & DATA
// =============================================
const W = 800, H = 600;
const MapW = 1600, MapH = 1200;

const STALLS = [
  {
    id: 0,
    x: 230, y: 150, w: 190, h: 165,
    name: 'Mie Gacoan', emoji: '🍜',
    color: 0xc0392b, roofColor: 0x922b21,
    dialog: [
      'Selamat datang di Warung Mie Gacoan! 🍜',
      'Mie kami level 0-8, ada yang pedes banget sampe nagis! 😂',
      'Yuk bukber di sini bareng! Tempatnya asik, harganya oke!'
    ]
  },
  {
    id: 1,
    x: 750, y: 150, w: 190, h: 165,
    name: 'Sate Taichan', emoji: '🍡',
    color: 0xe67e22, roofColor: 0xca6f1e,
    dialog: [
      'Sate Taichan Viral — yang paling hits di TikTok! 🍡',
      'Bumbu taichan asli + sambal ekstra, wajib dicoba bro!',
      'Bukber di sini dijamin kenyang dan seneng!'
    ]
  },
  {
    id: 2,
    x: 1300, y: 150, w: 190, h: 165,
    name: 'Boba Kurma', emoji: '🧋',
    color: 0x8e44ad, roofColor: 0x6c3483,
    dialog: [
      'Boba Kurma — edisi spesial Ramadan! 🧋🌙',
      'Perpaduan unik kurma manis + boba yang chewy banget.',
      'Stock terbatas, order sekarang sebelum habis ya!'
    ]
  },
  {
    id: 3,
    x: 230, y: 800, w: 190, h: 165,
    name: 'Korean Fried Chicken', emoji: '🍗',
    color: 0xd4ac0d, roofColor: 0xb7950b,
    dialog: [
      'Korean Fried Chicken — crispy level MAX! 🍗🔥',
      'Saus gochujang pedas manis yang bikin nagih terus!',
      'Pas banget buat menu berbuka bersama-sama!'
    ]
  },
  {
    id: 4,
    x: 750, y: 800, w: 190, h: 165,
    name: 'Kolak & Takjil', emoji: '🍮',
    color: 0x27ae60, roofColor: 0x1e8449,
    dialog: [
      'Kolak Pisang Hangat + Es Tape + Aneka Takjil! 🍮',
      'Menu berbuka klasik Indonesia yang selalu bikin kangen.',
      'Semua homemade, fresh dari dapur, harga ramah di kantong!'
    ]
  },
  {
    id: 5,
    x: 1300, y: 800, w: 190, h: 165,
    name: 'Es Pisang Ijo', emoji: '🍨',
    color: 0x2980b9, roofColor: 0x1f618d,
    dialog: [
      'Es Pisang Ijo Otentik khas Makassar hadir di sini! 🍨❄️',
      'Dingin, manis, segar — the perfect buka puasa dessert!',
      'Yuk mampir, dijamin kamu bakal ketagihan!'
    ]
  }
];
