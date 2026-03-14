const config = {
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: 'game',
  pixelArt: false,
  backgroundColor: '#0a0118',
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }
  },
  scene: [TitleScene, GameScene]
};

new Phaser.Game(config);
