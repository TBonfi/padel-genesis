// ============================================
// CONFIGURACION
// ============================================
const CONFIG = {
    // Cancha
    COURT_WIDTH: 840,
    COURT_HEIGHT: 480,
    GLASS_HEIGHT: 20,

    // Paletas
    PADDLE_WIDTH: 12,
    PADDLE_HEIGHT: 70,
    PADDLE_SPEED: 7,
    PADDLE_MARGIN: 40,

    // Pelota
    BALL_SIZE: 10,
    BALL_BASE_SPEED: 5,
    BALL_MAX_SPEED: 12,

    // Golpes
    STRAIGHT_HIT_BOOST: 1.4,
    CURVE_STRENGTH: 0.5,
    CURVE_DECAY: 0.97,
    HIT_RANGE: 60,

    // Carga
    CHARGE_SPEED: 0.02,
    CHARGE_MAX: 1.0,
    CHARGE_MIN_MULTIPLIER: 0.5,
    CHARGE_MAX_MULTIPLIER: 1.5,

    // Juego
    POINTS_TO_WIN: 5
};

// Paleta de colores estilo Sega Genesis
const COLORS = {
    // Cancha
    COURT_DARK: '#1a4d2e',
    COURT_LIGHT: '#2d6a4f',
    COURT_LINE: '#95d5b2',

    // Vidrios
    GLASS_TOP: '#4a90a4',
    GLASS_BOTTOM: '#357a8c',
    GLASS_SHINE: '#7ec8e3',
    GLASS_FRAME: '#2c5f6e',

    // Jugadores
    PLAYER_A: '#e63946',
    PLAYER_A_DARK: '#9d2833',
    PLAYER_B: '#457b9d',
    PLAYER_B_DARK: '#2d5a7b',

    // Pelota
    BALL: '#f4d35e',
    BALL_SHADOW: 'rgba(0,0,0,0.3)',

    // UI
    TEXT: '#fff',
    TEXT_SHADOW: '#000',

    // Carga
    CHARGE_STRAIGHT: '#52b788',
    CHARGE_CURVE: '#f77f00'
};

// ============================================
// AUDIO - Sonidos Retro
// ============================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    switch(type) {
        case 'hit':
            // Golpe de paleta - blip agudo
            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(440, now);
            oscillator.frequency.exponentialRampToValueAtTime(220, now + 0.1);
            gainNode.gain.setValueAtTime(0.3, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
            oscillator.start(now);
            oscillator.stop(now + 0.1);
            break;

        case 'wall':
            // Rebote en vidrio - más metálico
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(280, now);
            oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.08);
            gainNode.gain.setValueAtTime(0.2, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
            oscillator.start(now);
            oscillator.stop(now + 0.08);
            break;

        case 'point':
            // Punto anotado - melodía corta
            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(523, now);
            oscillator.frequency.setValueAtTime(659, now + 0.1);
            oscillator.frequency.setValueAtTime(784, now + 0.2);
            gainNode.gain.setValueAtTime(0.25, now);
            gainNode.gain.setValueAtTime(0.25, now + 0.25);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
            oscillator.start(now);
            oscillator.stop(now + 0.4);
            break;

        case 'serve':
            // Saque
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(330, now);
            oscillator.frequency.exponentialRampToValueAtTime(660, now + 0.15);
            gainNode.gain.setValueAtTime(0.2, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
            oscillator.start(now);
            oscillator.stop(now + 0.15);
            break;

        case 'charge':
            // Carga completa
            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(880, now);
            gainNode.gain.setValueAtTime(0.15, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            oscillator.start(now);
            oscillator.stop(now + 0.05);
            break;

        case 'win':
            // Victoria
            const osc2 = audioCtx.createOscillator();
            const gain2 = audioCtx.createGain();
            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);

            oscillator.type = 'square';
            osc2.type = 'square';

            const melody = [523, 523, 523, 698, 880, 784, 698, 880];
            const times = [0, 0.15, 0.3, 0.45, 0.6, 0.9, 1.05, 1.2];

            melody.forEach((freq, i) => {
                oscillator.frequency.setValueAtTime(freq, now + times[i]);
            });

            gainNode.gain.setValueAtTime(0.2, now);
            gainNode.gain.setValueAtTime(0.2, now + 1.3);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 1.5);

            oscillator.start(now);
            oscillator.stop(now + 1.5);
            break;
    }
}

