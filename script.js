// KRATOS NEBULA: Advanced 2D Canvas Shooter
// تنفيذ الرسوميات والفيزياء بالكامل في JavaScript

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('scoreDisplay');
const healthDisplay = document.getElementById('healthDisplay');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreDisplay = document.getElementById('finalScore');
const finalRestartBtn = document.getElementById('finalRestartBtn');

// إعداد حجم اللوحة ليتناسب مع الهاتف
function setCanvasSize() {
    canvas.width = 380; // عرض ثابت مناسب للهاتف
    canvas.height = 600; // ارتفاع ثابت
}
setCanvasSize();

// ----------------------------------------------------
// 1. كائن اللاعب (السفينة الفضائية)
// ----------------------------------------------------
class Player {
    constructor() {
        this.x = canvas.width / 2;
        this.y = canvas.height - 50;
        this.radius = 10;
        this.health = 100;
        this.score = 0;
        this.color = '#fff';
        this.velocity = { x: 0, y: 0 };
        this.speed = 0.5;
        this.friction = 0.98;
    }

    draw() {
        // رسم السفينة بتفاصيل بصرية ثلاثية خفيفة
        ctx.save();
        ctx.beginPath();
        // شكل مثلثي للسفينة
        ctx.moveTo(this.x, this.y - this.radius * 2); 
        ctx.lineTo(this.x - this.radius, this.y + this.radius);
        ctx.lineTo(this.x + this.radius, this.y + this.radius);
        ctx.closePath();
        
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.fill();

        // رسم محرك صغير (Engine glow)
        ctx.fillStyle = '#ff6600'; // لون نار المحرك
        ctx.fillRect(this.x - 5, this.y + this.radius, 10, 5);
        ctx.restore();
    }

    update() {
        // تطبيق الاحتكاك (تباطؤ الحركة عندما لا يكون هناك إدخال)
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;

        // تطبيق السرعة
        this.x += this.velocity.x;
        this.y += this.velocity.y;

        // منع خروج السفينة من الحدود
        if (this.x - this.radius < 0) this.x = this.radius;
        if (this.x + this.radius > canvas.width) this.x = canvas.width - this.radius;
        if (this.y - this.radius < 0) this.y = this.radius;
        if (this.y + this.radius > canvas.height) this.y = canvas.height - this.radius;

        this.draw();
        
        // تحديث HUD
        scoreDisplay.textContent = this.score;
        healthDisplay.textContent = `${Math.max(0, this.health)}%`;
        healthDisplay.style.color = this.health > 50 ? '#00ff41' : (this.health > 20 ? '#ffcc00' : '#ff004c');
    }
}

// ----------------------------------------------------
// 2. كائن الطلقات النارية (Projectiles)
// ----------------------------------------------------
class Projectile {
    constructor(x, y, velocity) {
        this.x = x;
        this.y = y;
        this.radius = 2;
        this.color = '#00ffff'; // ليزر أزرق نيون
        this.velocity = velocity;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 8;
        ctx.fill();
    }

    update() {
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.draw();
    }
}

// ----------------------------------------------------
// 3. كائن الأعداء (Asteroids/Enemies)
// ----------------------------------------------------
class Enemy {
    constructor(x, y, radius, velocity) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = '#ff004c'; // لون العدو (أحمر نيون)
        this.velocity = velocity;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.fill();
    }

    update() {
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.draw();
    }
}

// ----------------------------------------------------
// 4. متغيرات اللعبة والحالة
// ----------------------------------------------------
let player;
let projectiles = [];
let enemies = [];
let animationId;
let gameIsOver = false;

// ----------------------------------------------------
// 5. دالة التهيئة وبدء اللعبة
// ----------------------------------------------------
function initGame() {
    player = new Player();
    projectiles = [];
    enemies = [];
    gameIsOver = false;
    gameOverScreen.classList.add('hidden');
    player.health = 100;
    player.score = 0;
    scoreDisplay.textContent = 0;
    
    // إزالة أي فواصل زمنية سابقة وإعادة بدء spawnEnemies
    clearInterval(enemySpawnInterval); 
    enemySpawnInterval = setInterval(spawnEnemies, 1500);

    // بدء حلقة اللعبة
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    animateGame();
}

// ----------------------------------------------------
// 6. دالة توليد الأعداء (Enemy Spawner)
// ----------------------------------------------------
let enemySpawnInterval;

function spawnEnemies() {
    const radius = Math.random() * (20 - 5) + 5; // حجم عشوائي
    const x = Math.random() * (canvas.width - radius * 2) + radius; // موقع عشوائي في الأعلى
    const y = 0 - radius;
    
    // اتجاه نحو اللاعب أو بشكل مستقيم للأسفل
    const angle = Math.PI / 2 + (Math.random() - 0.5) * 0.3; // اتجاه نحو الأسفل مع انحراف بسيط
    const speed = Math.random() * (1 - 0.5) + 0.5;

    const velocity = {
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed
    };

    enemies.push(new Enemy(x, y, radius, velocity));
}

