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

function burstCrumbs() {
    const holder = $('.crumbs');

    for (let i = 0; i < 6; i++) {
        const crumb = document.createElement('i');
        const size = gsap.utils.random(2.5, 5);
        crumb.className = 'crumb';
        holder.append(crumb);
        gsap.set(crumb, { width: size, height: size * gsap.utils.random(0.6, 1), xPercent: -50, yPercent: -50 });

        gsap.timeline({ onComplete: () => crumb.remove() })
            .to(crumb, { x: gsap.utils.random(-26, 26), y: gsap.utils.random(-18, -6), duration: 0.25, ease: 'power2.out' })
            .to(crumb, { y: `+=${gsap.utils.random(120, 180)}`, rotation: gsap.utils.random(-180, 180), autoAlpha: 0, duration: 0.8, ease: 'power2.in' });
    }
}

function openEnvelope() {
    const envelope = $('#envelope');
    const letter = $('.env-letter');
    const flap = $('.env-flap');

    animate(envelope, { y: 0 }, SOFT);

    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    if (reduceMotion) tl.timeScale(2.5);

    tl.addLabel('crack', 0.42)
        .addLabel('split', 0.6)
        .addLabel('flap', 0.95)
        .addLabel('letter', 1.6)
        .addLabel('leave', 2.5)

        .to('.env-float', { y: 0, rotation: 0, duration: 0.4 }, 0)
        .to('.env-tilt', { rotationX: 0, rotationY: 0, duration: 0.5 }, 0)

        // Segel retak, terbelah, lalu jatuh
        .to('.seal', { keyframes: { rotation: [0, -4, 3, -2, 0], ease: 'none' }, duration: 0.35 }, 0.05)
        .set('.seal-crack', { autoAlpha: 1 }, 'crack')
        .to('.seal-crack path', { strokeDashoffset: 0, duration: 0.18, ease: 'power1.in' }, 'crack')
        .add(burstCrumbs, 'split')
        .set(['.seal-crack', '.seal-whole'], { autoAlpha: 0 }, 'split')
        .to('.seal-half--l', { xPercent: -10, rotation: -9, duration: 0.22, ease: 'power2.out' }, 'split')
        .to('.seal-half--r', { xPercent: 10, rotation: 8, duration: 0.22, ease: 'power2.out' }, 'split')
        .to('.seal-half--l', { xPercent: -28, yPercent: 170, rotation: -48, autoAlpha: 0, duration: 0.75, ease: 'power2.in' }, 'split+=0.2')
        .to('.seal-half--r', { xPercent: 30, yPercent: 180, rotation: 44, autoAlpha: 0, duration: 0.75, ease: 'power2.in' }, 'split+=0.2')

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
    initCake();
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

    gsap.from('.note-wrap', {
        autoAlpha: 0,
        y: 30,
        rotation: -4,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.spot--note', start: 'top 80%' },
    });

    gsap.from('.card', {
        autoAlpha: 0,
        y: 30,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.spot--ending', start: 'top 80%' },
    });
}

/* --------------------------------------------------------------------------
 * 5. Kue: minigame "susun kue", lalu tiup lilinnya
 *    Satu lapisan bergeser ke kiri-kanan; ketuk saat posisinya pas di atas
 *    lapisan sebelumnya. Bagian yang menggantung terpotong dan jatuh. Kalau
 *    melenceng terlalu jauh, lapisannya jatuh dan boleh dicoba lagi (tidak ada
 *    kalah). Setelah tiga lapisan tersusun, lilin dipasang dan bisa ditiup.
 * ------------------------------------------------------------------------ */
const SVG_NS = 'http://www.w3.org/2000/svg';
const INK = '#232a3a';
const PLATE_Y = 232; // dasar kue di atas piring (koordinat gambar 240 × 250)
const LAYER_H = 34;
const TIER_W = [176, 148, 122, 98]; // lebar maksimal tiap tingkat; 0 = lapisan dasar
const TIER_FILL = ['#f4c4cb', '#f6e2a0', '#c6dcef', '#f4c4cb'];
const TIER_SPEED = [0, 120, 135, 150]; // kecepatan geser, unit gambar per detik
const LAST_TIER = TIER_W.length - 1;
const SWING = 100; // lapisan bergeser sejauh ini ke kiri & kanan dari posisi pasnya
const MIN_OVERLAP = 22; // kurang dari ini, lapisannya jatuh
const PERFECT = 5; // selisih dari tengah yang masih dianggap "pas!"

