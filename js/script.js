const gameContainer = document.getElementById('game-container');
const character = document.getElementById('character');
const welcomeScreen = document.getElementById('welcome-screen');
const startButton = document.getElementById('start-game-btn');

const words = {
    short: ['hp', 'web', 'xp', 'npc', 'gg', 'fps', 'afk', 'rpg', 'lol', 'dom', 'js', 'css', 'yo', 'tu', 'el', 'ok', 'ta', 'si', 'no', 'utu', 'sol', 'rol', 'bot', 'lan', 'map', 'inv', 'pc', 'ps', 'gol', 'top'],
    medium: ['emma', 'gaby', 'lucky', 'rempi', 'juan', 'combo', 'loot', 'nivel', 'skill', 'spawn', 'magia', 'html', 'game', 'play', 'items', 'boss', 'skins', 'pixel', 'juego', 'clan', 'pvp', 'mmo', 'team', 'arma', 'foro', 'gana', 'modo', 'click', 'taco', 'rato', 'redes', 'joker'],
    long: ['gonzalo', 'borba', 'damian', 'player', 'jugador', 'enemigo', 'consola', 'cartas', 'partida', 'ranking', 'diseño', 'mando', 'acciones', 'habilidad', 'batalla', 'jugar', 'esquivar', 'estrategia', 'victoria', 'secreto', 'monedas', 'girar', 'comando', 'campeon', 'puntos', 'zona', 'tiempo'],
    extraLong: ['gabriela', 'pajares', 'martinez'],
    gg: ["doom","cod","docker","servidor","ansible","php","casino","programacion","sistemas"],
    pajares: ["gantt","backlog","vision","cocinar","repo","pert","cpm","proyecto","ppt"],
};

let activeWords = [];
// Bucle del juego con requestAnimationFrame
let loopId = null;
let lastFrameTime = null;
let spawnTimer = 0; // ms acumulados desde la última palabra
const FRAME_MS = 1000 / 60; // moveSpeed está pensado en píxeles por cuadro a 60 fps

function gameLoop(now) {
    if (lastFrameTime === null) lastFrameTime = now;
    // Se limita el salto de tiempo por si el navegador estuvo frenado
    const dt = Math.min(now - lastFrameTime, 100);
    lastFrameTime = now;

    spawnTimer += dt;
    if (spawnTimer >= wordSpawnRate) {
        spawnTimer -= wordSpawnRate;
        spawnWord();
    }

    moveWords(dt);

    if (!isGameOver && !isPaused) {
        loopId = requestAnimationFrame(gameLoop);
    }
}

function startLoop() {
    stopLoop();
    lastFrameTime = null;
    loopId = requestAnimationFrame(gameLoop);
}

function stopLoop() {
    if (loopId !== null) cancelAnimationFrame(loopId);
    loopId = null;
}
let score = 0;
let wordSpawnRate = 3000;
let moveSpeed = 0.5;
let selectedCharacter;
let previousScore = 0;
let isGameOver = false;

// --- Estadísticas de la partida ---
const stats = {
    keys: 0,        // letras apretadas
    correct: 0,     // letras correctas
    words: 0,       // palabras completadas
    playedMs: 0,    // tiempo jugado (sin contar pausas)
    runningSince: null,
};

function resetStats() {
    stats.keys = 0;
    stats.correct = 0;
    stats.words = 0;
    stats.playedMs = 0;
    stats.runningSince = performance.now();
}

function stopClock() {
    if (stats.runningSince !== null) {
        stats.playedMs += performance.now() - stats.runningSince;
        stats.runningSince = null;
    }
}

function startClock() {
    stats.runningSince = performance.now();
}

// Palabras por minuto: por convención, 5 letras correctas = 1 palabra
function getStats() {
    const minutes = stats.playedMs / 60000;
    const wpm = minutes > 0 ? Math.round((stats.correct / 5) / minutes) : 0;
    const accuracy = stats.keys > 0 ? Math.round((stats.correct / stats.keys) * 100) : 100;
    return { wpm, accuracy, words: stats.words };
}

// --- Pausa ---
let isPaused = false;

function isPlaying() {
    return gameContainer.style.display === 'block' && !isGameOver;
}

function pauseGame() {
    if (!isPlaying() || isPaused) return;
    isPaused = true;
    stopClock();
    stopLoop();
    backgroundMusic.pause();

    const overlay = document.createElement('div');
    overlay.id = 'pause-overlay';
    overlay.innerHTML = `
        <h1>PAUSA</h1>
        <button id="resume-btn">Seguir</button>
        <p class="hint">o apretá Esc</p>
    `;
    gameContainer.appendChild(overlay);
    document.getElementById('resume-btn').addEventListener('click', resumeGame);
}

