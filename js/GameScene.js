class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  preload() {
    this.load.image('grass', 'assets/grass.png');
    this.load.image('road', 'assets/road.png');
    this.load.image('house', 'assets/house.png');
    this.load.image('tree', 'assets/tree.png');
    this.load.image('maple_tree', 'assets/maple_tree.png');
    this.load.image('chest', 'assets/chest.png');
    this.load.image('water', 'assets/water.png');

    // 32x32 frames for the main player (192x192 = 6x6 frames)
    this.load.spritesheet('player', 'assets/player.png', { frameWidth: 32, frameHeight: 32 });
    // Cow is 128x96 (4x3 of 32x32)
    this.load.spritesheet('cow', 'assets/cow.png', { frameWidth: 32, frameHeight: 32 });
    // Chicken is 64x32 (2x1 of 32x32)
    this.load.spritesheet('chicken', 'assets/chicken.png', { frameWidth: 32, frameHeight: 32 });
    
    // NPC Girl from user asset (1056x24 total -> 44 frames of 24x24)
    this.load.spritesheet('girl', 'assets/girl.png', { frameWidth: 24, frameHeight: 24 });
  }

  create() {
    this.questState = 'START'; // 'START', 'FIND_FOOD', 'FOOD_FOUND'
    this.bookedStall = null;
    this.dialogOpen = false;
    this.nearTarget = null; // Can be a stall or the girl
    this.dialogPage = 0;
    this.dialogTarget = null;
    this.dialogTyping = false;
    this.wonGame = false;
    this.typingTimer = null;
    this.lastDir = 'down'; // 'up', 'down', 'side'

    this.createMap();
    this.createStalls();
    this.createGirl();
    this.createPlayer();
    
    // Create UI Camera so UI doesn't get zoomed or moved
    this.uiCamera = this.cameras.add(0, 0, W, H);
    
    // Everything created so far forms the World (except we'll filter things later)
    this.worldObjects = this.children.list.slice();
    
    this.createUI();

    // Make UI camera ignore world, and Main camera ignore UI Container
    this.uiCamera.ignore(this.worldObjects);
    this.cameras.main.ignore(this.uiContainer);

    // Dynamic Depth sorting for objects and player
    this.events.on('update', this.updateDepth, this);
  
    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.eKey.on('down', () => this.handleInteract());
    this.enterKey.on('down', () => this.handleInteract());
    this.escKey.on('down', () => { if (this.dialogOpen) this.closeDialog(); });
  }

  // ─────────────────── MAP ───────────────────
  createMap() {
    // Set bounds for physics and camera
    this.physics.world.setBounds(0, 0, MapW, MapH);
    this.cameras.main.setBounds(0, 0, MapW, MapH);

    // Zoom the camera in closer
    this.cameras.main.setZoom(2.2);

    // Grass background using tile sprite covering the whole map
    this.add.tileSprite(MapW/2, MapH/2, MapW, MapH, 'grass').setOrigin(0.5);

    // A main road running horizontally across the map
    this.add.tileSprite(MapW/2, 500, MapW, 140, 'road').setOrigin(0.5);

    // Vertical pathways to the stalls
    STALLS.forEach(s => {
      // Draw a dirt path from main road up/down to the stall door
      if (s.y < 500) {
        this.add.tileSprite(s.x, (s.y + s.h + 430) / 2, 48, 430 - (s.y + s.h), 'road').setOrigin(0.5).setDepth(1);
      } else {
        this.add.tileSprite(s.x, (570 + s.y) / 2, 48, s.y - 570, 'road').setOrigin(0.5).setDepth(1);
      }
    });

    // Trees scattered around the map boundaries and empty spaces
    for (let i = 0; i < 60; i++) {
        const tx = Math.random() * MapW;
        const ty = Math.random() * MapH;
        
        // Conditions to NOT spawn a tree:
        // 1. On the main road (y: 430-570 approx)
        let isOnRoad = ty > 410 && ty < 590;
        // 2. Near any stall
        let isNearStall = STALLS.some(s => {
          const dx = Math.abs(tx - s.x);
          const dy = Math.abs(ty - s.y);
          return dx < 150 && dy < 150;
        });
        // 3. On the pathways to stalls
        let isOnPath = STALLS.some(s => {
          const dx = Math.abs(tx - s.x);
          if (dx < 50) {
            if (s.y < 500) return ty > s.y && ty < 550; // Pathway for top stalls
            else return ty > 450 && ty < s.y + s.h; // Pathway for bottom stalls
          }
          return false;
        });
        // 4. Near spawn point
        let isNearSpawn = Phaser.Math.Distance.Between(tx, ty, MapW / 2, 600) < 180;
        
        if (isOnRoad || isNearStall || isOnPath || isNearSpawn) {
          i--;
          continue; 
        }
        
        this.add.image(tx, ty, Math.random() > 0.5 ? 'tree' : 'maple_tree').setDepth(ty).setScale(1.8).setOrigin(0.5, 0.9);
    }
    
    // --- Water boundaries / River ---
    this.waterBodies = this.physics.add.staticGroup();
    // Create a river on the right side, far away from stalls
    const riverW = 160;
    this.add.tileSprite(MapW - 80, MapH/2, riverW, MapH, 'water').setOrigin(0.5).setDepth(0);
    const riverBody = this.add.rectangle(MapW - 80, MapH/2, riverW, MapH);
    this.physics.add.existing(riverBody, true);
    this.waterBodies.add(riverBody);
    
    // A pond on the bottom-left, safely away from any stall or door
    // Stall 3 is at x:230, y:800. Let's move pond further away.
    this.add.tileSprite(180, 1150, 400, 200, 'water').setOrigin(0.5).setDepth(0);
    const pondBody = this.add.rectangle(180, 1150, 400, 200);
    this.physics.add.existing(pondBody, true);
    this.waterBodies.add(pondBody);
  }

  // ─────────────────── STALLS & ANIMALS ───────────────────
  createStalls() {
    this.stallBodies = this.physics.add.staticGroup();
    this.zones = [];

    STALLS.forEach(s => {
      const g = this.add.graphics();
      const lx = s.x - s.w / 2;

      // Draw house image sprite instead of procedural shapes
      // The house is 96x128, scaled up slightly
      this.add.image(s.x, s.y + s.h/2 - 20, 'house').setScale(2).setOrigin(0.5).setDepth(s.y + s.h/2);

      const signY = s.y + s.h - 50;
      g.fillStyle(0xfdf2e9, 0.85); g.fillRoundedRect(lx + 12, signY, s.w - 24, 20, 4).setDepth(s.y + s.h/2 + 1);
      g.lineStyle(2, s.roofColor, 0.85); g.strokeRoundedRect(lx + 12, signY, s.w - 24, 20, 4).setDepth(s.y + s.h/2 + 1);

      // Sign text
      this.add.text(s.x, signY + 10, s.name, {
        fontSize: '11px', fontFamily: 'Arial', color: '#2c3e50',
        fontStyle: 'bold', align: 'center', wordWrap: { width: s.w - 30 }
      }).setOrigin(0.5).setDepth(s.y + s.h/2 + 2);

      // Big emoji (moved up slightly)
      this.add.text(s.x, s.y + 15, s.emoji, { fontSize: '40px' }).setOrigin(0.5).setDepth(s.y + s.h/2 + 2);

      // Physics collider (solid building body)
      const body = this.add.rectangle(s.x, s.y + s.h / 2, s.w - 40, s.h - 40);
      this.physics.add.existing(body, true);
      this.stallBodies.add(body);

      // Interaction zone (just outside door)
      const zoneY = s.y + s.h + 20;
      this.zones.push({ target: s, type: 'stall', x: s.x, y: zoneY, r: 58 });

      // Add a decoration chest near the stall occasionally
      if (Math.random() > 0.5) {
          const chestObj = this.add.image(s.x + 80, s.y + s.h, 'chest').setScale(1.2).setOrigin(0.5, 0.9);
          chestObj.setDepth(chestObj.y);
      }
    });

    // Add some random farm animals
    this.anims.create({ key: 'cow-idle', frames: this.anims.generateFrameNumbers('cow', { start: 0, end: 3 }), frameRate: 4, repeat: -1 });
    this.anims.create({ key: 'chicken-idle', frames: this.anims.generateFrameNumbers('chicken', { start: 0, end: 1 }), frameRate: 3, repeat: -1 });

    this.animals = [];
    for (let i = 0; i < 7; i++) {
        const cx = 300 + Math.random() * (MapW - 600);
        const cy = 200 + Math.random() * (MapH - 400);
        const type = Math.random() > 0.5 ? 'cow' : 'chicken';
        const animal = this.add.sprite(cx, cy, type).setScale(1.5).setOrigin(0.5, 0.8);
        animal.play(`${type}-idle`);
        if (Math.random() > 0.5) animal.setFlipX(true);
        this.animals.push(animal);
    }
  }

  // ─────────────────── NPC GIRL ───────────────────
  createGirl() {
    // Put her right next to the player's starting position so she is immediately visible
    this.girl = this.physics.add.sprite(MapW / 2 + 40, 600, 'girl');
    this.girl.setCollideWorldBounds(true);
    // Scale her up since 24x24 is a bit small
    this.girl.setScale(1.7);
    this.girl.body.setSize(14, 18).setOffset(5, 6);
    // Make her immovable so the player cannot push her away
    this.girl.body.immovable = true;

    // Create an idle animation for her using the first few frames
    if (!this.anims.exists('girl-idle')) {
       this.anims.create({ key: 'girl-idle', frames: this.anims.generateFrameNumbers('girl', { start: 0, end: 3 }), frameRate: 4, repeat: -1 });
    }
    this.girl.play('girl-idle', true);
    
    // Solid body for physics
    this.physics.add.collider(this.girl, this.stallBodies);
    this.physics.add.collider(this.girl, this.waterBodies);

    // Interaction zone is a bit larger around her
    this.zones.push({ target: this.girl, type: 'girl', x: this.girl.x, y: this.girl.y + 10, r: 70 });
  }

  // ─────────────────── PLAYER ───────────────────
  createPlayer() {
    this.player = this.physics.add.sprite(MapW / 2, 600, 'player');
    this.player.setCollideWorldBounds(true);
    this.player.setScale(1.8).setOrigin(0.5, 0.8);
    this.player.body.setSize(18, 14).setOffset(7, 18);

    // Create animations for player character (Row based, 6 frames each)
    if (!this.anims.exists('idle-down')) {
      this.anims.create({ key: 'idle-down',  frames: this.anims.generateFrameNumbers('player', { start: 0,  end: 5  }), frameRate: 6, repeat: -1 });
      this.anims.create({ key: 'idle-side',  frames: this.anims.generateFrameNumbers('player', { start: 6,  end: 11 }), frameRate: 6, repeat: -1 });
      this.anims.create({ key: 'idle-up',    frames: this.anims.generateFrameNumbers('player', { start: 12, end: 17 }), frameRate: 6, repeat: -1 });
      this.anims.create({ key: 'walk-down',  frames: this.anims.generateFrameNumbers('player', { start: 18, end: 23 }), frameRate: 8, repeat: -1 });
      this.anims.create({ key: 'walk-side',  frames: this.anims.generateFrameNumbers('player', { start: 24, end: 29 }), frameRate: 8, repeat: -1 });
      this.anims.create({ key: 'walk-up',    frames: this.anims.generateFrameNumbers('player', { start: 30, end: 35 }), frameRate: 8, repeat: -1 });
    }

    this.player.play('idle-down');

    this.player.play('idle-down');

    // Add Collisions
    this.physics.add.collider(this.player, this.stallBodies);
    this.physics.add.collider(this.player, this.waterBodies);
    this.physics.add.collider(this.player, this.girl); // Player collides with NPC

    // Camera Follow
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    // Shadow
    this.shadow = this.add.ellipse(MapW / 2, 600, 26, 8, 0x000000, 0.35).setDepth(-10);
  }

  // ─────────────────── UI ───────────────────
  createUI() {
    const D = 9000; // Force high depth for UI

    // ── Interaction prompt ──
    // The interaction prompt should remain in the WORLD space, floating near the player.
    // So we don't put it in uiContainer.
    this.promptGroup = this.add.container(0, 0).setDepth(D).setVisible(false);
    const pb = this.add.graphics();
    pb.fillStyle(0x000000, 0.72); pb.fillRoundedRect(-62, -19, 124, 38, 8);
    const pt = this.add.text(0, 0, '[ E ]  Masuk / Bicara', {
      fontSize: '13px', fontFamily: 'Arial', color: '#ffd700', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.promptGroup.add([pb, pt]);
    this.uiCamera.ignore(this.promptGroup); // UI Camera shouldn't render world prompts
    this.worldObjects.push(this.promptGroup, pb, pt); // Add to world objects array so UI camera ignores their references

    // UI elements need to be fixed to the camera. We just put them in a container.
    // We do NOT use setScrollFactor(0) because they are on a separate static uiCamera!
    this.uiContainer = this.add.container(0, 0).setDepth(D);

    // ── Dialog box ──
    // On touch/mobile devices, lift the dialog above the virtual controls
    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const dbY = isTouch ? H - 330 : H - 170;
    this.dialogBg = this.add.graphics().setVisible(false);
    this.dialogBg.fillStyle(0x0d0d28, 0.93);
    this.dialogBg.fillRoundedRect(28, dbY, W - 56, 138, 14);
    this.dialogBg.lineStyle(2.5, 0xffd700, 0.85);
    this.dialogBg.strokeRoundedRect(28, dbY, W - 56, 138, 14);

    this.dialogNameBg = this.add.graphics().setVisible(false);
    this.dialogNameBg.fillStyle(0xffd700);
    this.dialogNameBg.fillRoundedRect(38, dbY - 20, 230, 30, 7);

    this.dialogNameTxt = this.add.text(155, dbY - 5, '', {
      fontSize: '13px', fontFamily: 'Arial', color: '#0d0d28', fontStyle: 'bold'
    }).setOrigin(0.5).setVisible(false);

    this.dialogBodyTxt = this.add.text(46, dbY + 18, '', {
      fontSize: '15px', fontFamily: 'Arial', color: '#ecf0f1',
      wordWrap: { width: W - 115 }, lineSpacing: 6
    }).setVisible(false);

    this.dialogNext = this.add.text(W - 46, dbY + 110, '▶ Lanjut', {
      fontSize: '14px', fontFamily: 'Arial', color: '#ffd700'
    }).setOrigin(1, 1).setVisible(false);
    this.tweens.add({ targets: this.dialogNext, alpha: 0, duration: 700, yoyo: true, repeat: -1 });

    // ── Quest Objective ──
    const scG = this.add.graphics();
    scG.fillStyle(0x0d0d28, 0.8); scG.fillRoundedRect(10, 10, 360, 42, 8);
    scG.lineStyle(2, 0xffd700, 0.8); scG.strokeRoundedRect(10, 10, 360, 42, 8);
    this.questTxt = this.add.text(24, 22, '🎯  Ajak cewek itu bukber bareng!', {
      fontSize: '14px', fontFamily: 'Arial', color: '#ffd700', fontStyle: 'bold'
    });

    // ── Dialog choices ──
    this.dialogChoicesContainer = this.add.container(W / 2 + 30, dbY - 30).setVisible(false);
    const cb1 = this.add.text(0, 0, '✓ Ya, Booking', {
      fontSize: '14px', fontFamily: 'Arial', color: '#0d0d28', fontStyle: 'bold',
      backgroundColor: '#2ecc71', padding: { x: 14, y: 8 }
    }).setInteractive({ useHandCursor: true });
    
    const cb2 = this.add.text(120, 0, 'Gak jadi', {
      fontSize: '14px', fontFamily: 'Arial', color: '#fff', fontStyle: 'bold',
      backgroundColor: '#e74c3c', padding: { x: 14, y: 8 }
    }).setInteractive({ useHandCursor: true });

    cb1.on('pointerdown', () => this.handleBookingDecision(true));
    cb2.on('pointerdown', () => this.handleBookingDecision(false));
    
    this.dialogChoicesContainer.add([cb1, cb2]);

    // ── Control hint ──
    const hintText = this.add.text(W / 2, H - 12, '▲▼◀▶ / WASD : Gerak   |   E / Enter : Interaksi   |   ESC : Tutup', {
      fontSize: '11px', fontFamily: 'Arial', color: 'rgba(255,255,255,0.3)'
    }).setOrigin(0.5);

    this.uiContainer.add([this.dialogBg, this.dialogNameBg, this.dialogNameTxt, this.dialogBodyTxt, this.dialogNext, scG, this.questTxt, hintText, this.dialogChoicesContainer]);
  }

  updateDepth() {
    // Dynamic Depth sorting for objects and player
    this.player.setDepth(this.player.y);
    this.girl.setDepth(this.girl.y);
    this.animals.forEach(a => a.setDepth(a.y));
  }

  // ─────────────────── UPDATE ───────────────────
  update() {
    // Poll touch interact button (fires once per tap)
    const ti = (typeof window.touchInput !== 'undefined') ? window.touchInput : {};
    if (ti.interact && !this._wasInteractTouch) {
      this.handleInteract();
    }
    this._wasInteractTouch = !!ti.interact;

    if (this.dialogOpen) {
      this.player.setVelocity(0, 0);
      this.player.play('idle-' + this.lastDir, true);
      return;
    }
    this.handleMovement();
    this.checkZones();
  }

  handleMovement() {
    const v = 160;
    let movingX = false, movingY = false;

    // Support both keyboard and virtual joystick
    const ti = (typeof window.touchInput !== 'undefined') ? window.touchInput : { x: 0, y: 0 };
    const DEAD = 0.2; // dead zone

    const goLeft  = this.cursors.left.isDown  || this.keyA.isDown || ti.x < -DEAD;
    const goRight = this.cursors.right.isDown || this.keyD.isDown || ti.x >  DEAD;
    const goUp    = this.cursors.up.isDown    || this.keyW.isDown || ti.y < -DEAD;
    const goDown  = this.cursors.down.isDown  || this.keyS.isDown || ti.y >  DEAD;

    if (goLeft) {
      this.player.setVelocityX(ti.x < -DEAD ? ti.x * v : -v);
      this.player.setFlipX(true);
      movingX = true;
      this.lastDir = 'side';
    } else if (goRight) {
      this.player.setVelocityX(ti.x > DEAD ? ti.x * v : v);
      this.player.setFlipX(false);
      movingX = true;
      this.lastDir = 'side';
    } else {
      this.player.setVelocityX(0);
    }

    if (goUp) {
      this.player.setVelocityY(ti.y < -DEAD ? ti.y * v : -v);
      movingY = true;
      if (!movingX) this.lastDir = 'up';
    } else if (goDown) {
      this.player.setVelocityY(ti.y > DEAD ? ti.y * v : v);
      movingY = true;
      if (!movingX) this.lastDir = 'down';
    } else {
      this.player.setVelocityY(0);
    }

    if (movingX || movingY) {
      if (movingY && this.player.body.velocity.y < 0) this.player.play('walk-up', true);
      else if (movingY && this.player.body.velocity.y > 0) this.player.play('walk-down', true);
      else this.player.play('walk-side', true);
    } else {
      this.player.play('idle-' + this.lastDir, true);
    }

    this.shadow.setPosition(this.player.x, this.player.y);
  }

  checkZones() {
    let nearest = null, minD = Infinity;

    this.zones.forEach(z => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, z.x, z.y);
      if (d < z.r && d < minD) { minD = d; nearest = z; }
    });

    this.nearTarget = nearest;

    if (this.nearTarget) {
      // Prompt remains in WORLD space above the NPC/stall
      const targetObj = this.nearTarget.type === 'girl' ? this.girl : this.nearTarget.target;
      // Position right above the target in world coords
      this.promptGroup.setPosition(targetObj.x, targetObj.y - 70).setVisible(true);
    } else {
      this.promptGroup.setVisible(false);
    }
  }

  // ─────────────────── INTERACT ───────────────────
  handleInteract() {
    // Cannot interact using E/ENTER if waiting for YES/NO prompt
    if (this.dialogChoicesContainer.visible) return;
    
    if (this.dialogOpen) {
      if (this.dialogTyping) {
        this.finishTyping();
      } else {
        this.dialogPage++;
        const maxPages = this.currentDialogLines ? this.currentDialogLines.length : 0;
        
        if (this.dialogPage < maxPages) {
          this.showPage();
        } else {
          // If interaction finished
          this.closeDialog();
        }
      }
    } else if (this.nearTarget && !this.wonGame) {
      this.openDialog(this.nearTarget);
    }
  }

  openDialog(zoneData) {
    this.dialogOpen = true;
    this.dialogTarget = zoneData;
    this.dialogPage = 0;
    this.currentDialogLines = [];

    this.player.setVelocity(0, 0);
    this.promptGroup.setVisible(false);

    let name = '';
    let emoji = '';

    if (zoneData.type === 'girl') {
      name = 'Cewek Misterius';
      emoji = '🌸';
      if (this.questState === 'START') {
        this.currentDialogLines = [
          'Halo! Ada apa ya?',
          'Wah, mau ngajak buka puasa bareng? Boleh banget! 😊',
          'Tapi aku bingung mau makan di mana. Kamu pilihin restorannya dulu gih.',
          'Nanti kalau udah dapet tempat dan kamu udah booking, kabarin aku ya!'
        ];
        this.questState = 'FIND_FOOD';
        this.questTxt.setText('🎯  Cari restoran yang masih kosong dan Booking!');
      } else if (this.questState === 'FIND_FOOD') {
        this.currentDialogLines = [
          'Gimana? Udah dapet tempatnya belum?',
          'Cari warungnya dulu ya, aku tunggu di sini.'
        ];
      } else if (this.questState === 'FOOD_FOUND') {
        this.currentDialogLines = [
          `Waahh! Kamu udah booking di ${this.bookedStall.name}?`,
          `Makanannya pasti enak! Makasih banyak ya udah repot-repot nyari tempat. 😭`,
          `Ayo berangkat sekarang biar gak telat maghrib! 🌙`
        ];
      }
    } else if (zoneData.type === 'stall') {
      const stall = zoneData.target;
      name = stall.name;
      emoji = stall.emoji;

      if (this.questState === 'START') {
        this.currentDialogLines = [
          'Selamat datang kak! Mau berbuka?',
          'Eh, sendirian aja? Ajakin temennya dulu sana sebelum meja habis!'
        ];
      } else if (this.questState === 'FIND_FOOD') {
        // Random chance of full if not yet decided
        if (typeof stall.isFull === 'undefined') {
          stall.isFull = Math.random() < 0.35; // 35% chance to be full
        }
        
        if (stall.isFull) {
          this.currentDialogLines = [
            `Halo kak! Maaf banget ya...`,
            `Restoran ${stall.name} hari ini udah full-booked buat bukber.`,
            `Coba cari warung lain ya kak, semangat!`
          ];
        } else {
          this.currentDialogLines = [
            `Selamat datang di ${stall.name}! 🌟`,
            ...stall.dialog, // original stall pitches
            `Kita kebetulan masih ada meja kosong untuk 2 orang nih.`,
            `Mau sekalian booking tempat sekarang?`
          ];
        }
      } else if (this.questState === 'FOOD_FOUND') {
        if (this.bookedStall.id === stall.id) {
          this.currentDialogLines = [
            'Meja kakak sudah aman kami siapkan.',
            'Jangan lupa ajak temannya ke sini ya!'
          ];
        } else {
          this.currentDialogLines = [
            'Maaf kak, kakak kan sudah confirm booking di tempat lain.',
            'Selamat berbuka puasa ya!'
          ];
        }
      }
    }

    this.dialogBg.setVisible(true);
    this.dialogNameBg.setVisible(true);
    this.dialogNameTxt.setText(emoji + '  ' + name).setVisible(true);
    this.dialogBodyTxt.setVisible(true);
    this.dialogNext.setVisible(false);

    this.showPage();
  }

  showPage() {
    this.dialogTyping = true;
    this.dialogChoicesContainer.setVisible(false);
    this.dialogNext.setVisible(false);
    
    if (this.dialogPage >= this.currentDialogLines.length) return;
    
    const text = this.currentDialogLines[this.dialogPage];
    this.dialogBodyTxt.setText('');

    let i = 0;
    this.typingTimer = this.time.addEvent({
      delay: 26, repeat: text.length - 1,
      callback: () => {
        this.dialogBodyTxt.setText(text.substring(0, ++i));
        if (i >= text.length) {
          this.dialogTyping = false;
          this.evaluateEndOfPage();
        }
      }
    });
  }

  finishTyping() {
    if (this.typingTimer) { this.typingTimer.destroy(); this.typingTimer = null; }
    if (this.dialogPage >= this.currentDialogLines.length) return;
    
    const text = this.currentDialogLines[this.dialogPage];
    this.dialogBodyTxt.setText(text);
    this.dialogTyping = false;
    this.evaluateEndOfPage();
  }

  evaluateEndOfPage() {
    const isLast = this.dialogPage >= this.currentDialogLines.length - 1;
    
    // Check if we need to show choice instead of NEXT (Finding food, stall is not full, and on last page)
    if (isLast && this.dialogTarget.type === 'stall' && this.questState === 'FIND_FOOD' && !this.dialogTarget.target.isFull) {
      this.dialogNext.setVisible(false);
      this.dialogChoicesContainer.setVisible(true);
    } else {
      this.dialogNext.setText(isLast ? '✓  Tutup' : '▶  Lanjut').setVisible(true);
    }
  }

  handleBookingDecision(isYes) {
    this.dialogChoicesContainer.setVisible(false);
    
    if (isYes) {
      this.bookedStall = this.dialogTarget.target;
      this.questState = 'FOOD_FOUND';
      this.questTxt.setText('🎯  Kasih tau cewek itu kalau kamu dapet tempat!');
      this.dialogBodyTxt.setText(`Sip! ${this.bookedStall.name} berhasil dibooking! Yuk jemput si cewek.`);
    } else {
      this.dialogBodyTxt.setText('Oke kak, gapapa kalau mau lihat-lihat warung lain dulu.');
    }
    
    this.dialogNext.setText('✓  Tutup').setVisible(true);
  }

  closeDialog() {
    this.dialogOpen = false;
    this.dialogBg.setVisible(false);
    this.dialogNameBg.setVisible(false);
    this.dialogNameTxt.setVisible(false);
    this.dialogBodyTxt.setVisible(false);
    this.dialogNext.setVisible(false);
    this.dialogChoicesContainer.setVisible(false);
    
    if (this.typingTimer) { this.typingTimer.destroy(); this.typingTimer = null; }

    // Win check: If closed dialog with girl and we already found food
    if (this.dialogTarget && this.dialogTarget.type === 'girl' && this.questState === 'FOOD_FOUND' && !this.wonGame) {
      this.time.delayedCall(600, () => this.showWin());
    }
    
    this.dialogTarget = null;
  }

  // ─────────────────── WIN ───────────────────
  showWin() {
    this.wonGame = true;
    this.dialogOpen = true;

    // Use absolute coordinates in UI space for modals since the camera moves
    const cx = W / 2, cy = H / 2;
    // Remove setScrollFactor since it runs on the UICamera now
    this.winModalContainer = this.add.container(0, 0).setDepth(9001);
    this.cameras.main.ignore(this.winModalContainer); // Main camera ignores it

    // Backdrop with a gradient or overlay
    const bd = this.add.graphics();
    bd.fillStyle(0x000000, 0.88); bd.fillRect(0, 0, W, H);
    
    // Some floating heart icons for "Happy Ending"
    for (let i = 0; i < 20; i++) {
        const h = this.add.text(Math.random() * W, Math.random() * H, '❤️', { fontSize: '24px' }).setAlpha(0.4);
        this.winModalContainer.add(h);
        this.tweens.add({
            targets: h, y: '-=100', alpha: 0, duration: 2000 + Math.random() * 2000, repeat: -1, delay: Math.random() * 2000
        });
    }

    // Card
    const cd = this.add.graphics();
    cd.fillStyle(0x1a1a40); cd.fillRoundedRect(cx - 300, cy - 200, 600, 400, 24);
    cd.lineStyle(4, 0xffd700, 1); cd.strokeRoundedRect(cx - 300, cy - 200, 600, 400, 24);

    this.winModalContainer.add([bd, cd]);

    // Confetti burst
    this.launchConfetti();

    const tExtra = this.add.text(cx, cy - 230, '✨ TAMAT ✨', { 
        fontSize: '48px', fontFamily: 'Georgia', color: '#ffd700', fontStyle: 'bold',
        stroke: '#000', strokeThickness: 6
    }).setOrigin(0.5);

    const t1 = this.add.text(cx, cy - 140, '🎊', { fontSize: '80px' }).setOrigin(0.5);
    const t2 = this.add.text(cx, cy - 60, 'Misi Buka Puasa Berhasil!', {
      fontSize: '28px', fontFamily: 'Georgia', color: '#ffd700', fontStyle: 'bold'
    }).setOrigin(0.5);

    const t3 = this.add.text(cx, cy + 20,
      `Horeee! Akhirnya kamu sukses mengajak\nsi cewek bukber di ${this.bookedStall.name}! 🌙✨\n\nDia terlihat sangat bahagia sekarang.\nSelamat menikmati hidangan berbuka!`,
      {
        fontSize: '18px', fontFamily: 'Arial', color: '#ffffff',
        align: 'center', lineSpacing: 10
      }
    ).setOrigin(0.5);

    // Restart button
    const rb = this.add.container(cx, cy + 130);
    const rbBg = this.add.graphics();
    rbBg.fillStyle(0xffd700); rbBg.fillRoundedRect(-100, -25, 200, 50, 10);
    const rbTxt = this.add.text(0, 0, 'Main Lagi 🔄', {
      fontSize: '20px', fontFamily: 'Arial', color: '#0d0d28', fontStyle: 'bold'
    }).setOrigin(0.5);
    
    rb.add([rbBg, rbTxt]);
    rb.setSize(200, 50).setInteractive({ useHandCursor: true });
    
    rb.on('pointerdown', () => {
        // Stop current scene and go to Title
        window.location.reload(); // Simple reload to reset everything
    });
    rb.on('pointerover', () => rb.setScale(1.1));
    rb.on('pointerout', () => rb.setScale(1));

    this.winModalContainer.add([tExtra, t1, t2, t3, rb]);
  }

  // ─────────────────── CONFETTI ───────────────────
  launchConfetti() {
    const colors = ['#f44336','#e91e63','#9c27b0','#2196f3','#4caf50','#ffeb3b','#ff9800','#ffd700'];
    for (let i = 0; i < 80; i++) {
      this.time.delayedCall(i * 22, () => {
        const g = this.add.graphics().setDepth(9999);
        this.cameras.main.ignore(g); // Fix to UI camera

        g.fillStyle(Phaser.Display.Color.HexStringToColor(colors[Math.floor(Math.random() * colors.length)]).color);
        const s = 5 + Math.random() * 7;
        
        // Spawn across UI camera width (W)
        const x = Math.random() * W;
        const yStart = -12;
        g.fillRect(x, yStart, s, s);
        
        this.tweens.add({
          targets: g, y: H + 20, angle: 720,
          duration: 1600 + Math.random() * 1400,
          ease: 'Linear', onComplete: () => g.destroy()
        });
      });
    }
  }
}