const tierY = (k) => PLATE_Y - (k + 1) * LAYER_H;

function svgEl(name, attrs = {}) {
    const el = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
}

// Satu lapisan kue: bolu pastel, krim yang meleleh di atasnya, taburan, lalu garis tinta.
// `cut` = seberapa banyak sisi kirinya sudah terpotong, supaya pola krim dan taburannya
// tetap di tempat yang sama setelah lapisannya dipotong.
function drawLayer(group, { k, full, cut, w }) {
    const H = LAYER_H;
    const r = (n) => Math.round(n * 10) / 10;
    const outline = `M0 2C${r(w * 0.3)} 0 ${r(w * 0.7)} 0 ${r(w)} 2L${r(w + 0.6)} ${H}C${r(w * 0.7)} ${H + 1.6} ${r(w * 0.3)} ${H + 1.6} -0.6 ${H}Z`;

    const stops = [1.4];
    for (let x = 16 - (cut % 16); x < w - 5; x += 16) if (x > 5) stops.push(x);
    stops.push(w - 1.4);
    let drips = '';
    for (let i = stops.length - 1; i > 0; i--) {
        const [a, b] = [stops[i], stops[i - 1]];
        const deep = Math.round((a + cut) / 16) % 2 ? 9 : 14;
        drips += `Q${r((a + b) / 2)} ${r(9 + (deep * (a - b)) / 16)} ${r(b)} 9`;
    }

    // Taburan di posisi tetap (dihitung dari lebar asli), hanya yang masih ada di potongan ini
    const tilt = [[4, -2], [4, 2], [1, 4], [4, -1]];
    let sprinkles = '';
    for (let i = 0; i < Math.floor(full / 24); i++) {
        const x = 12 + i * 24 + ((i * 5 + k * 3) % 7) - cut;
        if (x < 5 || x > w - 9) continue;
        const [dx, dy] = tilt[(i + k) % 4];
        sprinkles += `M${r(x)} ${20 + ((i * 7 + k * 3) % 3) * 3.5}l${dx} ${dy}`;
    }

    group.replaceChildren(
        svgEl('path', { d: outline, fill: TIER_FILL[k] }),
        svgEl('path', { d: `M1.4 2.4C${r(w * 0.3)} 0.6 ${r(w * 0.7)} 0.6 ${r(w - 1.4)} 2.4L${r(w - 1.4)} 9${drips}Z`, fill: '#fbf8f1' }),
        svgEl('path', { d: `M${r(w - 1.4)} 9${drips}`, fill: 'none', stroke: INK, 'stroke-width': 1.8 }),
        svgEl('path', { d: sprinkles || 'M0 0', fill: 'none', stroke: INK, 'stroke-width': 2 }),
        svgEl('path', { d: outline, fill: 'none', stroke: INK, 'stroke-width': 2.2 }),
    );
}