function resumeGame() {
    if (!isPaused) return;
    isPaused = false;
    startClock();
    document.getElementById('pause-overlay')?.remove();
    startLoop();
    startMusic();
    focusMobileInput();
}

function togglePause() {
    if (isPaused) resumeGame();
    else pauseGame();
}

// Si el jugador cambia de pestaña, el juego se pausa solo
document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
});

// --- Vidas ---
const MAX_LIVES = 3;
let lives = MAX_LIVES;

function updateLives() {
    let livesDisplay = document.getElementById('lives');
    if (!livesDisplay) {
        livesDisplay = document.createElement('div');
        livesDisplay.id = 'lives';
        gameContainer.appendChild(livesDisplay);
    }
    livesDisplay.innerHTML = '';
    for (let i = 0; i < MAX_LIVES; i++) {
        const heart = document.createElement('span');
        heart.className = i < lives ? 'heart' : 'heart lost';
        heart.textContent = '♥';
        livesDisplay.appendChild(heart);
    }
}

// Una palabra tocó al personaje: se pierde una vida y la palabra desaparece
function loseLife(word) {
    if (word === targetWord) targetWord = null;
    activeWords = activeWords.filter(w => w !== word);
    word.remove();
    lives--;
    updateLives();

    character.classList.remove('hit');
    void character.offsetWidth; // reinicia la animación
    character.classList.add('hit');

    playSound(death);
    if (lives <= 0) {
        endGame();
    }
}

// --- Récord (se guarda en el navegador) ---
const HIGH_SCORE_KEY = 'ggs-adventures-record';

function loadHighScore() {
    try {
        return parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10) || 0;
    } catch {
        return 0;
    }
}

function saveHighScore(value) {
    try {
        localStorage.setItem(HIGH_SCORE_KEY, String(value));
    } catch {
        // Si el navegador no deja guardar, el récord dura solo esta sesión
    }
}

let highScore = loadHighScore();

function updateHighScoreMenu() {
    document.getElementById('high-score-menu').textContent = `Récord: ${highScore}`;
}

// Reproduce un sonido desde el principio. Ignora el error si el navegador bloquea el audio.
function playSound(audio) {
    audio.currentTime = 0;
    audio.play().catch(() => {});
}

let backgroundMusic = new Audio('../mp3/music.mp3');
backgroundMusic.loop = true;
backgroundMusic.volume = 0.1;

let explosion = new Audio('../mp3/explosion.mp3');
explosion.volume = 0.3;

let specialSound = new Audio('../mp3/specialSound.mp3');
specialSound.volume = 0.3;

let meow = new Audio('../mp3/meow.mp3');
meow.volume = 0.3;

let levelUp = new Audio('../mp3/levelUp.mp3');
levelUp.volume = 0.3;

let click = new Audio('../mp3/click.mp3');
click.volume = 0.5;

let death = new Audio('../mp3/death.mp3');
death.volume = 0.1;

// --- Silenciar (se recuerda entre visitas) ---
const MUTE_KEY = 'ggs-adventures-muted';
const allSounds = [backgroundMusic, explosion, specialSound, meow, levelUp, click, death];
const muteButton = document.getElementById('mute-btn');

function setMuted(muted) {
    allSounds.forEach(sound => { sound.muted = muted; });
    muteButton.textContent = muted ? '🔇' : '🔊';
    muteButton.title = muted ? 'Activar sonido' : 'Silenciar';
    try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
        // sin almacenamiento: solo dura esta sesión
    }
}

function loadMuted() {
    try {
        return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
        return false;
    }
}

muteButton.addEventListener('click', (event) => {
    event.currentTarget.blur();
    setMuted(!backgroundMusic.muted);
});

setMuted(loadMuted());

const characterSelectionScreen = document.getElementById('character-selection-screen');
const characterOptions = document.getElementById('character-options');
const characterImg = document.getElementById('character-img');

function showCharacterSelectionScreen() {
    welcomeScreen.style.display = 'none';
    characterSelectionScreen.style.display = 'flex';
}

characterOptions.addEventListener('click', (event) => {
    const selectedOption = event.target.closest('.character-option');
    if (selectedOption) {
        selectedCharacter = selectedOption.dataset.character;
        characterImg.src = `../${selectedCharacter}/mini.png`;
        characterSelectionScreen.style.display = 'none';
        gameContainer.style.display = 'block';
        startGame();
    }
});