// ----------------------------------------------------
// 7. حلقة اللعبة الرئيسية (Animation Loop)
// ----------------------------------------------------
function animateGame() {
    animationId = requestAnimationFrame(animateGame);
    
    // مسح الشاشة باللون الأسود الداكن (مع إضافة شفافية لتحقيق تأثير التلاشي البصري للأثر)
    ctx.fillStyle = 'rgba(13, 15, 26, 0.4)'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    player.update();

    // تحديث الطلقات النارية
    projectiles.forEach((projectile, pIndex) => {
        projectile.update();
        
        // إزالة الطلقات التي تخرج من الشاشة
        if (projectile.y + projectile.radius < 0) {
            projectiles.splice(pIndex, 1);
        }
    });

    // تحديث الأعداء
    enemies.forEach((enemy, eIndex) => {
        enemy.update();

        // 7.1. فحص اصطدام اللاعب بالعدو
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        if (distToPlayer - enemy.radius - player.radius < 1) {
            // اصطدام! إنهاء اللعبة
            player.health -= 25; // فقدان جزء من الصحة
            enemies.splice(eIndex, 1); // إزالة العدو المصطدم
            if (player.health <= 0) {
                 gameIsOver = true;
            }
        }
        
        // 7.2. فحص اصطدام الطلقات بالعدو
        projectiles.forEach((projectile, pIndex) => {
            const distToEnemy = Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y);

            if (distToEnemy - enemy.radius - projectile.radius < 1) {
                // اصطدام الطلقة بالعدو!
                
                // إضافة نقاط
                player.score += 10;
                
                // إزالة الطلقة
                projectiles.splice(pIndex, 1); 
                
                // تقليل حجم العدو أو إزالته بالكامل
                if (enemy.radius - 10 > 5) {
                    enemy.radius -= 10;
                } else {
                    enemies.splice(eIndex, 1);
                }
            }
        });
        
        // إزالة الأعداء التي تخرج من أسفل الشاشة
        if (enemy.y - enemy.radius > canvas.height) {
            enemies.splice(eIndex, 1);
            player.health -= 10; // خسارة نقاط صحة لخروج العدو
        }
    });
    
    // 7.3. إنهاء اللعبة عند فقدان الصحة
    if (gameIsOver) {
        cancelAnimationFrame(animationId);
        clearInterval(enemySpawnInterval);
        finalScoreDisplay.textContent = player.score;
        gameOverScreen.classList.remove('hidden');
    }
}

// ----------------------------------------------------
// 8. التحكم (Handling Input) - مناسب للموبايل والكمبيوتر
// ----------------------------------------------------
const keys = {
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    Space: false
};

// استخدام دوال التحكم بالحركة
function handleMovement() {
    if (keys.ArrowUp) player.velocity.y -= player.speed;
    if (keys.ArrowDown) player.velocity.y += player.speed;
    if (keys.ArrowLeft) player.velocity.x -= player.speed;
    if (keys.ArrowRight) player.velocity.x += player.speed;
}

// استخدام دالة الحركة في الحلقة الرئيسية (أُضيفت في animateGame)

// مستمعو الأحداث للوحة المفاتيح (للتجربة على الكمبيوتر)
window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = true;
        handleMovement(); // تحديث الحركة مباشرة
    }
    // إطلاق النار عند الضغط على Space
    if (e.code === 'Space') {
        projectiles.push(new Projectile(player.x, player.y - player.radius, { x: 0, y: -5 }));
    }
});

window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.code)) {
        keys[e.code] = false;
    }
});

// إضافة التحكم باللمس (Touch Controls) للهاتف
canvas.addEventListener('touchmove', (e) => {
    e.preventDefault(); // منع التمرير الافتراضي
    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;
    const touchY = e.touches[0].clientY - rect.top;

    // تحريك السفينة مباشرة إلى موقع اللمس في حدود معينة
    player.x = touchX;
    
    // تحديد مساحة حركة عمودية محدودة للجهاز
    if (touchY > canvas.height - 100 && touchY < canvas.height - 20) {
        player.y = touchY;
    }
});

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    // إطلاق النار عند النقر السريع (أو عند لمس الجزء العلوي)
    const touchY = e.touches[0].clientY - canvas.getBoundingClientRect().top;
    if (touchY < canvas.height / 2) {
        projectiles.push(new Projectile(player.x, player.y - player.radius, { x: 0, y: -5 }));
    }
});

// 9. زر إعادة التشغيل
finalRestartBtn.addEventListener('click', initGame);

// بدء اللعبة
initGame();
