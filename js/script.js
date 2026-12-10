/**
 * Kartu Ulang Tahun — surat di atas meja (versi HTML, CSS, JavaScript saja)
 *
 * - GSAP + ScrollTrigger + SplitText : membuka amplop, tulisan yang "ditulis" baris demi baris,
 *                                      foto yang diletakkan satu per satu saat scroll
 * - Motion                           : respons sentuhan yang lembut (hover & tekan)
 * - Lenis                            : smooth scroll, digerakkan oleh ticker GSAP agar sinkron
 *
 * Library-nya dimuat lewat <script> di index.html (folder js/lib/), jadi tersedia sebagai
 * variabel global: gsap, ScrollTrigger, SplitText, Lenis, dan Motion.
 */
const { animate, hover, press } = Motion;

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const html = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const SOFT = { type: 'spring', stiffness: 260, damping: 26 };

// Kemiringan asli tiap foto (diatur lewat --r di HTML). GSAP mengambil alih properti "rotate"
// dari CSS saat menganimasikan, jadi animasi harus berakhir di kemiringan ini, bukan di 0.
const baseRotation = (el) => parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;

// Font dimuat dulu supaya SplitText membagi baris tulisan tangan dengan tepat.
const FONTS = ['1em "Nanum Pen Script"', '400 1em "IBM Plex Mono"', '500 1em "IBM Plex Mono"'];
const fontsReady = Promise.all(FONTS.map((font) => document.fonts.load(font).catch(() => null))).then(() => document.fonts.ready);

/* --------------------------------------------------------------------------
 * Smooth scroll: Lenis digerakkan oleh ticker GSAP supaya ScrollTrigger
 * selalu membaca posisi scroll yang sama dengan yang terlihat di layar.
 * ------------------------------------------------------------------------ */
// Selalu mulai dari atas. Saat halaman di-refresh, browser biasanya mengembalikan posisi
// scroll terakhir (misalnya masih di kue). ScrollTrigger ikut mengatur history.scrollRestoration
// dan akan mengembalikannya ke "auto", jadi aturannya harus lewat ScrollTrigger juga.
ScrollTrigger.clearScrollMemory('manual');
window.scrollTo(0, 0);

const lenis = reduceMotion ? null : new Lenis({ lerp: 0.09 });

if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
}

function lockScroll() {
    html.classList.add('is-locked');
    lenis?.stop();
}

function unlockScroll() {
    html.classList.remove('is-locked');
    lenis?.start();
}