startButton.addEventListener('click', () => {
    showCharacterSelectionScreen();
});

document.getElementById('pause-btn').addEventListener('click', (event) => {
    event.currentTarget.blur(); // para que Enter/Espacio no vuelvan a apretar el botón
    togglePause();
});

function startMusic() {
    backgroundMusic.play().catch(() => {});
}

function stopMusic() {
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
}

function getWordsByDifficulty(selectedCharacter) {
    let wordsPool = [];

    if (score < 100) {
        wordsPool = [...words.short];
    } else if (score < 200) {
        wordsPool = [...words.short, ...words.medium];
    } else if (score < 300) {
        wordsPool = [...words.short, ...words.medium, ...words.long];
    } else {
        wordsPool = [...words.medium, ...words.long, ...words.extraLong];
    }

    if (selectedCharacter === "gg") {
        wordsPool = [...wordsPool, ...words.gg];
    } else if (selectedCharacter === "pajares") {
        wordsPool = [...wordsPool, ...words.pajares];
    }

    return wordsPool;
}


function adjustDifficulty() {
    moveSpeed = 1 + (score / 8000);

    wordSpawnRate = Math.max(1000, 3500 - Math.floor(score / 10) * 100);

}


function spawnWord() {
    const currentWords = getWordsByDifficulty(selectedCharacter);
    const wordText = currentWords[Math.floor(Math.random() * currentWords.length)];
    const wordDiv = document.createElement('div');
    wordDiv.textContent = wordText;
    wordDiv.className = 'word';

    // Posición en un borde al azar. Se deja margen para que las palabras largas no queden cortadas.
    const side = Math.floor(Math.random() * 4);
    if (side === 0) {
        wordDiv.style.top = '0';
        wordDiv.style.left = `${Math.random() * 75}%`;
    } else if (side === 1) {
        wordDiv.style.top = `${10 + Math.random() * 80}%`;
        wordDiv.style.right = '0';
    } else if (side === 2) {
        wordDiv.style.bottom = '0';
        wordDiv.style.left = `${Math.random() * 75}%`;
    } else {
        wordDiv.style.top = `${10 + Math.random() * 80}%`;
        wordDiv.style.left = '0';
    }

    wordDiv.dataset.text = wordText;
    wordDiv.dataset.progress = '0';
    wordDiv.dataset.x = 0;
    wordDiv.dataset.y = 0;
    gameContainer.appendChild(wordDiv);
    activeWords.push(wordDiv);
}

function moveWords(dt) {
    const step = moveSpeed * (dt / FRAME_MS);
    if (isGameOver) return;
    const charRect = character.getBoundingClientRect();

    // Se recorre una copia porque loseLife puede sacar palabras de la lista
    for (const word of [...activeWords]) {
        const wordRect = word.getBoundingClientRect();
        const dx = charRect.left + charRect.width / 2 - (wordRect.left + wordRect.width / 2);
        const dy = charRect.top + charRect.height / 2 - (wordRect.top + wordRect.height / 2);
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Si una palabra llega al personaje, se pierde una vida
        if (distance < 30) {
            loseLife(word);
            if (isGameOver) return;
            continue;
        }

        word.dataset.x = parseFloat(word.dataset.x) + (dx / distance) * step;
        word.dataset.y = parseFloat(word.dataset.y) + (dy / distance) * step;
        word.style.transform = `translate(${word.dataset.x}px, ${word.dataset.y}px)`;
    }
}

const SPECIAL_WORDS = ["damian", "juan", "pajares", "gg", "gonzalo", "martinez", "gabriela", "borba", "gaby"];
const KITTY_WORDS = ["lucky", "emma", "rempi"];

// Palabra que el jugador está escribiendo. Mientras haya una, solo esa avanza.
let targetWord = null;

function distanceToCharacter(word) {
    const charRect = character.getBoundingClientRect();
    const wordRect = word.getBoundingClientRect();
    const dx = charRect.left + charRect.width / 2 - (wordRect.left + wordRect.width / 2);
    const dy = charRect.top + charRect.height / 2 - (wordRect.top + wordRect.height / 2);
    return Math.sqrt(dx * dx + dy * dy);
}

// Pinta las letras ya escritas de la palabra
function renderWord(word) {
    const text = word.dataset.text;
    const progress = parseInt(word.dataset.progress, 10);
    let typeClass = '';
    if (SPECIAL_WORDS.includes(text)) typeClass = ' special';
    else if (KITTY_WORDS.includes(text)) typeClass = ' kitty';
    word.innerHTML = `<span class="illuminated${typeClass}">${text.substring(0, progress)}</span>${text.substring(progress)}`;
}