// ============================================
// ESTADO DEL JUEGO
// ============================================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const keys = {};
let chargeFullPlayed = { A: false, B: false };

const paddleA = {
    x: CONFIG.PADDLE_MARGIN,
    y: CONFIG.COURT_HEIGHT / 2 - CONFIG.PADDLE_HEIGHT / 2,
    width: CONFIG.PADDLE_WIDTH,
    height: CONFIG.PADDLE_HEIGHT,
    score: 0,
    charge: 0,
    isMoving: false,
    chargeType: null
};

const paddleB = {
    x: CONFIG.COURT_WIDTH - CONFIG.PADDLE_MARGIN - CONFIG.PADDLE_WIDTH,
    y: CONFIG.COURT_HEIGHT / 2 - CONFIG.PADDLE_HEIGHT / 2,
    width: CONFIG.PADDLE_WIDTH,
    height: CONFIG.PADDLE_HEIGHT,
    score: 0,
    charge: 0,
    isMoving: false,
    chargeType: null
};

const ball = {
    x: CONFIG.COURT_WIDTH / 2,
    y: CONFIG.COURT_HEIGHT / 2,
    size: CONFIG.BALL_SIZE,
    vx: CONFIG.BALL_BASE_SPEED,
    vy: 0,
    curve: 0,
    serving: true,
    server: 'A'
};

let gameOver = false;
let hitFlash = 0;

// ============================================
// INPUT
// ============================================
document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    keys[e.code] = true;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
    }

    // Reanudar AudioContext si está suspendido
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    keys[e.code] = false;
});

// ============================================
// LOGICA DE JUEGO
// ============================================
function updatePaddles() {
    paddleA.isMoving = false;
    if (keys['w']) {
        paddleA.y = Math.max(CONFIG.GLASS_HEIGHT, paddleA.y - CONFIG.PADDLE_SPEED);
        paddleA.isMoving = true;
    }
    if (keys['s']) {
        paddleA.y = Math.min(CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT - paddleA.height, paddleA.y + CONFIG.PADDLE_SPEED);
        paddleA.isMoving = true;
    }

    paddleB.isMoving = false;
    if (keys['ArrowUp']) {
        paddleB.y = Math.max(CONFIG.GLASS_HEIGHT, paddleB.y - CONFIG.PADDLE_SPEED);
        paddleB.isMoving = true;
    }
    if (keys['ArrowDown']) {
        paddleB.y = Math.min(CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT - paddleB.height, paddleB.y + CONFIG.PADDLE_SPEED);
        paddleB.isMoving = true;
    }

    updateCharge(paddleA, keys['d'], keys['e'], 'A');
    updateCharge(paddleB, keys['ArrowLeft'], keys['ArrowRight'], 'B');
}

function updateCharge(paddle, straightKey, curveKey, player) {
    if (paddle.isMoving) {
        paddle.charge = 0;
        paddle.chargeType = null;
        chargeFullPlayed[player] = false;
        return;
    }

    if (straightKey) {
        paddle.chargeType = 'straight';
        paddle.charge = Math.min(paddle.charge + CONFIG.CHARGE_SPEED, CONFIG.CHARGE_MAX);
    } else if (curveKey) {
        paddle.chargeType = 'curve';
        paddle.charge = Math.min(paddle.charge + CONFIG.CHARGE_SPEED, CONFIG.CHARGE_MAX);
    } else {
        paddle.charge = Math.max(0, paddle.charge - CONFIG.CHARGE_SPEED * 0.5);
        if (paddle.charge === 0) {
            paddle.chargeType = null;
            chargeFullPlayed[player] = false;
        }
    }

    // Sonido cuando carga está completa
    if (paddle.charge >= CONFIG.CHARGE_MAX && !chargeFullPlayed[player]) {
        playSound('charge');
        chargeFullPlayed[player] = true;
    }
}

