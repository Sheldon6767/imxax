const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const MAP_SIZE = 2000;

const player = {
    x: MAP_SIZE / 2,
    y: MAP_SIZE / 2,
    radius: 18,
    speed: 4,
    hp: 100,
    maxHp: 100,
    ammo: 30,
    angle: 0,
    kills: 0
};

const zone = {
    x: MAP_SIZE / 2,
    y: MAP_SIZE / 2,
    radius: 1300,
    minRadius: 100,
    shrinkSpeed: 0.15
};

let bullets = [];
let enemies = [];
let loots = [];
let trees = [];
let keys = {};
let mouse = { x: 0, y: 0 };
let isGameOver = false;

for (let i = 0; i < 60; i++) {
    trees.push({
        x: Math.random() * MAP_SIZE,
        y: Math.random() * MAP_SIZE,
        radius: 25 + Math.random() * 20
    });
}

for (let i = 0; i < 15; i++) {
    enemies.push({
        x: Math.random() * MAP_SIZE,
        y: Math.random() * MAP_SIZE,
        radius: 18,
        speed: 2.2,
        hp: 100,
        lastShot: 0
    });
}

for (let i = 0; i < 40; i++) {
    loots.push({
        x: Math.random() * MAP_SIZE,
        y: Math.random() * MAP_SIZE,
        type: Math.random() > 0.5 ? 'medkit' : 'ammo'
    });
}

window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
window.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

window.addEventListener('mousedown', () => {
    if (isGameOver || player.ammo <= 0) return;
    player.ammo--;
    shoot(player.x, player.y, player.angle, 'player');
});

function shoot(x, y, angle, owner) {
    bullets.push({
        x: x + Math.cos(angle) * 25,
        y: y + Math.sin(angle) * 25,
        vx: Math.cos(angle) * 12,
        vy: Math.sin(angle) * 12,
        owner: owner,
        life: 60
    });
}

function update() {
    if (isGameOver) return;

    let dx = 0, dy = 0;
    if (keys['w'] || keys['arrowup']) dy -= 1;
    if (keys['s'] || keys['arrowdown']) dy += 1;
    if (keys['a'] || keys['arrowleft']) dx -= 1;
    if (keys['d'] || keys['arrowright']) dx += 1;

    if (dx !== 0 || dy !== 0) {
        let len = Math.hypot(dx, dy);
        player.x += (dx / len) * player.speed;
        player.y += (dy / len) * player.speed;
    }

    player.x = Math.max(player.radius, Math.min(MAP_SIZE - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(MAP_SIZE - player.radius, player.y));

    player.angle = Math.atan2(mouse.y - canvas.height / 2, mouse.x - canvas.width / 2);

    if (zone.radius > zone.minRadius) {
        zone.radius -= zone.shrinkSpeed;
    }

    let distToZone = Math.hypot(player.x - zone.x, player.y - zone.y);
    if (distToZone > zone.radius) {
        player.hp -= 0.15;
    }

    for (let i = loots.length - 1; i >= 0; i--) {
        let l = loots[i];
        if (Math.hypot(player.x - l.x, player.y - l.y) < player.radius + 15) {
            if (l.type === 'medkit' && player.hp < 100) {
                player.hp = Math.min(100, player.hp + 30);
                loots.splice(i, 1);
            } else if (l.type === 'ammo') {
                player.ammo += 15;
                loots.splice(i, 1);
            }
        }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life--;

        if (b.life <= 0) {
            bullets.splice(i, 1);
            continue;
        }

        if (b.owner === 'enemy' && Math.hypot(b.x - player.x, b.y - player.y) < player.radius) {
            player.hp -= 12;
            bullets.splice(i, 1);
            continue;
        }

        if (b.owner === 'player') {
            for (let j = enemies.length - 1; j >= 0; j--) {
                let e = enemies[j];
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius) {
                    e.hp -= 35;
                    bullets.splice(i, 1);
                    if (e.hp <= 0) {
                        enemies.splice(j, 1);
                        player.kills++;
                    }
                    break;
                }
            }
        }
    }

    enemies.forEach((e, index) => {
        let distToPlayer = Math.hypot(player.x - e.x, player.y - e.y);
        let angleToPlayer = Math.atan2(player.y - e.y, player.x - e.x);

        if (distToPlayer < 450 && distToPlayer > 150) {
            e.x += Math.cos(angleToPlayer) * e.speed;
            e.y += Math.sin(angleToPlayer) * e.speed;
        } else if (Math.hypot(e.x - zone.x, e.y - zone.y) > zone.radius - 50) {
            let angleToZone = Math.atan2(zone.y - e.y, zone.x - e.x);
            e.x += Math.cos(angleToZone) * e.speed;
            e.y += Math.sin(angleToZone) * e.speed;
        }

        if (distToPlayer < 400 && Date.now() - e.lastShot > 1200) {
            shoot(e.x, e.y, angleToPlayer, 'enemy');
            e.lastShot = Date.now();
        }

        if (Math.hypot(e.x - zone.x, e.y - zone.y) > zone.radius) {
            e.hp -= 0.15;
            if (e.hp <= 0) enemies.splice(index, 1);
        }
    });

    if (player.hp <= 0) {
        endGame("Դուք պարտվեցիք 💀");
    } else if (enemies.length === 0) {
        endGame("WINNER WINNER CHICKEN DINNER! 🏆");
    }

    document.getElementById('hp').innerText = Math.max(0, Math.ceil(player.hp));
    document.getElementById('ammo').innerText = player.ammo;
    document.getElementById('kills').innerText = player.kills;
    document.getElementById('alive').innerText = enemies.length + 1;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2 - player.x, canvas.height / 2 - player.y);

    ctx.strokeStyle = '#2d4c1e';
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, MAP_SIZE, MAP_SIZE);

    ctx.strokeStyle = 'rgba(0,0,0,0.1)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= MAP_SIZE; x += 100) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, MAP_SIZE); ctx.stroke();
    }
    for (let y = 0; y <= MAP_SIZE; y += 100) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(MAP_SIZE, y); ctx.stroke();
    }

    loots.forEach(l => {
        ctx.fillStyle = l.type === 'medkit' ? '#e74c3c' : '#f1c40f';
        ctx.fillRect(l.x - 10, l.y - 10, 20, 20);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 14px Arial';
        ctx.fillText(l.type === 'medkit' ? '+' : 'A', l.x - 5, l.y + 5);
    });

    ctx.fillStyle = '#fff200';
    bullets.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    enemies.forEach(e => {
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'black';
        ctx.stroke();
    });

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(10, -4, 22, 8);
    ctx.fillStyle = '#2980b9';
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'black';
    ctx.stroke();
    ctx.restore();

    trees.forEach(t => {
        ctx.fillStyle = 'rgba(20, 50, 10, 0.7)';
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
}

function endGame(title) {
    isGameOver = true;
    document.getElementById('endTitle').innerText = title;
    document.getElementById('endStats').innerText = `Սպանված հակառակորդներ՝ ${player.kills}`;
    document.getElementById('gameOver').style.display = 'block';
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();