// Error de tipeo: la palabra objetivo tiembla
function markMistake() {
    if (!targetWord) return;
    targetWord.classList.remove('wrong');
    void targetWord.offsetWidth;
    targetWord.classList.add('wrong');
}

function completeWord(word) {
    const text = word.dataset.text;
    const wordPoints = 10 + text.length;

    if (SPECIAL_WORDS.includes(text)) {
        playSound(specialSound);
    } else if (KITTY_WORDS.includes(text)) {
        playSound(meow);
    } else {
        playSound(explosion);
    }

    // La palabra pasa a un contenedor fijo para la animación de explosión
    const wordRect = word.getBoundingClientRect();
    word.classList.remove('target');
    word.classList.add('explosion-effect');

    const wrapper = document.createElement('div');
    wrapper.classList.add('explosion-wrapper');
    wrapper.style.position = 'absolute';
    wrapper.style.left = `${wordRect.left + window.scrollX}px`;
    wrapper.style.top = `${wordRect.top + window.scrollY}px`;
    wrapper.appendChild(word);
    document.body.appendChild(wrapper);

    // Se saca de la lista enseguida: así no sigue moviéndose ni quita vidas
    activeWords = activeWords.filter(w => w !== word);
    targetWord = null;
    stats.words++;
    score += wordPoints;
    updateScore();

    if (score - previousScore >= 50) {
        playSound(levelUp);
        adjustDifficulty();
        previousScore = score;
    }

    // La explosión es solo visual: después de 500 ms se borra el elemento
    setTimeout(() => wrapper.remove(), 500);
}

function handleLetter(letter) {
    playSound(click);
    stats.keys++;

    // Sin palabra objetivo: se elige la más cercana al personaje que empiece con esa letra
    if (!targetWord) {
        const candidates = activeWords.filter(w => w.dataset.text[0] === letter);
        if (candidates.length === 0) return;
        targetWord = candidates.reduce((closest, w) =>
            distanceToCharacter(w) < distanceToCharacter(closest) ? w : closest);
        targetWord.classList.add('target');
    }

    const text = targetWord.dataset.text;
    const progress = parseInt(targetWord.dataset.progress, 10);

    if (text[progress] !== letter) {
        markMistake();
        return;
    }

    stats.correct++;
    targetWord.dataset.progress = progress + 1;
    renderWord(targetWord);

    if (progress + 1 === text.length) {
        completeWord(targetWord);
    }
}

// --- Celular: teclado del teléfono ---
const mobileInput = document.getElementById('mobile-input');
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

function focusMobileInput() {
    if (isTouchDevice && isPlaying() && !isPaused) {
        mobileInput.focus({ preventScroll: true });
    }
}

// Cada letra nueva que entra al campo invisible se procesa como una tecla.
// En iPhone llega letra por letra, pero en Android (Gboard, Samsung) el teclado
// "compone" la palabra y reescribe el campo entero en cada tecla, aunque lo vaciemos.
// Por eso se compara con el valor anterior y solo se toman las letras agregadas,
// y el campo se vacía recién cuando el teclado termina de componer.
let lastMobileValue = '';
let isComposing = false;

function resetMobileInput() {
    mobileInput.value = '';
    lastMobileValue = '';
}

mobileInput.addEventListener('compositionstart', () => {
    isComposing = true;
});

mobileInput.addEventListener('compositionend', () => {
    isComposing = false;
    // Se espera a que llegue el último 'input' de la composición antes de vaciar
    setTimeout(() => {
        if (!isComposing) resetMobileInput();
    }, 0);
});

mobileInput.addEventListener('input', () => {
    const value = mobileInput.value;

    // Letras nuevas: lo que sigue después de la parte que no cambió
    let common = 0;
    while (common < value.length && common < lastMobileValue.length && value[common] === lastMobileValue[common]) {
        common++;
    }
    const added = value.length > lastMobileValue.length ? value.slice(common) : '';
    lastMobileValue = value;

    // Sin composición (iPhone, teclados simples) se vacía enseguida
    if (!isComposing) resetMobileInput();

    if (!isPlaying() || isPaused) return;
    for (const ch of added.toLowerCase()) {
        if (ch !== ' ') handleLetter(ch);
    }
});

// Tocar la zona de juego vuelve a abrir el teclado
gameContainer.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    focusMobileInput();
});

