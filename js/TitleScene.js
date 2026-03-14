class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const cx = W / 2, cy = H / 2;

    // Starfield
    for (let i = 0; i < 140; i++) {
      const g = this.add.graphics();
      const r = 0.8 + Math.random() * 2;
      g.fillStyle(0xffffff, 0.4 + Math.random() * 0.6);
      g.fillCircle(Math.random() * W, Math.random() * H, r);
      this.tweens.add({
        targets: g, alpha: { from: 0.2, to: 1 },
        duration: 1200 + Math.random() * 1800,
        yoyo: true, repeat: -1, delay: Math.random() * 2000
      });
    }

    // Moon glow
    const glow = this.add.graphics();
    glow.fillStyle(0xffd700, 0.12);
    glow.fillCircle(cx, cy - 110, 90);
    glow.fillStyle(0xffd700, 0.06);
    glow.fillCircle(cx, cy - 110, 120);

    // Moon emoji
    const moon = this.add.text(cx, cy - 120, '🌙', { fontSize: '90px' }).setOrigin(0.5);
    this.tweens.add({
      targets: moon, y: cy - 134,
      duration: 2800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });

    // Lanterns
    [cx - 200, cx + 200].forEach((lx, i) => {
      const l = this.add.text(lx, cy - 100, '🪔', { fontSize: '36px' }).setOrigin(0.5);
      this.tweens.add({
        targets: l, y: cy - 112, angle: { from: -8, to: 8 },
        duration: 2000 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
      });
    });

    // Title
    this.add.text(cx, cy + 5, 'BUKBER QUEST', {
      fontSize: '58px', fontFamily: 'Georgia, serif',
      color: '#ffd700', stroke: '#8B6914', strokeThickness: 5,
      shadow: { blur: 30, color: '#ffd700', fill: true }
    }).setOrigin(0.5);

    this.add.text(cx, cy + 60, '🌙  Jelajahi Jalanan Bukber Virtual  🌙', {
      fontSize: '16px', fontFamily: 'Arial',
      color: '#fde68a', letterSpacing: 1
    }).setOrigin(0.5);

    // Instruction blink
    const instr = this.add.text(cx, cy + 118, '【 Klik atau tekan ENTER untuk mulai 】', {
      fontSize: '15px', fontFamily: 'Arial', color: '#ffffff'
    }).setOrigin(0.5);
    this.tweens.add({ targets: instr, alpha: 0, duration: 850, yoyo: true, repeat: -1 });

    // How to play
    this.add.text(cx, H - 22, 'Arrow / WASD : Jalan    |    E / Enter : Interaksi    |    ESC : Tutup dialog', {
      fontSize: '12px', fontFamily: 'Arial', color: 'rgba(255,255,255,0.35)'
    }).setOrigin(0.5);

    // Floating food emojis
    const foods = ['🍜', '🍡', '🧋', '🍗', '🍮', '🍨'];
    foods.forEach((f, i) => {
      const fx = 80 + (i % 3) * 300 + (Math.random() * 80 - 40);
      const fy = cy + 160 + (i > 2 ? 40 : 0);
      const fe = this.add.text(fx, fy, f, { fontSize: '28px' }).setOrigin(0.5).setAlpha(0.5);
      this.tweens.add({
        targets: fe, y: fy - 10, alpha: 0.7,
        duration: 1800 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
      });
    });

    // Start triggers
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Game'));
    this.input.once('pointerdown', () => this.scene.start('Game'));
  }
}
