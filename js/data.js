// =============================================
// GAME CONSTANTS & DATA
// =============================================
const W = 800, H = 600;
const MapW = 1600, MapH = 1200;

const STALLS = [
  {
    id: 0,
    x: 230, y: 150, w: 190, h: 165,
    name: 'Hachi Grill', emoji: '🥩',
    color: 0xc0392b, roofColor: 0x922b21,
    dialog: [
      'Selamat datang di Hachi Grill! 🥩🔥',
      'Nikmati All You Can Eat Japanese BBQ & Shabu-Shabu terbaik.',
      'Daging premium kami siap bikin bukber kamu istimewa!'
    ]
  },
  {
    id: 1,
    x: 750, y: 150, w: 190, h: 165,
    name: 'Sushi Tei', emoji: '🍣',
    color: 0xe67e22, roofColor: 0xca6f1e,
    dialog: [
      'A Good Deal of Sushi — Sushi Tei! 🍣✨',
      'Penyajian sushi premium dengan cita rasa otentik Jepang.',
      'Cocok banget buat yang mau bukber sehat dan berkelas!'
    ]
  },
  {
    id: 2,
    x: 1300, y: 150, w: 190, h: 165,
    name: 'Gyu-kaku', emoji: '🔥',
    color: 0x8e44ad, roofColor: 0x6c3483,
    dialog: [
      'Japanese BBQ paling favorit — Gyu-kaku! 🔥🥩',
      'Rasakan sensasi Yakiniku otentik dengan saus tare rahasia kami.',
      'Bukber di sini pasti berkesan dan mengenyangkan!'
    ]
  },
  {
    id: 3,
    x: 230, y: 800, w: 190, h: 165,
    name: 'Seirock-ya', emoji: '🍜',
    color: 0xd4ac0d, roofColor: 0xb7950b,
    dialog: [
      'Toripaitan Ramen no. 1 — Seirock-ya! 🍜🔥',
      'Kuah kaldu ayam kental yang gurihnya sampai ke lidah.',
      'Pilihan tepat untuk menghangatkan perut saat berbuka!'
    ]
  },
  {
    id: 4,
    x: 750, y: 800, w: 190, h: 165,
    name: 'Pagi Sore', emoji: '🍛',
    color: 0x27ae60, roofColor: 0x1e8449,
    dialog: [
      'Masakan Padang Istimewa — Pagi Sore! 🍛✨',
      'Rendang dan Ayam Pop kami sudah melegenda sejak dulu.',
      'Bukber kenyang dengan cita rasa Nusantara yang juara!'
    ]
  },
  {
    id: 5,
    x: 1300, y: 800, w: 190, h: 165,
    name: 'Remboelan', emoji: '🌿',
    color: 0x2980b9, roofColor: 0x1f618d,
    dialog: [
      'Remboelan — Indonesian Soul Food. 🌿🥘',
      'Menyajikan aneka masakan rumahan Indonesia yang elegan.',
      'Suasana hangat untuk momen bukber bersama keluarga.'
    ]
  }
];