// Ajusta el alto al espacio visible cuando el teclado del celular está abierto
function fitToViewport() {
    const height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty('--app-height', `${height}px`);
    window.scrollTo(0, 0);
}

if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitToViewport);
}

// Si el navegador igual intenta desplazar la página (algunos Android), se vuelve arriba
window.addEventListener('scroll', () => {
    if (isTouchDevice && window.scrollY !== 0) window.scrollTo(0, 0);
});
window.addEventListener('resize', fitToViewport);
fitToViewport();

if (isTouchDevice) {
    document.body.classList.add('touch');
}

document.addEventListener('keydown', (event) => {
    // Lo que se escribe en el campo del celular lo maneja el evento 'input'
    if (event.target === mobileInput && event.key !== 'Escape') return;
    if (event.key === 'Escape') {
        togglePause();
        return;
    }
    // Solo se escribe durante la partida (no en los menús, la pausa ni el game over)
    if (!isPlaying() || isPaused) return;
    if (event.key.length !== 1 || event.key === ' ') return; // ignora Shift, flechas, etc.
    handleLetter(event.key.toLowerCase());
});

function updateScore() {
    let scoreDisplay = document.getElementById('score');
    if (!scoreDisplay) {
        scoreDisplay = document.createElement('div');
        scoreDisplay.id = 'score';
        scoreDisplay.textContent = `${score}`;
        scoreDisplay.style.position = 'absolute';
        scoreDisplay.style.top = '20px';
        scoreDisplay.style.left = '20px';
        scoreDisplay.style.padding = '5px';
        scoreDisplay.style.color = 'white';
        scoreDisplay.style.fontFamily = 'Pixemon, sans-serif';
        scoreDisplay.style.fontSize = '24px';
        gameContainer.appendChild(scoreDisplay);
    } else {
        scoreDisplay.textContent = `${score}`;
    }
}

function endGame() {
    if (isGameOver) return;
    isGameOver = true;
    targetWord = null;
    gameContainer.classList.add('ended');
    stopClock();
    stopLoop();
    const { wpm, accuracy, words: wordsDone } = getStats();
    activeWords.forEach(word => word.remove());
    activeWords = [];

    const isNewRecord = score > highScore;
    if (isNewRecord) {
        highScore = score;
        saveHighScore(highScore);
    }

    const overlay = document.createElement('div');
    overlay.id = 'game-over';
    overlay.innerHTML = `
        <h1>GAME OVER</h1>
        <p>Puntuación final: ${score}</p>
        ${isNewRecord
            ? '<p class="new-record">Nuevo récord</p>'
            : `<p class="record">Récord: ${highScore}</p>`}
        <div class="stats">
            <div><span>${wpm}</span>PPM</div>
            <div><span>${accuracy}%</span>Precisión</div>
            <div><span>${wordsDone}</span>Palabras</div>
        </div>
        <button id="restart-btn">Jugar de nuevo</button>
        <button id="main-menu-btn">Volver al menú principal</button>
    `;
    gameContainer.appendChild(overlay);

    stopMusic();

    document.getElementById('restart-btn').addEventListener('click', () => {
        resetGame();
    });

    document.getElementById('main-menu-btn').addEventListener('click', () => {
        resetGame(true);
        showWelcomeScreen();
    });
}

function resetGame(toWelcomeScreen = false) {
    score = 0;
    previousScore = 0;
    isGameOver = false;
    lives = MAX_LIVES;
    targetWord = null;
    gameContainer.classList.remove('ended');
    isPaused = false;
    document.getElementById('pause-overlay')?.remove();
    resetStats();
    updateScore();
    updateLives();

    wordSpawnRate = 3000;
    moveSpeed = 0.5;
    stopLoop();


    activeWords.forEach(word => word.remove());
    activeWords = [];

    const gameOverMessage = document.getElementById('game-over');
    if (gameOverMessage) {
        gameOverMessage.remove();
    }

    if (!toWelcomeScreen) {
        spawnTimer = 0;
        startLoop();
        focusMobileInput();

        stopMusic();
        startMusic();
    }
}

function startGame() {
    isGameOver = false;
    resetStats();
    lives = MAX_LIVES;
    updateLives();
    startMusic();
    welcomeScreen.style.display = 'none';
    gameContainer.style.display = 'block';

    spawnTimer = 0;
    startLoop();
    focusMobileInput();
}

function showWelcomeScreen() {
    updateHighScoreMenu();
    welcomeScreen.style.display = 'flex';
    gameContainer.style.display = 'none';
    stopMusic();
}

showWelcomeScreen();