function scrollToTop() {
    if (lenis) lenis.scrollTo(0, { duration: 2, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

/* --------------------------------------------------------------------------
 * Musik latar (opsional, lihat bagian "Musik latar" di index.html)
 * ------------------------------------------------------------------------ */
const audio = $('#bgm');
const musicBtn = $('#music-btn');

function setPlaying(playing) {
    if (!musicBtn) return;
    musicBtn.setAttribute('aria-pressed', String(playing));
    musicBtn.textContent = playing ? 'musik: nyala' : 'musik: mati';
}

function startMusic() {
    if (!audio) return;
    audio.volume = 0;
    audio
        .play()
        .then(() => {
            setPlaying(true);
            gsap.to(audio, { volume: 0.6, duration: 3, ease: 'sine.inOut' });
        })
        .catch(() => setPlaying(false));
}

function showMusicButton() {
    if (!musicBtn) return;
    musicBtn.hidden = false;
    gsap.fromTo(musicBtn, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' });
}

musicBtn?.addEventListener('click', () => {
    if (audio.paused) {
        audio.play();
        setPlaying(true);
    } else {
        audio.pause();
        setPlaying(false);
    }
});

/* --------------------------------------------------------------------------
 * 1. Amplop
 * ------------------------------------------------------------------------ */
let introTweens = [];

function initIntro() {
    const envelope = $('#envelope');

    animate('.intro-stage', { opacity: [0, 1], y: [24, 0] }, { duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 });

    // Tanpa tulisan "ketuk": sesekali amplop sedikit bergeser, seperti mengajak disentuh
    const nudge = gsap.timeline({ repeat: -1, repeatDelay: 4.5, delay: 2.6, paused: reduceMotion });
    nudge.to('.env-float', { keyframes: { rotation: [0, -2, 1.6, -0.8, 0], y: [0, -5, 0, -2, 0], ease: 'none' }, duration: 1, ease: 'power1.inOut' });

    // Lampu tumblr berkelip pelan, tiap bohlam dengan iramanya sendiri
    if (!reduceMotion) {
        introTweens = $$('.bulb-glow').map((glow) =>
            gsap.fromTo(
                glow,
                { opacity: gsap.utils.random(0.55, 1) },
                { opacity: 'random(0.25, 0.75)', duration: 'random(0.9, 2.2)', ease: 'sine.inOut', repeat: -1, yoyo: true, repeatRefresh: true, delay: gsap.utils.random(0, 1.5) },
            ),
        );
    }

    // Di laptop, amplop sedikit miring mengikuti kursor; benda di meja & lampu ikut bergeser
    // sedikit ke arah berlawanan, jadi terasa ada kedalaman.
    let stopTilt = () => {};
    if (finePointer && !reduceMotion) {
        const tilt = $('.env-tilt');
        gsap.set(tilt, { transformPerspective: 1200 });
        const toRotateX = gsap.quickTo(tilt, 'rotationX', { duration: 1.2, ease: 'power3' });
        const toRotateY = gsap.quickTo(tilt, 'rotationY', { duration: 1.2, ease: 'power3' });
        const toStillX = gsap.quickTo('.still', 'x', { duration: 1.4, ease: 'power3' });
        const toStillY = gsap.quickTo('.still', 'y', { duration: 1.4, ease: 'power3' });
        const toLightsX = gsap.quickTo('.lights', 'x', { duration: 1.6, ease: 'power3' });
        const onMove = (event) => {
            const nx = event.clientX / innerWidth - 0.5;
            const ny = event.clientY / innerHeight - 0.5;
            toRotateY(nx * 10);
            toRotateX(-ny * 7);
            toStillX(-nx * 16);
            toStillY(-ny * 10);
            toLightsX(-nx * 10);
        };
        addEventListener('pointermove', onMove, { passive: true });
        stopTilt = () => removeEventListener('pointermove', onMove);
    }

    // Terangkat sedikit saat disorot, tertekan sedikit saat disentuh (Motion spring)
    const stopHover = hover(envelope, () => {
        animate(envelope, { y: -6 }, SOFT);
        return () => animate(envelope, { y: 0 }, SOFT);
    });
    const stopPress = press(envelope, () => {
        animate(envelope, { y: 2 }, SOFT);
        return () => animate(envelope, { y: 0 }, SOFT);
    });

    envelope.addEventListener(
        'click',
        () => {
            nudge.kill();
            stopHover();
            stopPress();
            stopTilt();
            startMusic();
            openEnvelope();
        },
        { once: true },
    );
}

// Saat segel terlepas, hati-hati kecil mengembang keluar lalu melayang naik
function floatHearts() {
    if (reduceMotion) return;
    const holder = $('.seal-sparks');
    const size = holder.offsetWidth;
    const colors = ['#e46a7a', '#f2b84b', '#f6c9c4', '#cf4b57'];

    const count = 10;
    for (let i = 0; i < count; i++) {
        const spark = document.createElement('i');
        spark.className = 'spark';
        spark.style.color = colors[i % colors.length];
        spark.innerHTML = '<svg viewBox="0 0 100 100"><use href="#heart-shape"/></svg>';
        holder.append(spark);

        // Menyebar ke kiri-kanan, condong ke atas, lalu ikut melayang naik bersama segel
        // Urutan sudut diacak sedikit supaya hati yang bersebelahan tidak bertumpuk
        const angle = gsap.utils.mapRange(0, count - 1, -165, -15, i) + gsap.utils.random(-6, 6);
        const reach = size * (i % 2 ? gsap.utils.random(0.5, 0.8) : gsap.utils.random(0.95, 1.3));
        const x = Math.cos((angle * Math.PI) / 180) * reach;
        const y = Math.sin((angle * Math.PI) / 180) * reach;

        gsap.set(spark, { xPercent: -50, yPercent: -50, scale: 0.2, autoAlpha: 0, rotation: gsap.utils.random(-25, 25) });
        gsap.timeline({ delay: (i % 4) * 0.05, onComplete: () => spark.remove() })
            .to(spark, { x, y, scale: gsap.utils.random(0.7, 1.15), autoAlpha: 1, duration: 0.45, ease: 'power2.out' })
            .to(spark, { y: `-=${size * gsap.utils.random(3, 4.2)}`, x: `+=${gsap.utils.random(-16, 16)}`, duration: 1.1, ease: 'power1.in' }, '>-0.05')
            .to(spark, { autoAlpha: 0, duration: 0.5 }, '<0.55');
    }
}

function openEnvelope() {
    const envelope = $('#envelope');
    const letter = $('.env-letter');
    const flap = $('.env-flap');

    animate(envelope, { y: 0 }, SOFT);

    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    if (reduceMotion) tl.timeScale(2.5);

    tl.addLabel('beat', 0.15)
        .addLabel('lift', 0.8)
        .addLabel('flap', 1.05)
        .addLabel('letter', 1.7)
        .addLabel('leave', 2.6)

        .to('.env-float', { y: 0, rotation: 0, duration: 0.4 }, 0)
        .to('.env-tilt', { rotationX: 0, rotationY: 0, duration: 0.5 }, 0)

        // Segel berdetak dua kali (dug-dug), masing-masing dengan denyut cahaya hangat
        .to('.seal', { scale: 1.14, duration: 0.12, ease: 'power2.out' }, 'beat')
        .to('.seal', { scale: 1, duration: 0.18, ease: 'power2.in' }, '>')
        .to('.seal', { scale: 1.1, duration: 0.12, ease: 'power2.out' }, '>0.04')
        .to('.seal', { scale: 1, duration: 0.2, ease: 'power2.in' }, '>')
        .fromTo('.seal-glow', { scale: 0.6, opacity: 0.9 }, { scale: 1.5, opacity: 0, duration: 0.55, ease: 'power2.out' }, 'beat')
        .fromTo('.seal-glow', { scale: 0.6, opacity: 0.75 }, { scale: 1.6, opacity: 0, duration: 0.6, ease: 'power2.out' }, 'beat+=0.34')

        // Lalu terlepas utuh dari amplop dan melayang tinggi ke atas (bergoyang pelan, seperti balon)
        // bersama hati-hati kecil
        .to('.seal', { yPercent: -14, scale: 1.1, rotation: -6, duration: 0.3, ease: 'power2.out' }, 'lift')
        .add(floatHearts, 'lift')
        .to('.seal', { yPercent: -430, scale: 0.8, duration: 1.2, ease: 'power1.inOut' }, 'lift+=0.22')
        .to('.seal', { keyframes: { xPercent: [0, 14, -8, 4], rotation: [-6, 7, -4, 3], ease: 'sine.inOut' }, duration: 1.2 }, 'lift+=0.22')
        .to('.seal', { autoAlpha: 0, duration: 0.45, ease: 'power1.in' }, 'lift+=0.97')

        // Tutup amplop terbuka; di tengah putaran pindah ke belakang surat
        .to(flap, { rotationX: 180, duration: 0.85 }, 'flap')
        .set(flap, { zIndex: 2 }, 'flap+=0.42')

        // Surat ditarik keluar
        .to(letter, { yPercent: -56, duration: 0.95, ease: 'power3.out' }, 'letter')

        .add(revealPage, 'leave');
}

// Meja gelap memudar, memperlihatkan surat di atas meja terang
function revealPage() {
    // Jaga-jaga: surat selalu dimulai dari paling atas, apa pun posisi scroll sebelumnya
    lenis?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    gsap.set('#page', { visibility: 'visible' });

    gsap.timeline()
        .to('.intro-stage', { y: -40, duration: 0.9, ease: 'power2.in' }, 0)
        .to('#intro', {
            autoAlpha: 0,
            duration: 0.8,
            ease: 'power2.inOut',
            onComplete() {
                introTweens.forEach((t) => t.kill());
                $('#intro').remove();
                unlockScroll();
                showMusicButton();
            },
        }, 0.1)
        .add(sheetIn, 0.35);
}

/* --------------------------------------------------------------------------
 * 2. Surat
 * ------------------------------------------------------------------------ */
// Disembunyikan dulu (tanpa digeser), supaya posisi trigger scroll nanti diukur dari posisi aslinya.
function setPageStart() {
    gsap.set('.sheet', { autoAlpha: 0 });
    if (reduceMotion) return;
    gsap.set('[data-write]', { autoAlpha: 0 });
    gsap.set(['.doodle path', '.scribble path', '.margin-doodle path'], { strokeDashoffset: 1 });
    // Ujung garis yang bulat tetap tampak sebagai titik walau panjangnya 0, jadi disembunyikan penuh dulu
    gsap.set(['.doodle', '.scribble', '.margin-doodle'], { autoAlpha: 0 });
    // Hiasan ucapan (topi pesta, confetti, balon)
    gsap.set(['.party path', '.cheer path'], { strokeDashoffset: 1 });
    gsap.set(['.party', '.cheer svg'], { autoAlpha: 0 });
}

function sheetIn() {
    const tl = gsap.timeline();
    tl.fromTo('.sheet', { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out' }, 0)
        .fromTo(
            '.print--letter',
            { autoAlpha: 0, y: -24, rotation: (i, el) => baseRotation(el) + 10 },
            { autoAlpha: 1, y: 0, rotation: (i, el) => baseRotation(el), duration: 0.9, ease: 'power3.out' },
            0.5,
        )
        .call(() => fontsReady.then(startPageAnimations), null, 0.85);

    if (reduceMotion) tl.progress(1);
}

function startPageAnimations() {
    initWriting();
    initScrollScenes();
    initBouquet();
    initInteractions();
}

/* --------------------------------------------------------------------------
 * 3. Tulisan tangan yang "ditulis" baris demi baris
 *    Setiap bagian menunggu giliran, jadi tulisan muncul berurutan seperti
 *    sedang ditulis, bukan muncul semua sekaligus. Kalau pembaca scroll cepat,
 *    penulisannya ikut dipercepat.
 * ------------------------------------------------------------------------ */
const HIDDEN = 'inset(-30% 100% -30% 0%)';
const SHOWN = 'inset(-30% 0% -30% 0%)';
const queue = [];
let current = null;

function enqueue(anim) {
    queue.push(anim);
    if (current) current.timeScale(1 + queue.length * 0.75);
    else writeNext();
}

function writeNext() {
    current = queue.shift() ?? null;
    if (!current) return;
    current.timeScale(1 + queue.length * 0.75).play().then(writeNext);
}

function writeAnimation(el) {
    const split = SplitText.create(el, { type: 'lines' });
    // Disembunyikan penuh (bukan hanya dipotong), supaya tidak ada sisa tinta yang bocor
    gsap.set(split.lines, { clipPath: HIDDEN, autoAlpha: 0 });
    gsap.set(el, { autoAlpha: 1 });

    // Setelah selesai ditulis, teks dikembalikan seperti semula (tetap rapi kalau layar diputar)
    const tl = gsap.timeline({ paused: true, onComplete: () => split.revert() });
    split.lines.forEach((line, i) => {
        const duration = gsap.utils.clamp(0.16, 0.75, line.textContent.length * 0.017);
        // Baris pertama tepat di 0 (posisi negatif membuat GSAP langsung menggambar sedikit baris ini)
        tl.set(line, { autoAlpha: 1 }, i ? '>-0.03' : 0).to(line, { clipPath: SHOWN, duration, ease: 'power1.inOut' }, '<');
    });
    return tl;
}

function drawAnimation(svg) {
    const paths = $$('path', svg);
    const big = svg.classList.contains('doodle');
    const small = svg.classList.contains('margin-doodle');
    return gsap
        .timeline({ paused: true })
        .set(svg, { autoAlpha: 1 })
        .to(paths, {
            strokeDashoffset: 0,
            duration: big ? 0.9 : small ? 0.35 : 0.45,
            stagger: small ? 0.12 : 0.2,
            ease: 'power1.inOut',
        });
}

// Stabilo digoreskan setelah paragrafnya selesai ditulis. Paragraf dikembalikan ke HTML
// aslinya setelah ditulis, jadi elemen stabilonya baru dicari saat animasi ini diputar.
function highlightAnimation(paragraph) {
    return gsap
        .timeline({ paused: true })
        .call(() => gsap.to(paragraph.querySelector('.hl'), { '--hl': '100%', duration: 0.55, ease: 'power2.inOut' }))
        .to({}, { duration: 0.55 });
}

// Setelah stabilo: topi pesta, confetti pulpen, lalu balon kecil di ujung ucapan digambar satu per satu.
// Balonnya ada di dalam paragraf (yang HTML-nya dikembalikan setelah ditulis), jadi dicari saat diputar.
function partyAnimation(paragraph) {
    const para = paragraph.closest('.para');
    return gsap
        .timeline({ paused: true })
        .call(() => {
            const svgs = [...para.querySelectorAll('.party'), paragraph.querySelector('.cheer svg')].filter(Boolean);
            gsap.set(svgs, { autoAlpha: 1 });
            gsap.to(svgs.flatMap((svg) => $$('path', svg)), { strokeDashoffset: 0, duration: 0.3, stagger: 0.07, ease: 'power1.inOut' });
        })
        .to({}, { duration: 1.1 });
}

// Memecah teks menjadi baris itu pekerjaan berat. Dikerjakan lebih awal, selagi amplop
// masih tampil, supaya tidak membuat animasi tersendat saat surat muncul.
let writeItems = [];

function prepareWriting() {
    if (reduceMotion) return;

    // Urut sesuai posisi di halaman: paragraf (+ stabilo), coretan di pinggir, hati kecil
    // setelah tanda tangan, dan coretan di bawah judul foto.
    writeItems = $$('[data-write], .margin-doodle, .doodle, .scribble').flatMap((el) => {
        if (!el.matches('[data-write]')) return [{ el, anim: drawAnimation(el) }];
        const items = [{ el, anim: writeAnimation(el) }];
        if (el.hasAttribute('data-highlight')) {
            items.push({ el, anim: highlightAnimation(el) }, { el, anim: partyAnimation(el) });
        }
        return items;
    });
}

function initWriting() {
    writeItems.forEach(({ el, anim }) => {
        ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => enqueue(anim) });
    });
}

/* --------------------------------------------------------------------------
 * 4. Foto, catatan, dan kartu muncul saat di-scroll
 * ------------------------------------------------------------------------ */
function initScrollScenes() {
    if (reduceMotion) return;

    // Foto diletakkan satu per satu di meja
    gsap.set('.pile .print', { autoAlpha: 0 });
    ScrollTrigger.batch('.pile .print', {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
            gsap.fromTo(
                batch,
                { autoAlpha: 0, y: -28, rotation: (i, el) => baseRotation(el) + (i % 2 ? 7 : -7) },
                { autoAlpha: 1, y: 0, rotation: (i, el) => baseRotation(el), duration: 0.9, ease: 'power3.out', stagger: 0.12 },
            ),
    });

    // Catatan kecil (kalau bagiannya masih ada di index.html)
    if ($('.note-wrap')) {
        gsap.from('.note-wrap', {
            autoAlpha: 0,
            y: 30,
            rotation: -4,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: { trigger: '.spot--note', start: 'top 80%' },
        });
    }

    gsap.from('.card', {
        autoAlpha: 0,
        y: 30,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.spot--ending', start: 'top 80%' },
    });
}

/* --------------------------------------------------------------------------
 * 5. Buket bunga: minigame "susun buket", lalu ikat pitanya
 *    Ketuk bunga di bawah kartu (atau geser ke buketnya) sampai 7 tangkai.
 *    Bunga yang sudah masuk bisa diketuk lagi untuk dilepas. Kaktus selalu
 *    ditolak. Setelah penuh, ketuk pitanya untuk mengikat buketnya.
 * ------------------------------------------------------------------------ */
const SVG_NS = 'http://www.w3.org/2000/svg';
const KNOT = { x: 120, y: 210 }; // titik ikatan pita (koordinat gambar 240 × 260)

// Tempat tiap tangkai, sesuai urutan masuknya: tengah dulu, lalu melebar ke samping.
// `depth` = urutan gambarnya (0 paling belakang), `rot` = kemiringan kepala bunganya.
const SLOTS = [
    { x: 120, y: 56, rot: -4, depth: 0 },
    { x: 81, y: 72, rot: -14, depth: 1 },
    { x: 159, y: 72, rot: 12, depth: 2 },
    { x: 101, y: 103, rot: -6, depth: 5 },
    { x: 141, y: 101, rot: 8, depth: 6 },
    { x: 52, y: 104, rot: -22, depth: 3 },
    { x: 188, y: 104, rot: 20, depth: 4 },
];
const FULL = SLOTS.length;
const HEAD = 1.4; // kepala bunga di buket digambar lebih besar daripada di pilihan bunga
const KIND_SCALE = { mawar: 1, tulip: 0.98, aster: 0.94, baby: 1, daun: 1.05, kaktus: 1 };

// ✏️ Komentar yang muncul setelah pitanya diikat (dipilih dari isi buketnya)
const VERDICT = {
    lalapan: 'ini buket apa lalapan', // isinya daun semua
    mawar: 'mawar semua, so sweet', // isinya mawar semua
    kompak: 'kompak, satu jenis semua', // isinya satu jenis bunga saja
    daun: 'kebanyakan daun, tapi oke', // 4 daun atau lebih
    ngeyel: 'cakep, walau tadi ngeyel', // sudah 3 kali maksa masukin kaktus
    warna: 'warna-warni, cakep!', // 4 jenis atau lebih
    manis: 'banyak mawarnya, manis', // 3 mawar atau lebih
    rapi: 'anjay rapi', // selain itu
};

// ✏️ Tulisan kecil saat kaktusnya ditolak (berurutan; yang terakhir dipakai terus)
const CACTUS_LINES = ['kaktus?? ga dulu deh', 'aduh, ketusuk', 'ngeyel yaa', 'kaktusnya ga muat ih'];

function svgEl(name, attrs = {}) {
    const el = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
}

function bouquetVerdict(kinds, cactusTries) {
    const count = (kind) => kinds.filter((k) => k === kind).length;
    const unique = new Set(kinds);
    if (unique.size === 1) return kinds[0] === 'daun' ? VERDICT.lalapan : kinds[0] === 'mawar' ? VERDICT.mawar : VERDICT.kompak;
    if (count('daun') >= 4) return VERDICT.daun;
    if (cactusTries >= 3) return VERDICT.ngeyel;
    if (unique.size >= 4) return VERDICT.warna;
    if (count('mawar') >= 3) return VERDICT.manis;
    return VERDICT.rapi;
}

function initBouquet() {
    const stage = $('#bouquet');
    const art = $('svg', stage);
    const root = $('#bq');
    const slotEls = $$('#bq-flowers .slot');
    const fly = $('#bq-fly');
    const loose = $('#bq-loose');
    const bow = $('#bq-bow');
    const [tailL, tailR] = $$('.bow-tail', bow);
    const band = $('.bow-band', bow);
    const [loopL, loopR] = $$('.bow-loop', bow);
    const knot = $('.bow-knot', bow);
    const tag = $('#bq-tag');
    const sparkles = $$('#bq-sparkles path');
    const tieBtn = $('#tie');
    const tray = $('#tray');
    const picks = $$('.pick', tray);
    const hint = $('#tie-hint');
    const title = $('#game-title');
    const help = $('#game-help');
    const words = $('#card-words');
    const links = $('#ending-links');
    const TITLE_HIDDEN = 'inset(-20% 100% -20% 0%)';
    const TITLE_SHOWN = 'inset(-20% 0% -20% 0%)';
    const START_TITLE = title.textContent;
    const KNOT_ORIGIN = `${KNOT.x} ${KNOT.y}`;

    let phase = 'arranging'; // arranging → ready → tying → tied (ready bisa kembali ke arranging)
    const placed = new Array(FULL).fill(null); // { kind, el, landed } per tempat
    let flying = 0; // bunga yang masih melayang ke buket
    let cactusTries = 0;
    let helpTimer = null;
    let inView = false;
    let revealed = false;
    let pulse = null;
    let suppressClick = false;
    const live = new Set(); // animasi yang sedang berjalan (dihentikan saat susun ulang)

    // Semua animasi permainan lewat sini: dicatat (supaya bisa dihentikan saat susun ulang), dan
    // untuk yang memilih gerakan minimal, animasinya langsung loncat ke akhir.
    const run = (tl) => {
        const done = tl.eventCallback('onComplete');
        live.add(tl);
        tl.eventCallback('onComplete', () => {
            live.delete(tl);
            done?.();
        });
        if (reduceMotion) tl.progress(1);
        return tl;
    };

    const count = () => placed.filter(Boolean).length;
    const toSvg = (x, y) => new DOMPoint(x, y).matrixTransform(art.getScreenCTM().inverse());
    const centerOf = (el) => {
        const r = el.getBoundingClientRect();
        return toSvg(r.left + r.width / 2, r.top + r.height / 2);
    };

    const setPhase = (next) => {
        phase = next;
        stage.dataset.phase = next;
        tieBtn.disabled = !(next === 'ready' || next === 'tied');
        tieBtn.setAttribute('aria-label', next === 'tied' ? 'Goyangkan buketnya' : 'Ikat pitanya');
    };

    function updateHelp() {
        const n = count();
        tray.classList.toggle('is-full', n >= FULL);
        picks.forEach((pick) => pick.setAttribute('aria-disabled', String(n >= FULL)));
        if (!helpTimer) help.textContent = n >= FULL ? `penuh · ${FULL}/${FULL}` : `ketuk atau geser bunganya · ${n}/${FULL}`;
    }

    // Tulisan kecil sementara (misalnya saat kaktusnya ditolak), lalu kembali ke hitungan
    function say(text) {
        clearTimeout(helpTimer);
        help.textContent = text;
        helpTimer = setTimeout(() => {
            helpTimer = null;
            updateHelp();
        }, 1800);
    }

    function headOf(kind) {
        const head = svgEl('g', { class: 'head' });
        head.append(svgEl('use', { href: `#fl-${kind}` }));
        return head;
    }

    function pop(text, x, y) {
        const label = svgEl('text', { class: 'bq-pop', x, y });
        label.textContent = text;
        fly.append(label);
        run(
            gsap
                .timeline({ onComplete: () => label.remove() })
                .fromTo(label, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: -6, duration: 0.25, ease: 'power2.out' })
                .to(label, { autoAlpha: 0, y: -18, duration: 0.4, ease: 'power1.in' }, '+=0.5'),
        );
    }

    // Satu tangkai: batang dari kepala bunga ke ikatan pita (dan sedikit lewat di bawahnya)
    function placeFlower(kind, i, from) {
        const slot = SLOTS[i];
        const el = svgEl('g', { class: 'flower', 'data-kind': kind, transform: `translate(${slot.x} ${slot.y})` });
        const dx = KNOT.x - slot.x;
        const dy = KNOT.y - slot.y;
        const grow = (Math.hypot(dx, dy) + 34) / Math.hypot(dx, dy);
        const stem = svgEl('path', { class: 'stem', d: `M0 0L${(dx * grow).toFixed(1)} ${(dy * grow).toFixed(1)}`, pathLength: 1 });
        const head = headOf(kind);
        el.append(stem, head);
        fly.append(el); // melayang di atas semuanya dulu, baru diselipkan ke tempatnya
        gsap.set(head, { svgOrigin: '0 0' }); // titik putar di tengah kepala bunga (diatur selagi ukurannya normal)

        const rec = { kind, el, landed: false };
        placed[i] = rec;
        flying++;
        updateHelp();

        const scale = KIND_SCALE[kind] * HEAD;
        run(
            gsap
                .timeline()
                .fromTo(
                    head,
                    { x: from.x - slot.x, y: from.y - slot.y, rotation: slot.rot - 50, scale: scale * 0.7 },
                    { x: 0, y: 0, rotation: slot.rot, scale, duration: 0.5, ease: 'power3.out' },
                )
                .call(() => {
                    slotEls[slot.depth].append(el);
                    rec.landed = true;
                    el.classList.add('is-set');
                    flying--;
                    if (count() === FULL && !flying) makeReady();
                })
                .fromTo(head, { scale: scale * 1.12 }, { scale, duration: 0.35, ease: 'back.out(3)', immediateRender: false })
                .to(stem, { strokeDashoffset: 0, duration: 0.4, ease: 'power1.inOut' }, '<'),
        );
    }

    // Melepas bunga yang sudah masuk (ditarik ke atas, lalu hilang)
    function pluck(el) {
        const i = placed.findIndex((p) => p?.el === el);
        if (i < 0 || !placed[i].landed) return;
        placed[i] = null;
        el.classList.remove('is-set');
        if (phase === 'ready') unready();
        updateHelp();
        const head = $('.head', el);
        run(
            gsap
                .timeline({ onComplete: () => el.remove() })
                .to($('.stem', el), { strokeDashoffset: 1, duration: 0.25, ease: 'power1.in' }, 0)
                .to(head, { y: -30, rotation: `+=${i % 2 ? 25 : -25}`, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 0),
        );
    }

    // Kaktusnya terbang ke buket, mental, lalu kembali ke tempatnya
    function rejectCactus(from, ghost = null) {
        cactusTries++;
        say(CACTUS_LINES[Math.min(cactusTries, CACTUS_LINES.length) - 1]);
        const back = centerOf($('.pick[data-kind="kaktus"] svg', tray));
        const g = ghost ?? makeGhost('kaktus');
        const hit = { x: 120, y: 120 };
        run(
            gsap
                .timeline({ onComplete: () => g.remove() })
                .fromTo(g, { x: from.x, y: from.y }, { x: hit.x, y: hit.y, duration: 0.32, ease: 'power2.in' })
                .call(() => {
                    pop('aw!', 196, 34);
                    run(gsap.timeline().to(root, { keyframes: { rotation: [0, -3, 2.4, -1.2, 0] }, duration: 0.5, ease: 'none' }));
                })
                .to(g, { x: (hit.x + back.x) / 2 + 30, y: Math.min(hit.y, back.y) - 50, rotation: -150, duration: 0.32, ease: 'power1.out' })
                .to(g, { x: back.x, y: back.y, rotation: -360, duration: 0.38, ease: 'power1.in' })
                .to(g, { autoAlpha: 0, duration: 0.15 }),
        );
    }

    function makeGhost(kind) {
        const g = svgEl('g', { class: 'ghost' });
        g.append(svgEl('use', { href: `#fl-${kind}` }));
        fly.append(g);
        gsap.set(g, { svgOrigin: '0 0' });
        gsap.set(g, { scale: KIND_SCALE[kind] * HEAD });
        return g;
    }

    function nearestFree(pt) {
        let best = -1;
        let bestDist = Infinity;
        SLOTS.forEach((slot, i) => {
            const dist = Math.hypot(slot.x - pt.x, slot.y - pt.y);
            if (!placed[i] && dist < bestDist) [best, bestDist] = [i, dist];
        });
        return best;
    }

    function choose(kind, from, ghost = null) {
        if (phase !== 'arranging') return ghost?.remove();
        if (kind === 'kaktus') return rejectCactus(from, ghost);
        ghost?.remove();
        if (count() >= FULL) return;
        placeFlower(kind, ghost ? nearestFree(from) : placed.findIndex((p) => !p), from);
    }

    // Menggeser bunga dari pilihan ke buket (mouse maupun jari)
    function startDrag(e, pick) {
        if (e.button !== 0 || !e.isPrimary || phase !== 'arranging') return;
        const kind = pick.dataset.kind;
        const start = { x: e.clientX, y: e.clientY };
        let ghost = null;
        pick.setPointerCapture(e.pointerId);

        const move = (ev) => {
            if (!ghost) {
                if (Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 8) return;
                if (phase !== 'arranging' || (kind !== 'kaktus' && count() >= FULL)) return;
                ghost = makeGhost(kind);
                pick.classList.add('is-dragging');
            }
            const p = toSvg(ev.clientX, ev.clientY);
            gsap.set(ghost, { x: p.x, y: p.y - 8 });
        };

        const end = (ev) => {
            pick.removeEventListener('pointermove', move);
            pick.removeEventListener('pointerup', end);
            pick.removeEventListener('pointercancel', end);
            if (!ghost) return;
            pick.classList.remove('is-dragging');
            // Klik yang menyusul setelah melepas jari jangan dihitung sebagai ketukan
            suppressClick = true;
            setTimeout(() => (suppressClick = false), 0);

            const box = art.getBoundingClientRect();
            const over = ev.type === 'pointerup' && ev.clientX > box.left - 16 && ev.clientX < box.right + 16 && ev.clientY > box.top - 16 && ev.clientY < box.bottom + 16;
            const at = { x: gsap.getProperty(ghost, 'x'), y: gsap.getProperty(ghost, 'y') };
            if (over) return choose(kind, at, ghost);
            // Dilepas di luar buket: bunganya kembali ke tempatnya
            const back = centerOf($('svg', pick));
            const g = ghost;
            run(gsap.timeline({ onComplete: () => g.remove() }).to(g, { x: back.x, y: back.y, autoAlpha: 0, duration: 0.35, ease: 'power2.inOut' }));
        };

        pick.addEventListener('pointermove', move);
        pick.addEventListener('pointerup', end);
        pick.addEventListener('pointercancel', end);
    }

    // Pita yang belum diikat bergoyang pelan, mengajak diketuk
    function startPulse() {
        if (reduceMotion) return;
        pulse = gsap.to(loose, { keyframes: { rotation: [0, -6, 4, 0] }, duration: 1.1, ease: 'sine.inOut', repeat: -1, repeatDelay: 0.6 });
        if (!inView) pulse.pause();
    }

    function stopPulse() {
        pulse?.kill();
        pulse = null;
        gsap.set(loose, { rotation: 0 });
    }

    function makeReady() {
        setPhase('ready');
        title.textContent = 'tinggal diikat';
        updateHelp();
        run(
            gsap
                .timeline()
                .to(tray, { autoAlpha: 0, y: 6, duration: 0.25, ease: 'power1.in' })
                .fromTo(hint, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', immediateRender: false }),
        );
        startPulse();
    }

    function unready() {
        setPhase('arranging');
        title.textContent = START_TITLE;
        stopPulse();
        run(gsap.timeline().to(hint, { autoAlpha: 0, duration: 0.2 }).to(tray, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }));
    }

    function tie() {
        setPhase('tying');
        stopPulse();
        const result = bouquetVerdict(placed.map((p) => p.kind), cactusTries);
        const tl = gsap
            .timeline()
            .to(hint, { autoAlpha: 0, duration: 0.3 }, 0)
            .to(loose, { autoAlpha: 0, y: -12, duration: 0.3, ease: 'power1.in' }, 0)
            .set(bow, { autoAlpha: 1 }, 0.15)
            .fromTo(band, { scaleX: 0 }, { scaleX: 1, duration: 0.25, ease: 'power2.out' }, 0.15)
            .fromTo(loopL, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(2.4)' }, 0.3)
            .fromTo(loopR, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(2.4)' }, 0.38)
            .fromTo([tailL, tailR], { scaleY: 0 }, { scaleY: 1, duration: 0.4, ease: 'power2.out', stagger: 0.06 }, 0.45)
            .fromTo(knot, { scale: 0 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' }, 0.5)
            .to(root, { y: -7, duration: 0.18, ease: 'power2.out' }, 0.75)
            .to(root, { y: 0, duration: 0.5, ease: 'bounce.out' }, '>')
            .fromTo(tag, { autoAlpha: 0, rotation: 55 }, { autoAlpha: 1, rotation: 0, duration: 1.3, ease: 'elastic.out(1, 0.4)' }, 0.85)
            .fromTo(sparkles, { autoAlpha: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: 'power1.out', stagger: 0.1, immediateRender: false }, 0.95)
            .to(sparkles, { autoAlpha: 0, duration: 0.5, stagger: 0.1 }, 1.9)
            .to([title, help], { autoAlpha: 0, duration: 0.25 }, 0.9)
            .call(() => {
                title.textContent = result;
                title.classList.add('is-result');
            }, null, 1.2)
            .fromTo(title, { autoAlpha: 1, clipPath: TITLE_HIDDEN }, { clipPath: TITLE_SHOWN, duration: 0.8, ease: 'power1.inOut', immediateRender: false }, 1.2)
            .to(words, { clipPath: 'inset(-20% 0% -20% 0%)', duration: 1.4, ease: 'power1.inOut' }, 1.6)
            .call(() => {
                setPhase('tied');
                if (revealed) return;
                revealed = true;
                links.classList.add('is-shown');
                gsap.to(links, { opacity: 1, duration: reduceMotion ? 0 : 0.6 });
            }, null, 2.7);
        run(tl);
    }

    // Setelah diikat: ketuk buketnya, dia bergoyang dan beberapa hati kecil terbang
    function sway() {
        if (reduceMotion) return;
        gsap.fromTo(root, { rotation: 0 }, { keyframes: { rotation: [0, -5, 4, -2, 0] }, duration: 1.1, ease: 'sine.inOut', overwrite: 'auto' });
        for (let i = 0; i < 3; i++) {
            const heart = svgEl('use', { href: '#heart-shape', class: 'bq-heart', width: 100, height: 100 });
            fly.append(heart);
            const x = gsap.utils.random(60, 170);
            gsap.timeline({ delay: i * 0.12, onComplete: () => heart.remove() })
                .fromTo(heart, { x, y: gsap.utils.random(70, 110), scale: 0.12, autoAlpha: 0, rotation: gsap.utils.random(-20, 20) }, { y: '-=50', x: `+=${gsap.utils.random(-14, 14)}`, autoAlpha: 1, duration: 0.9, ease: 'power1.out' })
                .to(heart, { autoAlpha: 0, duration: 0.3 }, '-=0.3');
        }
    }

    function restart() {
        live.forEach((t) => t.kill());
        live.clear();
        stopPulse();
        clearTimeout(helpTimer);
        helpTimer = null;
        gsap.killTweensOf([root, tray, hint, title, help, words, loose, tag, ...picks, ...sparkles, ...$$('*', bow)]);
        placed.fill(null);
        flying = 0;
        cactusTries = 0;
        slotEls.forEach((slot) => slot.replaceChildren());
        fly.replaceChildren();
        picks.forEach((pick) => pick.classList.remove('is-dragging'));
        gsap.set(root, { rotation: 0, y: 0 });
        gsap.set([bow, tag, hint], { autoAlpha: 0 });
        gsap.set(sparkles, { autoAlpha: 0, strokeDashoffset: 1 });
        gsap.set(loose, { autoAlpha: 1, y: 0 });
        gsap.set(tray, { autoAlpha: 1, y: 0 });
        gsap.set(words, { clipPath: 'inset(-20% 100% -20% 0%)' });
        gsap.set([title, help], { autoAlpha: 1, clipPath: 'none' });
        title.textContent = START_TITLE;
        title.classList.remove('is-result');
        setPhase('arranging');
        updateHelp();
        invite();
    }

    // Bunga-bunga di bawah meloncat kecil satu per satu, tanda bisa diketuk
    function invite(delay = 0) {
        if (reduceMotion) return;
        gsap.to(picks, { keyframes: { y: [0, -7, 0] }, duration: 0.5, ease: 'power1.inOut', stagger: 0.07, delay, overwrite: 'auto' });
    }

    // Pita bergoyang hanya saat kartunya terlihat
    const watch = ScrollTrigger.create({
        trigger: '.card',
        start: 'top bottom',
        end: 'bottom top',
        onToggle: ({ isActive }) => {
            inView = isActive;
            pulse?.paused(!isActive);
        },
    });
    inView = watch.isActive;
    ScrollTrigger.create({ trigger: '.card', start: 'top 65%', once: true, onEnter: () => invite(0.6) });

    picks.forEach((pick) => {
        pick.addEventListener('pointerdown', (e) => startDrag(e, pick));
        pick.addEventListener('click', () => {
            if (suppressClick) return;
            choose(pick.dataset.kind, centerOf($('svg', pick)));
        });
    });

    // Satu tempat untuk semua ketukan di buket: melepas bunga, mengikat pita, menggoyangkan buket.
    // Tombol pita yang tak terlihat ikut ke sini (klik-nya diteruskan ke atas).
    stage.addEventListener('click', (e) => {
        const flower = e.target.closest('.flower.is-set');
        if (flower && (phase === 'arranging' || phase === 'ready')) pluck(flower);
        else if (phase === 'ready') tie();
        else if (phase === 'tied') sway();
    });
    $('#replay-game').addEventListener('click', restart);

    // Titik putar tiap bagian, diatur sekarang selagi ukurannya normal: kalau baru diatur saat
    // skalanya 0, GSAP menggeser posisinya untuk "mengimbangi" dan bagiannya jadi melenceng.
    gsap.set(root, { svgOrigin: '120 244' }); // buket dipegang di bagian batangnya
    gsap.set(loose, { svgOrigin: '108 236' });
    gsap.set([band, loopL, loopR, knot], { svgOrigin: KNOT_ORIGIN });
    gsap.set([tailL, tailR], { svgOrigin: '120 212' });
    gsap.set(tag, { svgOrigin: '124 213' });
    setPhase('arranging');
    updateHelp();
}

/* --------------------------------------------------------------------------
 * 6. Interaksi kecil lainnya
 * ------------------------------------------------------------------------ */
function initInteractions() {
    // Foto terangkat sedikit saat disorot kursor. Pakai GSAP (bukan Motion) supaya
    // kemiringan foto yang sudah dipegang GSAP tidak ikut tertimpa.
    if (finePointer && !reduceMotion) {
        $$('.pile .print, .print--letter').forEach((el) => {
            el.addEventListener('mouseenter', () => gsap.to(el, { y: -6, duration: 0.4, ease: 'power2.out', overwrite: 'auto' }));
            el.addEventListener('mouseleave', () => gsap.to(el, { y: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto' }));
        });
    }

    $('#to-top').addEventListener('click', scrollToTop);
    $('#replay').addEventListener('click', () => window.location.reload());
}

/* --------------------------------------------------------------------------
 * Mulai
 * ------------------------------------------------------------------------ */
lockScroll();
setPageStart();
initIntro();
fontsReady.then(prepareWriting);

// Foto di surat di-decode sekarang, selagi amplop masih tampil, supaya tidak ada jeda
// saat surat pertama kali muncul (terutama untuk foto JPG besar).
$$('.print--letter img').forEach((img) => img.decode().catch(() => null));