function initCake() {
    const cake = $('#cake');
    const art = $('svg', cake);
    const layers = $('#cake-layers');
    const candle = $('#cake-candle');
    const flame = $('.flame', candle);
    const glow = $('.flame-glow', candle);
    const smoke = $('.smoke', candle);
    const title = $('#game-title');
    const help = $('#game-help');
    const hint = $('#cake-hint');
    const words = $('#card-words');
    const links = $('#ending-links');
    const TITLE_HIDDEN = 'inset(-20% 100% -20% 0%)';
    const TITLE_SHOWN = 'inset(-20% 0% -20% 0%)';

    let phase = 'idle'; // idle → playing → busy → built ⇄ blown
    let stack = []; // lapisan yang sudah tersusun, dari bawah
    let mover = null; // lapisan yang sedang bergeser
    let seq = null; // urutan animasi yang sedang berjalan (dihentikan saat main ulang)
    let stats = { misses: 0, perfect: 0, mess: 0 };
    let retries = 0; // berapa kali lapisan yang sekarang sudah jatuh
    let inView = false;
    let revealed = false;
    let flicker = [];

    const setPhase = (next, label) => {
        phase = next;
        cake.dataset.phase = next;
        if (label) cake.setAttribute('aria-label', label);
    };

    function addLayer(rec, className = 'layer') {
        const el = svgEl('g', { class: className });
        drawLayer(el, rec);
        layers.append(el);
        gsap.set(el, { x: rec.x, y: rec.y });
        return el;
    }

    function resetStack() {
        layers.replaceChildren();
        const full = TIER_W[0];
        const base = { k: 0, full, cut: 0, w: full, x: (240 - full) / 2, y: tierY(0) };
        addLayer(base);
        stack = [base];
    }

    // Lapisan baru bergeser bolak-balik dengan posisi pasnya tepat di tengah ayunan.
    // Kecepatannya tetap (bukan waktu tempuh tetap), jadi lapisan yang sempit tidak ikut
    // jadi lebih cepat. Setiap kali jatuh, lapisan itu diperlambat sedikit.
    function spawn(k, keepHelp = false) {
        const below = stack.at(-1);
        const w = Math.min(TIER_W[k], below.w);
        const target = below.x + (below.w - w) / 2;
        const fromLeft = k % 2 === 1;
        const [min, max] = [target - SWING, target + SWING];
        const rec = { k, full: w, cut: 0, w, x: fromLeft ? min : max, y: tierY(k) };
        const el = addLayer(rec);

        gsap.set(el, { y: rec.y - 14 });
        gsap.from(el, { autoAlpha: 0, duration: 0.25 });
        const speed = TIER_SPEED[k] * Math.max(0.45, 0.78 ** retries);
        const tween = gsap.to(el, { x: fromLeft ? max : min, duration: (2 * SWING) / speed, ease: 'none', yoyo: true, repeat: -1, paused: !inView });
        mover = { rec, el, tween };
        if (!keepHelp) help.textContent = `ketuk saat lapisannya pas · ${k}/${LAST_TIER}`;
        setPhase('playing', `Taruh lapisan kue ke-${k}`);
    }

    function startGame() {
        if (phase !== 'idle') return;
        stats = { misses: 0, perfect: 0, mess: 0 };
        retries = 0;
        spawn(1);
    }

    const fall = (el, dir) =>
        gsap.to(el, {
            y: '+=120',
            x: `+=${dir * 28}`,
            rotation: dir * 40,
            transformOrigin: '50% 50%',
            autoAlpha: 0,
            duration: 0.75,
            ease: 'power2.in',
            onComplete: () => el.remove(),
        });

    // Potongan yang menggantung dibuat jadi lapisan kecil sendiri, lalu dijatuhkan
    function dropPiece(rec, x, from, width, dir) {
        if (width < 1) return;
        const piece = { k: rec.k, full: rec.full, cut: rec.cut + (from - x), w: width, x: from, y: rec.y - 14 };
        fall(addLayer(piece, 'layer layer--piece'), dir);
    }

    function pop(text, x, y) {
        const label = svgEl('text', { class: 'cake-pop', x, y });
        label.textContent = text;
        art.append(label);
        gsap.timeline({ onComplete: () => label.remove() })
            .fromTo(label, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: -6, duration: 0.25, ease: 'power2.out' })
            .to(label, { autoAlpha: 0, y: -18, duration: 0.4, ease: 'power1.in' }, '+=0.6');
    }

    function drop() {
        const { rec, el, tween } = mover;
        mover = null;
        tween.kill();
        setPhase('busy');

        const below = stack.at(-1);
        const x = gsap.getProperty(el, 'x');
        const left = Math.max(x, below.x);
        const right = Math.min(x + rec.w, below.x + below.w);

        if (right - left < MIN_OVERLAP) {
            // Meleset jauh: lapisannya jatuh, lalu coba lagi
            stats.misses++;
            retries++;
            fall(el, x < below.x ? -1 : 1);
            help.textContent = retries > 1 ? 'jatuh, noob' : 'jatuh, noob';
            seq = gsap.delayedCall(0.7, () => spawn(rec.k, true));
            return;
        }

        retries = 0;

        const offset = x + rec.w / 2 - (below.x + below.w / 2);
        if (Math.abs(offset) <= PERFECT) {
            rec.x = below.x + (below.w - rec.w) / 2;
            stats.perfect++;
            pop('pas!', rec.x + rec.w + 6, rec.y + 18);
        } else {
            dropPiece(rec, x, x, below.x - x, -1);
            dropPiece(rec, x, below.x + below.w, x + rec.w - (below.x + below.w), 1);
            stats.mess += rec.w - (right - left) + Math.abs(offset) / 2;
            if (right - left < rec.w) {
                rec.cut += left - x;
                rec.w = right - left;
                drawLayer(el, rec);
            }
            rec.x = left;
        }

        stack.push(rec);
        gsap.set(el, { x: rec.x });
        seq = gsap
            .timeline()
            .to(el, { y: rec.y, duration: 0.14, ease: 'power2.in' })
            .fromTo(el, { scaleY: 0.86, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.35, ease: 'back.out(3)' })
            .call(() => (rec.k < LAST_TIER ? spawn(rec.k + 1) : finish()), null, '-=0.15');
    }

    function verdict() {
        if (stats.perfect === LAST_TIER) return 'hoki';
        if (stats.mess <= 16 && !stats.misses) return 'anjay rapi';
        if (stats.mess <= 52) return 'okela okelaa';
        return 'agak miring, tapi oke';
    }

    // Kue jadi: lilin ditancapkan di lapisan paling atas, lalu menyala
    function finish() {
        const top = stack.at(-1);
        const result = verdict();
        gsap.set(candle, { x: top.x + top.w / 2 - 120 });
        seq = gsap
            .timeline()
            .fromTo(candle, { autoAlpha: 0, y: -46 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'bounce.out' })
            .fromTo(flame, { scale: 0 }, { scale: 1, transformOrigin: '50% 100%', duration: 0.4, ease: 'back.out(2.5)' }, '+=0.1')
            .fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.5 }, '<')
            .to([title, help], { autoAlpha: 0, duration: 0.25 }, '<')
            .call(() => {
                title.textContent = result;
                title.classList.add('is-result');
            })
            .fromTo(title, { autoAlpha: 1, clipPath: TITLE_HIDDEN }, { clipPath: TITLE_SHOWN, duration: 0.8, ease: 'power1.inOut' })
            .to(hint, { autoAlpha: 1, duration: 0.4 }, '-=0.2')
            .call(() => {
                setPhase('built', 'Tiup lilinnya');
                startFlicker();
            });
    }

    // Untuk yang memilih gerakan minimal: kuenya langsung jadi, tanpa permainan
    function buildInstantly() {
        for (let k = 1; k <= LAST_TIER; k++) {
            const w = TIER_W[k];
            const rec = { k, full: w, cut: 0, w, x: (240 - w) / 2, y: tierY(k) };
            addLayer(rec);
            stack.push(rec);
        }
        gsap.set([title, help], { autoAlpha: 0 });
        gsap.set([candle, hint], { autoAlpha: 1 });
        $$('#replay-game, #replay-game + span').forEach((el) => (el.hidden = true));
        setPhase('built', 'Tiup lilinnya');
    }

    function restart() {
        seq?.kill();
        mover?.tween.kill();
        mover = null;
        flicker.forEach((t) => t.kill());
        flicker = [];
        gsap.killTweensOf([candle, flame, glow, smoke, title, help, hint]);
        gsap.set(candle, { autoAlpha: 0 });
        gsap.set(smoke, { opacity: 0, strokeDashoffset: 1, y: 0 });
        gsap.set(hint, { autoAlpha: 0 });
        gsap.set([title, help], { autoAlpha: 1, clipPath: 'none' });
        title.textContent = 'susun kuenya dulu';
        title.classList.remove('is-result');
        cake.setAttribute('aria-pressed', 'false');
        resetStack();
        setPhase('idle');
        startGame();
    }

    const startFlicker = () => {
        if (reduceMotion) return;
        flicker = [
            gsap.to(flame, {
                scaleY: 'random(0.9, 1.1)',
                scaleX: 'random(0.94, 1.05)',
                rotation: 'random(-4, 4)',
                transformOrigin: '50% 100%',
                duration: 'random(0.1, 0.2)',
                ease: 'sine.inOut',
                repeat: -1,
                repeatRefresh: true,
            }),
            gsap.to(glow, { opacity: 0.6, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        ];
        if (!inView) flicker.forEach((t) => t.pause());
    };

    // Lapisan yang bergeser & api lilin berhenti saat kartunya tidak terlihat
    const watch = ScrollTrigger.create({
        trigger: '.card',
        start: 'top bottom',
        end: 'bottom top',
        onToggle: ({ isActive }) => {
            inView = isActive;
            mover?.tween.paused(!isActive);
            flicker.forEach((t) => t.paused(!isActive));
        },
    });
    inView = watch.isActive;

    const blowOut = () => {
        setPhase('blown', 'Nyalakan lilinnya lagi');
        cake.setAttribute('aria-pressed', 'true');
        flicker.forEach((t) => t.kill());
        flicker = [];

        gsap.timeline()
            .to(flame, { scaleY: 0, scaleX: 0.4, transformOrigin: '50% 100%', duration: 0.22, ease: 'power2.in' }, 0)
            .to(glow, { opacity: 0, duration: 0.3 }, 0)
            .fromTo(smoke, { strokeDashoffset: 1, opacity: 0.8, y: 0 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power1.out' }, 0.12)
            .to(smoke, { opacity: 0, y: -14, duration: 1.1, ease: 'power1.in' }, 0.6)
            .to(hint, { autoAlpha: 0, duration: 0.4 }, 0.5);

        if (!revealed) {
            revealed = true;
            gsap.timeline({ delay: 0.5 })
                .to(words, { clipPath: 'inset(-20% 0% -20% 0%)', duration: 1.4, ease: 'power1.inOut' }, 0.2)
                .to(links, { opacity: 1, duration: 0.6, onStart: () => links.classList.add('is-shown') }, 1.5);
        }
    };

    const relight = () => {
        setPhase('built', 'Tiup lilinnya');
        cake.setAttribute('aria-pressed', 'false');
        gsap.to(flame, { scaleY: 1, scaleX: 1, transformOrigin: '50% 100%', duration: 0.35, ease: 'back.out(2)', onComplete: startFlicker });
        gsap.to(glow, { opacity: 1, duration: 0.4 });
    };

    // Titik putar api di pangkalnya. Diatur sekarang, selagi ukurannya masih normal: kalau baru
    // diatur saat skalanya 0, GSAP menggeser posisinya untuk "mengimbangi" dan apinya jadi melayang.
    gsap.set(flame, { transformOrigin: '50% 100%' });

    resetStack();
    if (reduceMotion) buildInstantly();
    else {
        // Permainan dimulai sendiri begitu kartunya kelihatan
        ScrollTrigger.create({ trigger: '.card', start: 'top 65%', once: true, onEnter: () => gsap.delayedCall(0.5, startGame) });
    }

    // Satu tombol untuk semuanya: mulai, taruh lapisan, tiup, nyalakan lagi.
    // Pakai "click" (bukan pointerdown) supaya menggeser layar di HP tidak ikut menjatuhkan lapisan.
    cake.addEventListener('click', () => {
        if (phase === 'idle') startGame();
        else if (phase === 'playing') drop();
        else if (phase === 'built') blowOut();
        else if (phase === 'blown') relight();
    });
    $('#replay-game').addEventListener('click', restart);
    press(cake, () => {
        animate(cake, { y: 2 }, SOFT);
        return () => animate(cake, { y: 0 }, SOFT);
    });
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