function handleServe() {
    if (ball.serving) {
        if (ball.server === 'A') {
            ball.x = paddleA.x + paddleA.width + ball.size;
            ball.y = paddleA.y + paddleA.height / 2;

            if (keys['d'] || keys['e']) {
                ball.serving = false;
                ball.vx = CONFIG.BALL_BASE_SPEED;
                ball.vy = (Math.random() - 0.5) * 3;
                if (keys['e']) {
                    ball.curve = CONFIG.CURVE_STRENGTH;
                }
                playSound('serve');
            }
        } else {
            ball.x = paddleB.x - ball.size;
            ball.y = paddleB.y + paddleB.height / 2;

            if (keys['ArrowLeft'] || keys['ArrowRight']) {
                ball.serving = false;
                ball.vx = -CONFIG.BALL_BASE_SPEED;
                ball.vy = (Math.random() - 0.5) * 3;
                if (keys['ArrowRight']) {
                    ball.curve = -CONFIG.CURVE_STRENGTH;
                }
                playSound('serve');
            }
        }
        return;
    }
}

function updateBall() {
    if (ball.serving) return;

    if (ball.curve !== 0) {
        ball.vy += ball.curve;
        ball.curve *= CONFIG.CURVE_DECAY;
        if (Math.abs(ball.curve) < 0.01) ball.curve = 0;
    }

    ball.x += ball.vx;
    ball.y += ball.vy;

    // Rebote en vidrios
    if (ball.y - ball.size < CONFIG.GLASS_HEIGHT) {
        ball.y = CONFIG.GLASS_HEIGHT + ball.size;
        ball.vy = -ball.vy;
        playSound('wall');
    }
    if (ball.y + ball.size > CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT) {
        ball.y = CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT - ball.size;
        ball.vy = -ball.vy;
        playSound('wall');
    }

    // Colision con paleta A
    if (ball.vx < 0 &&
        ball.x - ball.size < paddleA.x + paddleA.width &&
        ball.x + ball.size > paddleA.x &&
        ball.y > paddleA.y &&
        ball.y < paddleA.y + paddleA.height) {
        handlePaddleHit(paddleA, 1);
    }

    // Colision con paleta B
    if (ball.vx > 0 &&
        ball.x + ball.size > paddleB.x &&
        ball.x - ball.size < paddleB.x + paddleB.width &&
        ball.y > paddleB.y &&
        ball.y < paddleB.y + paddleB.height) {
        handlePaddleHit(paddleB, -1);
    }

    if (ball.x < 0) {
        scorePoint('B');
    }
    if (ball.x > CONFIG.COURT_WIDTH) {
        scorePoint('A');
    }
}

function handlePaddleHit(paddle, direction) {
    const relativeY = ((ball.y - paddle.y) / paddle.height) * 2 - 1;
    const maxAngle = Math.PI / 4;
    const angle = relativeY * maxAngle;
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);

    const chargeMultiplier = CONFIG.CHARGE_MIN_MULTIPLIER +
        (CONFIG.CHARGE_MAX_MULTIPLIER - CONFIG.CHARGE_MIN_MULTIPLIER) * paddle.charge;

    let hitBoost = 1;

    if (direction === 1) {
        if (keys['d'] || paddle.chargeType === 'straight') {
            hitBoost = CONFIG.STRAIGHT_HIT_BOOST * chargeMultiplier;
        }
        if (keys['e'] || paddle.chargeType === 'curve') {
            ball.curve = CONFIG.CURVE_STRENGTH * relativeY * chargeMultiplier;
        }
    } else {
        if (keys['ArrowLeft'] || paddle.chargeType === 'straight') {
            hitBoost = CONFIG.STRAIGHT_HIT_BOOST * chargeMultiplier;
        }
        if (keys['ArrowRight'] || paddle.chargeType === 'curve') {
            ball.curve = -CONFIG.CURVE_STRENGTH * relativeY * chargeMultiplier;
        }
    }

    const newSpeed = Math.min(speed * hitBoost, CONFIG.BALL_MAX_SPEED);
    ball.vx = Math.cos(angle) * newSpeed * direction;
    ball.vy = Math.sin(angle) * newSpeed;

    if (direction === 1) {
        ball.x = paddle.x + paddle.width + ball.size;
    } else {
        ball.x = paddle.x - ball.size;
    }

    paddle.charge = 0;
    paddle.chargeType = null;
    hitFlash = 5;

    playSound('hit');
}

