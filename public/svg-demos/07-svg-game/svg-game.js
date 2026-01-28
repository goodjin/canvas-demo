/**
 * SVG 小游戏 - 星际闪避
 */

class SpaceDodger {
    constructor() {
        this.svg = document.getElementById('gameSvg');
        this.width = 1000;
        this.height = 600;
        this.player = { x: 500, y: 500, r: 16, speed: 4 };
        this.enemies = [];
        this.stars = [];
        this.keys = new Set();
        this.running = false;
        this.paused = false;
        this.score = 0;
        this.lives = 3;
        this.spawnRate = 1200;
        this.enemySpeed = 2.8;
        this.lastSpawn = 0;

        this.init();
        this.bindEvents();
        this.setupUI();
        this.setupPerformance();
    }

    init() {
        this.svg.setAttribute('viewBox', `0 0 ${this.width} ${this.height}`);
        this.createBackground();
        this.createHUD();
        this.createPlayer();
    }

    createBackground() {
        for (let i = 0; i < 120; i++) {
            const star = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            const r = Math.random() * 1.5 + 0.5;
            star.setAttribute('cx', Math.random() * this.width);
            star.setAttribute('cy', Math.random() * this.height);
            star.setAttribute('r', r);
            star.setAttribute('fill', `rgba(255,255,255,${Math.random() * 0.8 + 0.2})`);
            this.svg.appendChild(star);
            this.stars.push(star);
        }
    }

    createHUD() {
        this.hudGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        this.scoreText = this.createText('得分: 0', 20, 30, '#fff', 16, 'start');
        this.lifeText = this.createText('生命: 3', 20, 55, '#fff', 16, 'start');
        this.hudGroup.appendChild(this.scoreText);
        this.hudGroup.appendChild(this.lifeText);
        this.svg.appendChild(this.hudGroup);

        this.centerText = this.createText('点击开始', this.width / 2, this.height / 2, '#fff', 32, 'middle');
        this.centerText.setAttribute('opacity', '0.8');
        this.svg.appendChild(this.centerText);
    }

    createPlayer() {
        this.playerGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const body = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        body.setAttribute('r', this.player.r);
        body.setAttribute('fill', '#4facfe');
        body.setAttribute('stroke', '#fff');
        body.setAttribute('stroke-width', '2');

        const nose = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        nose.setAttribute('points', '0,-22 8,0 -8,0');
        nose.setAttribute('fill', '#00f2fe');

        this.playerGroup.appendChild(body);
        this.playerGroup.appendChild(nose);
        this.svg.appendChild(this.playerGroup);
        this.updatePlayerPosition();
    }

    createEnemy() {
        const enemy = {
            x: Math.random() * (this.width - 60) + 30,
            y: -30,
            r: Math.random() * 14 + 10,
            speed: this.enemySpeed + Math.random() * 1.5,
            element: document.createElementNS('http://www.w3.org/2000/svg', 'circle')
        };
        enemy.element.setAttribute('r', enemy.r);
        enemy.element.setAttribute('fill', '#ff6b6b');
        enemy.element.setAttribute('stroke', '#ffd1d1');
        enemy.element.setAttribute('stroke-width', '2');
        this.svg.appendChild(enemy.element);
        this.enemies.push(enemy);
    }

    updatePlayerPosition() {
        this.playerGroup.setAttribute('transform', `translate(${this.player.x}, ${this.player.y})`);
    }

    updateHUD() {
        this.scoreText.textContent = `得分: ${this.score}`;
        this.lifeText.textContent = `生命: ${this.lives}`;
    }

    update(delta) {
        if (!this.running || this.paused) return;

        const speed = this.player.speed;
        if (this.keys.has('ArrowLeft') || this.keys.has('a')) this.player.x -= speed;
        if (this.keys.has('ArrowRight') || this.keys.has('d')) this.player.x += speed;
        if (this.keys.has('ArrowUp') || this.keys.has('w')) this.player.y -= speed;
        if (this.keys.has('ArrowDown') || this.keys.has('s')) this.player.y += speed;

        this.player.x = Math.max(this.player.r, Math.min(this.width - this.player.r, this.player.x));
        this.player.y = Math.max(this.player.r, Math.min(this.height - this.player.r, this.player.y));
        this.updatePlayerPosition();

        this.enemies.forEach(enemy => {
            enemy.y += enemy.speed;
            enemy.element.setAttribute('cx', enemy.x);
            enemy.element.setAttribute('cy', enemy.y);
        });

        this.enemies = this.enemies.filter(enemy => {
            if (enemy.y > this.height + 40) {
                enemy.element.remove();
                this.score += 5;
                return false;
            }

            const dx = enemy.x - this.player.x;
            const dy = enemy.y - this.player.y;
            const dist = Math.hypot(dx, dy);
            if (dist < enemy.r + this.player.r) {
                enemy.element.remove();
                this.lives -= 1;
                this.score = Math.max(0, this.score - 20);
                if (this.lives <= 0) this.gameOver();
                return false;
            }

            return true;
        });

        this.updateHUD();

        if (delta - this.lastSpawn > this.spawnRate) {
            this.createEnemy();
            this.lastSpawn = delta;
        }
    }

    gameLoop() {
        const loop = (time) => {
            this.update(time);
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    start() {
        this.running = true;
        this.paused = false;
        this.score = 0;
        this.lives = 3;
        this.player.x = 500;
        this.player.y = 500;
        this.enemies.forEach(e => e.element.remove());
        this.enemies = [];
        this.centerText.textContent = '';
        this.updateHUD();
    }

    togglePause() {
        if (!this.running) return;
        this.paused = !this.paused;
        this.centerText.textContent = this.paused ? '已暂停' : '';
    }

    gameOver() {
        this.running = false;
        this.centerText.textContent = `游戏结束 - 得分 ${this.score}`;
    }

    bindEvents() {
        window.addEventListener('keydown', (e) => this.keys.add(e.key));
        window.addEventListener('keyup', (e) => this.keys.delete(e.key));
        this.svg.addEventListener('click', () => {
            if (!this.running) this.start();
        });
    }

    setupUI() {
        const panel = new UIComponents.ControlPanel({
            title: '游戏控制',
            controls: [
                {
                    type: 'button-group',
                    buttons: [
                        { label: '开始/重开', onClick: () => this.start() },
                        { label: '暂停/继续', style: 'secondary', onClick: () => this.togglePause() }
                    ]
                },
                {
                    type: 'slider',
                    id: 'difficulty',
                    label: '难度',
                    min: 1,
                    max: 5,
                    step: 1,
                    value: 2,
                    format: v => `Lv.${v}`,
                    onChange: (v) => {
                        this.spawnRate = 1600 - v * 200;
                        this.enemySpeed = 2 + v * 0.6;
                    }
                }
            ]
        });
        this.controlPanel = panel;
    }

    setupPerformance() {
        const perfPanel = new UIComponents.PerformancePanel();
        this.perfPanel = perfPanel;
        setInterval(() => {
            perfPanel.setStat('敌人', this.enemies.length);
            perfPanel.setStat('得分', this.score);
        }, 500);
    }

    createText(text, x, y, fill, size, anchor) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.textContent = text;
        t.setAttribute('x', x);
        t.setAttribute('y', y);
        t.setAttribute('fill', fill);
        t.setAttribute('font-size', size);
        t.setAttribute('text-anchor', anchor);
        return t;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const game = new SpaceDodger();
    game.gameLoop();
});