function scorePoint(winner) {
    if (winner === 'A') {
        paddleA.score++;
        ball.server = 'B';
    } else {
        paddleB.score++;
        ball.server = 'A';
    }

    document.getElementById('scoreA').textContent = paddleA.score;
    document.getElementById('scoreB').textContent = paddleB.score;

    if (paddleA.score >= CONFIG.POINTS_TO_WIN || paddleB.score >= CONFIG.POINTS_TO_WIN) {
        gameOver = true;
        playSound('win');
        return;
    }

    playSound('point');
    resetBall();
}

function resetBall() {
    ball.serving = true;
    ball.vx = 0;
    ball.vy = 0;
    ball.curve = 0;
}

// ============================================
// RENDERIZADO
// ============================================
function drawCourt() {
    // Fondo de cancha con patrón
    ctx.fillStyle = COLORS.COURT_DARK;
    ctx.fillRect(0, 0, CONFIG.COURT_WIDTH, CONFIG.COURT_HEIGHT);

    // Franjas de cancha
    const stripeWidth = 60;
    ctx.fillStyle = COLORS.COURT_LIGHT;
    for (let x = 0; x < CONFIG.COURT_WIDTH; x += stripeWidth * 2) {
        ctx.fillRect(x, CONFIG.GLASS_HEIGHT, stripeWidth, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT * 2);
    }

    // Linea central
    ctx.strokeStyle = COLORS.COURT_LINE;
    ctx.lineWidth = 3;
    ctx.setLineDash([15, 10]);
    ctx.beginPath();
    ctx.moveTo(CONFIG.COURT_WIDTH / 2, CONFIG.GLASS_HEIGHT);
    ctx.lineTo(CONFIG.COURT_WIDTH / 2, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    // Lineas de servicio
    ctx.strokeStyle = COLORS.COURT_LINE;
    ctx.lineWidth = 2;
    const serviceLineX = 150;

    // Izquierda
    ctx.beginPath();
    ctx.moveTo(serviceLineX, CONFIG.GLASS_HEIGHT);
    ctx.lineTo(serviceLineX, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT);
    ctx.stroke();

    // Derecha
    ctx.beginPath();
    ctx.moveTo(CONFIG.COURT_WIDTH - serviceLineX, CONFIG.GLASS_HEIGHT);
    ctx.lineTo(CONFIG.COURT_WIDTH - serviceLineX, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT);
    ctx.stroke();

    // Borde de cancha
    ctx.strokeStyle = COLORS.COURT_LINE;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, CONFIG.GLASS_HEIGHT, CONFIG.COURT_WIDTH - 4, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT * 2);
}

function drawGlass() {
    // Vidrio superior
    const glassGradientTop = ctx.createLinearGradient(0, 0, 0, CONFIG.GLASS_HEIGHT);
    glassGradientTop.addColorStop(0, COLORS.GLASS_FRAME);
    glassGradientTop.addColorStop(0.3, COLORS.GLASS_TOP);
    glassGradientTop.addColorStop(0.7, COLORS.GLASS_BOTTOM);
    glassGradientTop.addColorStop(1, COLORS.GLASS_FRAME);

    ctx.fillStyle = glassGradientTop;
    ctx.fillRect(0, 0, CONFIG.COURT_WIDTH, CONFIG.GLASS_HEIGHT);

    // Brillo superior
    ctx.fillStyle = COLORS.GLASS_SHINE;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, 3, CONFIG.COURT_WIDTH, 4);
    ctx.globalAlpha = 1;

    // Vidrio inferior
    const glassGradientBottom = ctx.createLinearGradient(0, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT, 0, CONFIG.COURT_HEIGHT);
    glassGradientBottom.addColorStop(0, COLORS.GLASS_FRAME);
    glassGradientBottom.addColorStop(0.3, COLORS.GLASS_TOP);
    glassGradientBottom.addColorStop(0.7, COLORS.GLASS_BOTTOM);
    glassGradientBottom.addColorStop(1, COLORS.GLASS_FRAME);

    ctx.fillStyle = glassGradientBottom;
    ctx.fillRect(0, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT, CONFIG.COURT_WIDTH, CONFIG.GLASS_HEIGHT);

    // Brillo inferior
    ctx.fillStyle = COLORS.GLASS_SHINE;
    ctx.globalAlpha = 0.3;
    ctx.fillRect(0, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT + 3, CONFIG.COURT_WIDTH, 4);
    ctx.globalAlpha = 1;

    // Marco de los vidrios
    ctx.strokeStyle = COLORS.GLASS_FRAME;
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, CONFIG.COURT_WIDTH, CONFIG.GLASS_HEIGHT);
    ctx.strokeRect(0, CONFIG.COURT_HEIGHT - CONFIG.GLASS_HEIGHT, CONFIG.COURT_WIDTH, CONFIG.GLASS_HEIGHT);
}

function drawPaddle(paddle, colorMain, colorDark) {
    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(paddle.x + 4, paddle.y + 4, paddle.width, paddle.height);

    // Cuerpo principal
    ctx.fillStyle = colorMain;
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);

    // Borde oscuro (3D effect)
    ctx.fillStyle = colorDark;
    ctx.fillRect(paddle.x, paddle.y, 3, paddle.height);
    ctx.fillRect(paddle.x, paddle.y + paddle.height - 3, paddle.width, 3);

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(paddle.x + paddle.width - 3, paddle.y, 3, paddle.height);
    ctx.fillRect(paddle.x, paddle.y, paddle.width, 3);

    // Grip lines
    ctx.fillStyle = colorDark;
    const gripStart = paddle.y + paddle.height * 0.3;
    const gripEnd = paddle.y + paddle.height * 0.7;
    for (let y = gripStart; y < gripEnd; y += 6) {
        ctx.fillRect(paddle.x + 2, y, paddle.width - 4, 2);
    }
}

function drawBall() {
    // Sombra
    ctx.fillStyle = COLORS.BALL_SHADOW;
    ctx.beginPath();
    ctx.ellipse(ball.x + 4, ball.y + 4, ball.size, ball.size * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pelota principal
    ctx.fillStyle = COLORS.BALL;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.size, 0, Math.PI * 2);
    ctx.fill();

    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(ball.x - 3, ball.y - 3, ball.size * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Flash de golpe
    if (hitFlash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${hitFlash / 5})`;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.size + hitFlash * 2, 0, Math.PI * 2);
        ctx.fill();
        hitFlash--;
    }
}

function drawChargeIndicator(paddle, isLeft, color) {
    if (paddle.charge <= 0) return;

    const barWidth = 8;
    const barHeight = paddle.height + 10;
    const fillHeight = barHeight * paddle.charge;

    const barX = isLeft ?
        paddle.x + paddle.width + 8 :
        paddle.x - barWidth - 8;
    const barY = paddle.y - 5;

    // Fondo
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Color segun tipo
    const chargeColor = paddle.chargeType === 'curve' ? COLORS.CHARGE_CURVE : COLORS.CHARGE_STRAIGHT;

    // Barra de carga
    ctx.fillStyle = chargeColor;
    ctx.fillRect(barX + 1, barY + barHeight - fillHeight + 1, barWidth - 2, fillHeight - 2);

    // Efecto de brillo si está llena
    if (paddle.charge >= CONFIG.CHARGE_MAX) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(barX + 1, barY + barHeight - fillHeight + 1, barWidth - 2, fillHeight - 2);
    }

    // Borde
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);
}

function drawUI() {
    // Indicador de saque
    if (ball.serving) {
        const serverColor = ball.server === 'A' ? COLORS.PLAYER_A : COLORS.PLAYER_B;
        const serverText = ball.server === 'A' ? '< PLAYER 1 SERVE >' : '< PLAYER 2 SERVE >';

        ctx.fillStyle = COLORS.TEXT_SHADOW;
        ctx.font = 'bold 16px "Courier New"';
        ctx.textAlign = 'center';
        ctx.fillText(serverText, CONFIG.COURT_WIDTH / 2 + 2, CONFIG.COURT_HEIGHT / 2 - 50 + 2);

        ctx.fillStyle = serverColor;
        ctx.fillText(serverText, CONFIG.COURT_WIDTH / 2, CONFIG.COURT_HEIGHT / 2 - 50);
    }
}

function drawGameOver() {
    // Overlay oscuro
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, CONFIG.COURT_WIDTH, CONFIG.COURT_HEIGHT);

    const winner = paddleA.score >= CONFIG.POINTS_TO_WIN ? 1 : 2;
    const winnerColor = winner === 1 ? COLORS.PLAYER_A : COLORS.PLAYER_B;

    // Texto de victoria
    ctx.font = 'bold 48px "Courier New"';
    ctx.textAlign = 'center';

    // Sombra
    ctx.fillStyle = COLORS.TEXT_SHADOW;
    ctx.fillText(`PLAYER ${winner} WINS!`, CONFIG.COURT_WIDTH / 2 + 3, CONFIG.COURT_HEIGHT / 2 - 20 + 3);

    // Texto principal
    ctx.fillStyle = winnerColor;
    ctx.fillText(`PLAYER ${winner} WINS!`, CONFIG.COURT_WIDTH / 2, CONFIG.COURT_HEIGHT / 2 - 20);

    // Instrucción
    ctx.font = 'bold 20px "Courier New"';
    ctx.fillStyle = COLORS.TEXT;
    ctx.fillText('PRESS R TO PLAY AGAIN', CONFIG.COURT_WIDTH / 2, CONFIG.COURT_HEIGHT / 2 + 40);

    // Parpadeo del texto
    if (Math.floor(Date.now() / 500) % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillText('PRESS R TO PLAY AGAIN', CONFIG.COURT_WIDTH / 2, CONFIG.COURT_HEIGHT / 2 + 40);
    }
}

function draw() {
    drawCourt();
    drawGlass();

    drawPaddle(paddleA, COLORS.PLAYER_A, COLORS.PLAYER_A_DARK);
    drawPaddle(paddleB, COLORS.PLAYER_B, COLORS.PLAYER_B_DARK);

    drawChargeIndicator(paddleA, true);
    drawChargeIndicator(paddleB, false);

    drawBall();
    drawUI();

    if (gameOver) {
        drawGameOver();
    }
}

// ============================================
// GAME LOOP
// ============================================
function gameLoop() {
    if (!gameOver) {
        updatePaddles();
        handleServe();
        updateBall();
    } else {
        if (keys['r']) {
            paddleA.score = 0;
            paddleB.score = 0;
            document.getElementById('scoreA').textContent = '0';
            document.getElementById('scoreB').textContent = '0';
            ball.server = 'A';
            resetBall();
            gameOver = false;
        }
    }

    draw();
    requestAnimationFrame(gameLoop);
}

// Iniciar juego
resetBall();
gameLoop();
