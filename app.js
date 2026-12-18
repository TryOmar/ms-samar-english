// ==========================================
// CONFIGURATION & STATE
// ==========================================
const SHEET_ID = '1sv3u28K_GZgOdbuWWKI9FGNw_V-HgY7fh7U7n2BSnG8';
const API_KEY = 'AIzaSyCeHpaKdtMFln7tpZefeNluAfwvPlQbzjk';
const SHEET_NAME = 'Sheet1';
const API_URL = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}?key=${API_KEY}`;
const SAVED_STORAGE_KEY = 'ms_samar_saved_resources_v1';
const THEME_STORAGE_KEY = 'ms_samar_theme_v1';

const WORD_OF_THE_DAY_DECK = [
    {
        kind: 'Word of the day',
        term: 'Serendipity',
        phonetic: 'noun (/ˌser.ənˈdɪp.ə.ti/)',
        meaning: 'Finding something wonderful when you were not looking for it.',
        example: '“Discovering this podcast was pure serendipity.”',
    },
    {
        kind: 'Idiom of the day',
        term: 'Break the ice',
        phonetic: 'idiom',
        meaning: 'Say or do something friendly to help people feel relaxed together.',
        example: '“A quick warm-up game helps break the ice in class.”',
    },
    {
        kind: 'Word of the day',
        term: 'Eloquent',
        phonetic: 'adjective (/ˈel.ə.kwənt/)',
        meaning: 'Speaking or writing clearly, smoothly, and persuasively.',
        example: '“She gave an eloquent summary of the story.”',
    },
    {
        kind: 'Idiom of the day',
        term: 'Piece of cake',
        phonetic: 'idiom',
        meaning: 'Something that is very easy to do.',
        example: '“After practicing twice, the quiz felt like a piece of cake.”',
    },
    {
        kind: 'Word of the day',
        term: 'Resilient',
        phonetic: 'adjective (/rɪˈzɪl.jənt/)',
        meaning: 'Able to recover quickly and keep going after a setback.',
        example: '“Resilient learners treat mistakes as stepping stones.”',
    },
    {
        kind: 'Idiom of the day',
        term: 'Hit the books',
        phonetic: 'idiom',
        meaning: 'To begin studying seriously and with focus.',
        example: '“I need to hit the books before Friday’s speaking test.”',
    },
    {
        kind: 'Word of the day',
        term: 'Curate',
        phonetic: 'verb (/kjʊəˈreɪt/)',
        meaning: 'To carefully select and organize the best items in a collection.',
        example: '“Ms. Samar curates practical websites for every skill.”',
    },
    {
        kind: 'Idiom of the day',
        term: 'Once in a blue moon',
        phonetic: 'idiom',
        meaning: 'Something that happens very rarely.',
        example: '“We skip vocabulary games only once in a blue moon.”',
    },
    {
        kind: 'Word of the day',
        term: 'Ubiquitous',
        phonetic: 'adjective (/juːˈbɪk.wɪ.təs/)',
        meaning: 'Present, appearing, or found almost everywhere.',
        example: '“English idioms are ubiquitous in movies and songs.”',
    },
    {
        kind: 'Idiom of the day',
        term: 'Read between the lines',
        phonetic: 'idiom',
        meaning: 'Understand a hidden or indirect meaning that is not stated directly.',
        example: '“Listening to tone helps you read between the lines.”',
    },
    {
        kind: 'Word of the day',
        term: 'Perspicacious',
        phonetic: 'adjective (/ˌpɜː.spɪˈkeɪ.ʃəs/)',
        meaning: 'Quick to notice and understand subtle details.',
        example: '“Her perspicacious question sparked a great discussion.”',
    },
    {
        kind: 'Idiom of the day',
        term: 'Speak of the devil',
        phonetic: 'idiom',
        meaning: 'Said when the person you were just talking about arrives.',
        example: '“Speak of the devil — Omar just joined the call!”',
    },
];

let ambientParticles = null;
let globeController = null;

const state = {
    allResources: [],
    activeCategories: new Set(),
    activePricing: 'all',
    showSavedOnly: false,
    searchTerm: '',
    savedIds: loadSavedIds(),
    spotlightId: null,
    isRouletteRunning: false,
    wotdIndex: getDailyWotdIndex(),
};

// Accessible curated hues (avoids harsh neon yellows/cyans)
const SAFE_HUES = [215, 200, 162, 258, 28, 342, 184, 232];
const KNOWN_DOMAIN_HUES = {
    'baamboozle.com': 262,
    'beespeaker.com': 34,
    'wayground.com': 268,
    'puzzel.org': 198,
    'elllo.org': 212,
    'spellquiz.com': 156,
    'educaplay.com': 148,
    'voscreen.com': 224,
    'wordwall.net': 205,
    'pollforall.com': 248,
    'bbc.co.uk': 350,
    'britishcouncil.org': 218,
    'play.google.com': 158,
};

// ==========================================
// LIGHTWEIGHT AMBIENT BACKGROUND (Desktop Only)
// ==========================================
class AmbientParticles {
    constructor() {
        this.canvas = document.getElementById('particleCanvas');
        if (!this.canvas) return;

        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.isTouchOrSmall =
            window.innerWidth <= 768 ||
            window.matchMedia('(hover: none) and (pointer: coarse)').matches;

        if (this.reducedMotion || this.isTouchOrSmall) return;

        this.ctx = this.canvas.getContext('2d', { alpha: true });
        if (!this.ctx) return;

        this.particles = [];
        this.rafId = null;
        this.isRunning = false;
        this.colors = this.getPalette(getActiveTheme());

        this.resize();
        this.createParticles();
        this.bindEvents();
        this.start();
    }

    getPalette(theme) {
        return theme === 'dark'
            ? ['#93c5fd', '#e5aa3b', '#6ee7b7', '#cbd5e1']
            : ['#132238', '#2c5282', '#c98a1c', '#176b46'];
    }

    setTheme(theme) {
        if (!this.particles?.length) return;
        this.colors = this.getPalette(theme);
        this.particles.forEach((p, idx) => {
            p.color = this.colors[idx % this.colors.length];
        });
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticles() {
        const count = Math.min(44, Math.max(20, Math.floor((window.innerWidth * window.innerHeight) / 38000)));
        this.particles = Array.from({ length: count }, () => ({
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            r: Math.random() * 1.6 + 0.9,
            vx: (Math.random() - 0.5) * 0.22,
            vy: (Math.random() - 0.5) * 0.22,
            alpha: Math.random() * 0.16 + 0.06,
            color: this.colors[Math.floor(Math.random() * this.colors.length)],
        }));
    }

    bindEvents() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.stop();
            } else {
                this.start();
            }
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (window.innerWidth <= 768) {
                    this.stop();
                    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                    return;
                }
                this.resize();
                this.createParticles();
                if (!document.hidden && !this.isRunning) {
                    this.start();
                }
            }, 200);
        });
    }

    start() {
        if (this.isRunning || document.hidden) return;
        this.isRunning = true;
        const tick = () => {
            if (!this.isRunning) return;
            this.drawFrame();
            this.rafId = requestAnimationFrame(tick);
        };
        this.rafId = requestAnimationFrame(tick);
    }

    stop() {
        this.isRunning = false;
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    drawFrame() {
        const { width, height } = this.canvas;
        this.ctx.clearRect(0, 0, width, height);

        for (const p of this.particles) {
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < -5) p.x = width + 5;
            if (p.x > width + 5) p.x = -5;
            if (p.y < -5) p.y = height + 5;
            if (p.y > height + 5) p.y = -5;

            this.ctx.globalAlpha = p.alpha;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}

// ==========================================
// INITIALIZATION
// ==========================================
const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const supportsFineHover = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion();

function getActiveTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getDailyWotdIndex() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now - start) / 86400000);
    return Math.abs(dayOfYear) % WORD_OF_THE_DAY_DECK.length;
}

document.addEventListener('DOMContentLoaded', () => {
    ambientParticles = new AmbientParticles();
    initThemeToggle();
    initWordOfTheDay();
    bindGlobalControls();
    init();
    scheduleHeaderGlobe();
});

function initThemeToggle() {
    const btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    syncThemeButtonUI(getActiveTheme());
    btn.addEventListener('click', () => toggleThemeWithReveal(btn));
}

function syncThemeButtonUI(theme) {
    const btn = document.getElementById('themeToggleBtn');
    const isDark = theme === 'dark';
    if (btn) {
        btn.setAttribute('aria-pressed', String(isDark));
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to Midnight dark mode');
        btn.title = isDark ? 'Switch to daylight library' : 'Switch to Midnight Study mode';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
        meta.setAttribute('content', isDark ? '#0b1422' : '#132238');
    }
}

function applyTheme(theme) {
    const isDark = theme === 'dark';
    if (isDark) {
        document.documentElement.dataset.theme = 'dark';
    } else {
        delete document.documentElement.dataset.theme;
    }
    try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (_) {
        // Ignore storage errors
    }
    syncThemeButtonUI(theme);
    ambientParticles?.setTheme(theme);
    globeController?.setTheme(theme);
}

function toggleThemeWithReveal(triggerBtn) {
    const nextTheme = getActiveTheme() === 'dark' ? 'light' : 'dark';

    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
        applyTheme(nextTheme);
        return;
    }

    const rect = triggerBtn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.style.setProperty('--vt-x', `${x}px`);
    root.style.setProperty('--vt-y', `${y}px`);
    root.style.setProperty('--vt-r', `${endRadius}px`);
    root.classList.add('is-theme-transitioning');

    const transition = document.startViewTransition(() => {
        applyTheme(nextTheme);
    });

    transition.finished.finally(() => {
        root.classList.remove('is-theme-transitioning');
    });
}

function initWordOfTheDay() {
    const card = document.getElementById('wotdCard');
    const nextBtn = document.getElementById('wotdNextBtn');
    if (!card) return;

    renderWordOfTheDay(state.wotdIndex);

    card.addEventListener('click', () => {
        const flipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-expanded', String(flipped));
    });

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const wasFlipped = card.classList.contains('is-flipped');
            state.wotdIndex = (state.wotdIndex + 1) % WORD_OF_THE_DAY_DECK.length;
            if (wasFlipped) {
                card.classList.remove('is-flipped');
                card.setAttribute('aria-expanded', 'false');
                setTimeout(() => renderWordOfTheDay(state.wotdIndex), 220);
            } else {
                renderWordOfTheDay(state.wotdIndex);
            }
        });
    }
}

function renderWordOfTheDay(index) {
    const entry = WORD_OF_THE_DAY_DECK[index];
    if (!entry) return;
    const kind = document.getElementById('wotdKind');
    const term = document.getElementById('wotdTerm');
    const phonetic = document.getElementById('wotdPhonetic');
    const meaning = document.getElementById('wotdMeaning');
    const example = document.getElementById('wotdExample');

    if (kind) kind.textContent = entry.kind;
    if (term) term.textContent = entry.term;
    if (phonetic) phonetic.textContent = entry.phonetic;
    if (meaning) meaning.textContent = entry.meaning;
    if (example) example.textContent = entry.example;
}

async function init() {
    renderSkeletons();
    updateStatusText('Loading resources...');

    try {
        const data = await fetchResources();
        state.allResources = data;

        renderPricingControls(data);
        renderTopicFilters(data);
        updateSavedBadge();
        filterAndRender({ animate: false });

        const surpriseBtn = document.getElementById('surpriseBtn');
        if (surpriseBtn && data.length > 1) {
            surpriseBtn.hidden = false;
        }
    } catch (error) {
        showError(error);
    }
}

function scheduleHeaderGlobe() {
    if (window.innerWidth <= 768 || prefersReducedMotion()) return;
    const run = () => initHeaderGlobe();
    if ('requestIdleCallback' in window) {
        requestIdleCallback(run, { timeout: 600 });
    } else {
        setTimeout(run, 150);
    }
}

async function initHeaderGlobe() {
    const wrap = document.getElementById('headerGlobeWrap');
    const canvas = document.getElementById('cobeGlobe');
    if (!wrap || !canvas || window.innerWidth <= 768 || prefersReducedMotion()) return;

    try {
        const { default: createGlobe } = await import('https://esm.sh/cobe@0.6.3');
        let phi = 0.6;
        let pointerDownX = null;
        let isVisible = true;
        let globeInstance = null;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const size = 108;

        const buildGlobe = (theme) => {
            if (globeInstance) {
                globeInstance.destroy();
            }
            const isDark = theme === 'dark';
            canvas.width = size * dpr;
            canvas.height = size * dpr;

            globeInstance = createGlobe(canvas, {
                devicePixelRatio: dpr,
                width: size * dpr,
                height: size * dpr,
                phi,
                theta: 0.28,
                dark: isDark ? 1 : 0,
                diffuse: isDark ? 2.0 : 1.2,
                mapSamples: 10000,
                mapBrightness: isDark ? 10 : 4.5,
                baseColor: isDark ? [0.36, 0.54, 0.8] : [0.94, 0.96, 0.99],
                markerColor: isDark ? [1, 0.78, 0.24] : [0.788, 0.541, 0.11],
                glowColor: isDark ? [0.32, 0.5, 0.76] : [0.88, 0.92, 0.97],
                markers: [
                    { location: [51.5074, -0.1278], size: 0.06 }, // London (BBC / British Council)
                    { location: [40.7128, -74.006], size: 0.05 }, // New York
                    { location: [43.6532, -79.3832], size: 0.04 }, // Toronto
                    { location: [30.0444, 31.2357], size: 0.05 }, // Cairo
                    { location: [35.6762, 139.6503], size: 0.04 }, // Tokyo
                    { location: [-33.8688, 151.2093], size: 0.04 }, // Sydney
                ],
                onRender: (renderState) => {
                    if (!isVisible || document.hidden) return;
                    if (pointerDownX === null) {
                        phi += 0.004;
                    }
                    renderState.phi = phi;
                },
            });
        };

        wrap.hidden = false;
        buildGlobe(getActiveTheme());

        globeController = {
            setTheme(nextTheme) {
                buildGlobe(nextTheme);
            },
        };

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(
                (entries) => {
                    isVisible = Boolean(entries[0]?.isIntersecting);
                },
                { threshold: 0.05 }
            );
            observer.observe(wrap);
        }

        wrap.addEventListener('pointerdown', (e) => {
            pointerDownX = e.clientX;
            wrap.setPointerCapture?.(e.pointerId);
        });

        wrap.addEventListener('pointermove', (e) => {
            if (pointerDownX === null) return;
            const delta = e.clientX - pointerDownX;
            pointerDownX = e.clientX;
            phi += delta * 0.01;
        });

        const endDrag = () => {
            pointerDownX = null;
        };
        wrap.addEventListener('pointerup', endDrag);
        wrap.addEventListener('pointercancel', endDrag);

        window.addEventListener(
            'pagehide',
            () => {
                globeInstance?.destroy();
                globeController = null;
            },
            { once: true }
        );
    } catch (_) {
        // Keep globe container hidden cleanly if WebGL or CDN fails
        wrap.hidden = true;
    }
}

// ==========================================
// DATA FETCHING & NORMALIZATION
// ==========================================
async function fetchResources() {
    const response = await fetch(API_URL);
    if (!response.ok) {
        let message = 'Failed to fetch resources from Google Sheets.';
        try {
            const errorData = await response.json();
            if (errorData?.error?.message) {
                message = errorData.error.message;
            }
        } catch (_) {
            // Keep generic fallback message
        }
        throw new Error(message);
    }

    const json = await response.json();
    return parseSheetData(json.values);
}

function parseSheetData(rows) {
    if (!Array.isArray(rows) || rows.length < 2) return [];

    const headers = rows[0].map((h) => String(h || '').trim().toLowerCase());
    const resources = [];
    const seenIds = new Map();

    for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!Array.isArray(row) || row.length === 0) continue;

        const raw = {};
        headers.forEach((header, idx) => {
            const val = String(row[idx] || '').trim();
            if (header.includes('website') || header.includes('name')) raw.name = val;
            else if (header.includes('url')) raw.url = val;
            else if (header.includes('category')) raw.category = val;
            else if (header.includes('description')) raw.description = val;
            else if (header.includes('pricing')) raw.pricing = val;
        });

        if (!raw.name) continue;

        const url = normalizeUrl(raw.url);
        const domain = extractDomain(url);
        const categories = parseCategories(raw.category);
        const pricing = normalizePricing(raw.pricing);

        const baseId = slugify(`${raw.name}-${domain || i}`) || `resource-${i}`;
        const dupCount = seenIds.get(baseId) || 0;
        seenIds.set(baseId, dupCount + 1);
        const uniqueId = dupCount === 0 ? baseId : `${baseId}-${dupCount + 1}`;

        resources.push({
            id: uniqueId,
            name: raw.name,
            description: raw.description || 'No description available yet.',
            url,
            domain,
            displayHost: formatDisplayHost(url, domain),
            categories,
            pricingKey: pricing.key,
            pricingLabel: pricing.label,
            pricingClass: pricing.className,
            hue: resolveBrandHue(domain, categories[0] || raw.name),
        });
    }

    return resources;
}

function normalizeUrl(rawUrl) {
    if (!rawUrl) return '';
    const trimmed = rawUrl.trim();
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
        const parsed = new URL(withProtocol);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return parsed.href;
        }
    } catch (_) {
        return '';
    }
    return '';
}

function extractDomain(url) {
    if (!url) return '';
    try {
        return new URL(url).hostname.replace(/^www\./i, '');
    } catch (_) {
        return '';
    }
}

function formatDisplayHost(url, domain) {
    if (!domain) return '';
    if (domain === 'play.google.com') return 'Google Play Store';
    if (domain === 'apps.apple.com') return 'Apple App Store';
    return domain;
}

function parseCategories(categoryStr) {
    if (!categoryStr) return [];
    const seen = new Set();
    const result = [];
    categoryStr
        .split(/\s*[\/,]\s*/)
        .map((tag) => tag.trim())
        .filter(Boolean)
        .forEach((tag) => {
            const lower = tag.toLowerCase();
            if (!seen.has(lower)) {
                seen.add(lower);
                result.push(tag);
            }
        });
    return result;
}

function normalizePricing(pricingStr) {
    const clean = String(pricingStr || 'Free').trim().toLowerCase();
    if (!clean || clean === 'free') {
        return { key: 'free', label: 'Free', className: 'pricing-free' };
    }
    if (clean.includes('partial') || clean.includes('freemium') || clean.includes('trial')) {
        return { key: 'partial', label: 'Free + Paid', className: 'pricing-partial' };
    }
    return { key: 'paid', label: 'Paid', className: 'pricing-paid' };
}

function resolveBrandHue(domain, fallbackText) {
    if (domain && KNOWN_DOMAIN_HUES[domain] !== undefined) {
        return KNOWN_DOMAIN_HUES[domain];
    }
    const seed = domain || fallbackText || 'english';
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = seed.charCodeAt(i) + ((hash << 5) - hash);
    }
    return SAFE_HUES[Math.abs(hash) % SAFE_HUES.length];
}

function slugify(str) {
    return str
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

// ==========================================
// FILTERS & CONTROLS
// ==========================================
function bindGlobalControls() {
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const searchField = searchInput?.closest('.search-field');
    const savedToggleBtn = document.getElementById('savedToggleBtn');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');
    const toggleTopicsBtn = document.getElementById('toggleTopicsBtn');
    const filterRail = document.getElementById('filterContainer');
    const surpriseBtn = document.getElementById('surpriseBtn');
    const backToTopBtn = document.getElementById('backToTopBtn');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            state.searchTerm = e.target.value.trim().toLowerCase();
            if (clearSearchBtn) clearSearchBtn.hidden = !e.target.value;
            if (searchField) searchField.classList.toggle('has-value', Boolean(e.target.value));
            filterAndRender({ animate: false });
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (searchInput.value) {
                    clearSearch();
                } else {
                    searchInput.blur();
                }
            }
        });
    }

    if (clearSearchBtn) {
        clearSearchBtn.addEventListener('click', () => {
            clearSearch();
            searchInput?.focus();
        });
    }

    // Keyboard shortcut "/" to focus search
    document.addEventListener('keydown', (e) => {
        if (
            e.key === '/' &&
            !e.ctrlKey &&
            !e.metaKey &&
            !e.altKey &&
            document.activeElement?.tagName !== 'INPUT' &&
            document.activeElement?.tagName !== 'TEXTAREA'
        ) {
            e.preventDefault();
            searchInput?.focus();
        }
    });

    if (savedToggleBtn) {
        savedToggleBtn.addEventListener('click', () => {
            state.showSavedOnly = !state.showSavedOnly;
            savedToggleBtn.classList.toggle('active', state.showSavedOnly);
            savedToggleBtn.setAttribute('aria-pressed', String(state.showSavedOnly));
            filterAndRender();
        });
    }

    if (resetFiltersBtn) {
        resetFiltersBtn.addEventListener('click', resetAllFilters);
    }

    if (toggleTopicsBtn && filterRail) {
        toggleTopicsBtn.addEventListener('click', () => {
            const expanded = filterRail.classList.toggle('is-expanded');
            filterRail.closest('.topics-row')?.classList.toggle('is-expanded', expanded);
            toggleTopicsBtn.setAttribute('aria-expanded', String(expanded));
            toggleTopicsBtn.textContent = expanded ? 'Show less' : 'All topics';
        });
    }

    if (surpriseBtn) {
        surpriseBtn.addEventListener('click', highlightRandomResource);
    }

    if (backToTopBtn) {
        window.addEventListener(
            'scroll',
            () => {
                backToTopBtn.hidden = window.scrollY < 420;
            },
            { passive: true }
        );
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

function clearSearch() {
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const searchField = searchInput?.closest('.search-field');

    if (searchInput) searchInput.value = '';
    if (clearSearchBtn) clearSearchBtn.hidden = true;
    if (searchField) searchField.classList.remove('has-value');
    state.searchTerm = '';
    filterAndRender();
}

function resetAllFilters() {
    state.activeCategories.clear();
    state.activePricing = 'all';
    state.showSavedOnly = false;
    state.searchTerm = '';

    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const searchField = searchInput?.closest('.search-field');
    const savedToggleBtn = document.getElementById('savedToggleBtn');

    if (searchInput) searchInput.value = '';
    if (clearSearchBtn) clearSearchBtn.hidden = true;
    if (searchField) searchField.classList.remove('has-value');
    if (savedToggleBtn) {
        savedToggleBtn.classList.remove('active');
        savedToggleBtn.setAttribute('aria-pressed', 'false');
    }

    syncFilterButtonsUI();
    filterAndRender();
}

function renderPricingControls(resources) {
    const group = document.getElementById('pricingFilterGroup');
    if (!group) return;
    group.innerHTML = '';

    const availableKeys = new Set(resources.map((r) => r.pricingKey));
    const options = [{ key: 'all', label: 'All' }];
    if (availableKeys.has('free')) options.push({ key: 'free', label: 'Free' });
    if (availableKeys.has('partial')) options.push({ key: 'partial', label: 'Free + Paid' });
    if (availableKeys.has('paid')) options.push({ key: 'paid', label: 'Paid' });

    options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `segment-btn${state.activePricing === opt.key ? ' active' : ''}`;
        btn.dataset.pricing = opt.key;
        btn.textContent = opt.label;
        btn.setAttribute('aria-pressed', String(state.activePricing === opt.key));
        btn.addEventListener('click', () => {
            state.activePricing = opt.key;
            syncFilterButtonsUI();
            filterAndRender();
        });
        group.appendChild(btn);
    });
}

function renderTopicFilters(resources) {
    const rail = document.getElementById('filterContainer');
    if (!rail) return;
    rail.innerHTML = '';

    const counts = new Map();
    resources.forEach((item) => {
        item.categories.forEach((cat) => {
            counts.set(cat, (counts.get(cat) || 0) + 1);
        });
    });

    // Sort by frequency descending, then alphabetically
    const sortedTopics = Array.from(counts.entries()).sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return a[0].localeCompare(b[0]);
    });

    // "All topics" chip
    const allChip = createTopicChip('All topics', resources.length, 'all', true);
    allChip.addEventListener('click', () => {
        state.activeCategories.clear();
        syncFilterButtonsUI();
        filterAndRender();
    });
    rail.appendChild(allChip);

    sortedTopics.forEach(([topic, count]) => {
        const chip = createTopicChip(topic, count, topic, false);
        chip.addEventListener('click', () => {
            toggleCategoryFilter(topic);
        });
        rail.appendChild(chip);
    });

    const toggleTopicsBtn = document.getElementById('toggleTopicsBtn');
    if (toggleTopicsBtn) {
        toggleTopicsBtn.hidden = sortedTopics.length <= 4;
    }
}

function createTopicChip(label, count, tagValue, isActive) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-chip${isActive ? ' active' : ''}`;
    btn.dataset.tag = tagValue;
    btn.setAttribute('aria-pressed', String(isActive));

    const labelSpan = document.createElement('span');
    labelSpan.textContent = label;

    const countSpan = document.createElement('span');
    countSpan.className = 'chip-count';
    countSpan.textContent = String(count);

    btn.append(labelSpan, countSpan);
    return btn;
}

function toggleCategoryFilter(topic) {
    if (state.activeCategories.has(topic)) {
        state.activeCategories.delete(topic);
    } else {
        state.activeCategories.add(topic);
    }
    syncFilterButtonsUI();
    filterAndRender();
}

function syncFilterButtonsUI() {
    document.querySelectorAll('#pricingFilterGroup .segment-btn').forEach((btn) => {
        const isActive = btn.dataset.pricing === state.activePricing;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });

    const hasCategories = state.activeCategories.size > 0;
    document.querySelectorAll('#filterContainer .filter-chip').forEach((btn) => {
        const tag = btn.dataset.tag;
        const isActive = tag === 'all' ? !hasCategories : state.activeCategories.has(tag);
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
    });
}

// ==========================================
// FILTERING & RENDERING
// ==========================================
function getFilteredResources() {
    return state.allResources.filter((item) => {
        if (state.showSavedOnly && !state.savedIds.has(item.id)) {
            return false;
        }

        if (state.activePricing !== 'all' && item.pricingKey !== state.activePricing) {
            return false;
        }

        if (state.activeCategories.size > 0) {
            const hasMatch = item.categories.some((cat) => state.activeCategories.has(cat));
            if (!hasMatch) return false;
        }

        if (state.searchTerm) {
            const haystack = [
                item.name,
                item.description,
                item.categories.join(' '),
                item.domain,
                item.pricingLabel,
            ]
                .join(' ')
                .toLowerCase();
            if (!haystack.includes(state.searchTerm)) {
                return false;
            }
        }

        return true;
    });
}

function filterAndRender({ animate = true } = {}) {
    const filtered = getFilteredResources();
    const hasActiveFilter =
        Boolean(state.searchTerm) ||
        state.activeCategories.size > 0 ||
        state.activePricing !== 'all' ||
        state.showSavedOnly;

    const resetBtn = document.getElementById('resetFiltersBtn');
    if (resetBtn) {
        resetBtn.hidden = !hasActiveFilter;
    }

    const total = state.allResources.length;
    const noun = total === 1 ? 'resource' : 'resources';
    if (hasActiveFilter) {
        updateStatusText(`Showing ${filtered.length} of ${total} ${noun}`);
    } else {
        updateStatusText(`${total} curated ${noun}`);
    }

    if (animate && typeof document.startViewTransition === 'function' && !prefersReducedMotion()) {
        document.startViewTransition(() => {
            renderResources(filtered, hasActiveFilter);
        });
    } else {
        renderResources(filtered, hasActiveFilter);
    }
}

function updateStatusText(message) {
    const statusEl = document.getElementById('resultsStatus');
    if (statusEl) {
        statusEl.textContent = message;
    }
}

function renderResources(items, hasActiveFilter) {
    const grid = document.getElementById('resourceGrid');
    if (!grid) return;
    grid.innerHTML = '';

    if (items.length === 0) {
        grid.appendChild(buildEmptyState(hasActiveFilter));
        return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
        fragment.appendChild(buildResourceCard(item));
    });
    grid.appendChild(fragment);
}

function buildResourceCard(item) {
    const card = document.createElement('article');
    card.className = 'resource-card';
    card.dataset.resourceId = item.id;
    card.style.setProperty('--brand-hue', String(item.hue));
    card.style.viewTransitionName = `card-${item.id}`;

    if (state.spotlightId === item.id) {
        card.classList.add('is-spotlight');
    }

    const spotlight = document.createElement('div');
    spotlight.className = 'card-spotlight';
    spotlight.setAttribute('aria-hidden', 'true');

    // Header
    const header = document.createElement('div');
    header.className = 'card-header';

    const iconWrapper = document.createElement('div');
    iconWrapper.className = 'resource-icon-wrapper';
    populateIconWrapper(iconWrapper, item);

    const titleBlock = document.createElement('div');
    titleBlock.className = 'card-title-block';

    const title = document.createElement('h2');
    title.className = 'resource-name';
    title.textContent = item.name;
    titleBlock.appendChild(title);

    if (item.displayHost) {
        const host = document.createElement('span');
        host.className = 'resource-domain';
        host.textContent = item.displayHost;
        titleBlock.appendChild(host);
    }

    const isSaved = state.savedIds.has(item.id);
    const bookmarkBtn = document.createElement('button');
    bookmarkBtn.type = 'button';
    bookmarkBtn.className = `bookmark-btn${isSaved ? ' is-saved' : ''}`;
    bookmarkBtn.setAttribute('aria-pressed', String(isSaved));
    bookmarkBtn.setAttribute('aria-label', isSaved ? `Remove ${item.name} from saved` : `Save ${item.name}`);
    bookmarkBtn.title = isSaved ? 'Remove bookmark' : 'Save resource';
    bookmarkBtn.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>';
    bookmarkBtn.addEventListener('click', () => toggleSavedResource(item, bookmarkBtn));

    header.append(iconWrapper, titleBlock, bookmarkBtn);

    // Description
    const desc = document.createElement('p');
    desc.className = 'resource-desc';
    desc.textContent = item.description;

    // Tags & Pricing
    const meta = document.createElement('div');
    meta.className = 'resource-meta';

    item.categories.forEach((cat) => {
        const tagBtn = document.createElement('button');
        tagBtn.type = 'button';
        tagBtn.className = 'resource-tag';
        tagBtn.textContent = cat;
        tagBtn.title = `Filter by ${cat}`;
        tagBtn.addEventListener('click', () => {
            if (!state.activeCategories.has(cat)) {
                state.activeCategories.add(cat);
                syncFilterButtonsUI();
                filterAndRender();
                showToast(`Filtered by ${cat}`);
            } else {
                toggleCategoryFilter(cat);
            }
        });
        meta.appendChild(tagBtn);
    });

    const pricingBadge = document.createElement('span');
    pricingBadge.className = `pricing-badge ${item.pricingClass}`;
    pricingBadge.textContent = item.pricingLabel;
    meta.appendChild(pricingBadge);

    // Actions
    const actions = document.createElement('div');
    actions.className = 'card-actions';

    if (item.url) {
        const visitLink = document.createElement('a');
        visitLink.className = 'resource-link';
        visitLink.href = item.url;
        visitLink.target = '_blank';
        visitLink.rel = 'noopener noreferrer';
        visitLink.setAttribute('aria-label', `Visit ${item.name} (opens in a new tab)`);

        const ctaLabel = document.createElement('span');
        ctaLabel.textContent = item.domain === 'play.google.com' ? 'Open on Google Play' : 'Visit resource';

        visitLink.appendChild(ctaLabel);
        visitLink.insertAdjacentHTML(
            'beforeend',
            '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>'
        );

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'copy-link-btn';
        copyBtn.setAttribute('aria-label', `Copy link for ${item.name}`);
        copyBtn.title = 'Copy link';
        copyBtn.innerHTML =
            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
        copyBtn.addEventListener('click', () => copyResourceLink(item));

        actions.append(visitLink, copyBtn);
    }

    card.append(spotlight, header, desc, meta, actions);
    attachCardTilt(card);
    return card;
}

function attachCardTilt(card) {
    if (!supportsFineHover()) return;

    let rafId = null;
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
            const normX = (x / rect.width - 0.5) * 2; // -1..1
            const normY = (y / rect.height - 0.5) * 2; // -1..1
            const maxDeg = 4;

            card.style.setProperty('--tilt-x', `${(-normY * maxDeg).toFixed(2)}deg`);
            card.style.setProperty('--tilt-y', `${(normX * maxDeg).toFixed(2)}deg`);
            card.style.setProperty('--mouse-x', `${x.toFixed(1)}px`);
            card.style.setProperty('--mouse-y', `${y.toFixed(1)}px`);
            rafId = null;
        });
    });

    card.addEventListener('mouseleave', () => {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
    });
}

function populateIconWrapper(wrapper, item) {
    // Use category icon immediately for Play Store / App Store links or missing domains
    if (!item.domain || item.domain === 'play.google.com' || item.domain === 'apps.apple.com') {
        wrapper.innerHTML = getCategoryIcon(item.categories.join(' '));
        return;
    }

    const img = document.createElement('img');
    img.className = 'resource-favicon';
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';

    img.onload = () => {
        // Google favicon service returns a 16x16 generic globe when no icon exists
        if (img.naturalWidth > 0 && img.naturalWidth <= 16 && img.src.includes('google.com/s2/favicons')) {
            wrapper.innerHTML = getCategoryIcon(item.categories.join(' '));
        }
    };

    img.onerror = () => {
        wrapper.innerHTML = getCategoryIcon(item.categories.join(' '));
    };

    img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(item.domain)}&sz=128`;
    wrapper.appendChild(img);
}

// ==========================================
// SAVED BOOKMARKS, COPY LINK & SPOTLIGHT
// ==========================================
function loadSavedIds() {
    try {
        const raw = localStorage.getItem(SAVED_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch (_) {
        return new Set();
    }
}

function persistSavedIds() {
    try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(state.savedIds)));
    } catch (_) {
        // Ignore storage quota / privacy mode errors
    }
}

function toggleSavedResource(item, btn) {
    const willSave = !state.savedIds.has(item.id);
    if (willSave) {
        state.savedIds.add(item.id);
        showToast(`Saved ${item.name}`);
    } else {
        state.savedIds.delete(item.id);
        showToast(`Removed ${item.name} from saved`);
    }

    persistSavedIds();
    updateSavedBadge();

    btn.classList.toggle('is-saved', willSave);
    btn.setAttribute('aria-pressed', String(willSave));
    btn.setAttribute('aria-label', willSave ? `Remove ${item.name} from saved` : `Save ${item.name}`);
    btn.title = willSave ? 'Remove bookmark' : 'Save resource';

    if (state.showSavedOnly) {
        filterAndRender();
    }
}

function updateSavedBadge() {
    const badge = document.getElementById('savedCountBadge');
    if (!badge) return;
    const count = state.savedIds.size;
    badge.textContent = String(count);
    badge.hidden = count === 0;
}

async function copyResourceLink(item) {
    if (!item.url) return;
    try {
        await navigator.clipboard.writeText(item.url);
        showToast(`Copied link for ${item.name}`);
    } catch (_) {
        const textarea = document.createElement('textarea');
        textarea.value = item.url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
        showToast(`Copied link for ${item.name}`);
    }
}

async function highlightRandomResource() {
    if (state.isRouletteRunning) return;

    const pool = getFilteredResources();
    const candidates = pool.length > 0 ? pool : state.allResources;
    if (candidates.length === 0) return;

    if (pool.length === 0) {
        resetAllFilters();
    }

    const different = candidates.filter((item) => item.id !== state.spotlightId);
    const list = different.length > 0 ? different : candidates;
    const pick = list[Math.floor(Math.random() * list.length)];

    const visibleCards = Array.from(document.querySelectorAll('.resource-card'));
    if (prefersReducedMotion() || visibleCards.length < 3) {
        finalizeSpotlight(pick, false);
        return;
    }

    state.isRouletteRunning = true;
    document.querySelectorAll('.resource-card.is-spotlight, .resource-card.is-roulette').forEach((el) => {
        el.classList.remove('is-spotlight', 'is-roulette');
    });

    const delays = [80, 105, 135, 175, 225];
    let prevCard = null;
    for (let i = 0; i < delays.length; i++) {
        const randomCard = visibleCards[Math.floor(Math.random() * visibleCards.length)];
        if (prevCard) prevCard.classList.remove('is-roulette');
        randomCard.classList.add('is-roulette');
        prevCard = randomCard;
        await new Promise((resolve) => setTimeout(resolve, delays[i]));
    }
    if (prevCard) prevCard.classList.remove('is-roulette');

    state.isRouletteRunning = false;
    finalizeSpotlight(pick, true);
}

function finalizeSpotlight(pick, celebrate) {
    state.spotlightId = pick.id;
    document.querySelectorAll('.resource-card.is-spotlight').forEach((el) => {
        el.classList.remove('is-spotlight');
    });

    const card = document.querySelector(`.resource-card[data-resource-id="${CSS.escape(pick.id)}"]`);
    if (card) {
        card.classList.add('is-spotlight');
        card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
        const link = card.querySelector('.resource-link');
        link?.focus({ preventScroll: true });
        if (celebrate) {
            setTimeout(() => spawnSparkleBurst(card), 180);
        }
        showToast(`Picked ${pick.name} for you`);
    } else {
        filterAndRender({ animate: false });
    }
}

function spawnSparkleBurst(targetEl) {
    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = Math.max(40, Math.min(window.innerHeight - 40, rect.top + rect.height * 0.35));

    const burst = document.createElement('div');
    burst.className = 'sparkle-burst';
    burst.style.left = `${cx}px`;
    burst.style.top = `${cy}px`;

    const isDark = getActiveTheme() === 'dark';
    const colors = isDark
        ? ['#e5aa3b', '#fcd34d', '#93c5fd', '#6ee7b7', '#f1f5f9']
        : ['#c98a1c', '#132238', '#2c5282', '#176b46', '#e5aa3b'];

    const count = 14;
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const dist = 62 + Math.random() * 58;
        const dot = document.createElement('span');
        dot.className = 'sparkle-dot';
        dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        dot.style.setProperty('--spark-color', colors[i % colors.length]);
        const size = 6 + Math.random() * 5;
        dot.style.width = `${size}px`;
        dot.style.height = `${size}px`;
        burst.appendChild(dot);
    }

    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 820);
}

let toastTimer;
function showToast(message) {
    const toast = document.getElementById('toastNotice');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 2400);
}

// ==========================================
// STATES & ICONS
// ==========================================
function renderSkeletons() {
    const grid = document.getElementById('resourceGrid');
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 6 })
        .map(
            () => `
        <div class="skeleton-card" aria-hidden="true">
            <div class="skeleton-header">
                <div class="skeleton-box skeleton-icon"></div>
                <div class="skeleton-box skeleton-title"></div>
            </div>
            <div class="skeleton-box skeleton-line"></div>
            <div class="skeleton-box skeleton-line short"></div>
            <div class="skeleton-box skeleton-btn"></div>
        </div>`
        )
        .join('');
}

function buildEmptyState(hasActiveFilter) {
    const panel = document.createElement('div');
    panel.className = 'state-panel';

    const icon = document.createElement('div');
    icon.className = 'state-icon';
    icon.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';

    const title = document.createElement('h2');
    title.className = 'state-title';
    title.textContent = state.showSavedOnly
        ? 'No saved resources yet'
        : 'No matching resources found';

    const desc = document.createElement('p');
    desc.className = 'state-desc';
    desc.textContent = state.showSavedOnly
        ? 'Tap the bookmark icon on any resource card to keep your favorites handy here.'
        : 'Try another search term or clear your active filters to see all available tools.';

    panel.append(icon, title, desc);

    if (hasActiveFilter) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'state-action-btn';
        btn.textContent = 'Reset all filters';
        btn.addEventListener('click', resetAllFilters);
        panel.appendChild(btn);
    }

    return panel;
}

function showError(error) {
    updateStatusText('Could not load resources');
    const grid = document.getElementById('resourceGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const panel = document.createElement('div');
    panel.className = 'state-panel is-error';

    const icon = document.createElement('div');
    icon.className = 'state-icon';
    icon.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>';

    const title = document.createElement('h2');
    title.className = 'state-title';
    title.textContent = 'Unable to load the resource library';

    const desc = document.createElement('p');
    desc.className = 'state-desc';
    desc.textContent = error?.message || 'Please check your internet connection and try again.';

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'state-action-btn';
    retryBtn.textContent = 'Try again';
    retryBtn.addEventListener('click', init);

    panel.append(icon, title, desc, retryBtn);
    grid.appendChild(panel);
    console.error(error);
}

function getCategoryIcon(categoryString) {
    const lower = String(categoryString || '').toLowerCase();

    if (/\bai\b/.test(lower)) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z"></path><path d="M5 17l.8 1.9L7.7 19.7l-1.9.8L5 22l-.8-1.5L2.3 19.7l1.9-.8L5 17z"></path></svg>';
    }
    if (lower.includes('speaking') || lower.includes('pronunciation')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
    }
    if (lower.includes('listening') || lower.includes('audio') || lower.includes('podcast')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>';
    }
    if (lower.includes('video') || lower.includes('youtube') || lower.includes('movie')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
    }
    if (lower.includes('game') || lower.includes('gamif')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="6" y1="12" x2="10" y2="12"></line><line x1="8" y1="10" x2="8" y2="14"></line><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line><rect x="2" y="6" width="20" height="12" rx="2"></rect></svg>';
    }
    if (lower.includes('mobile') || lower.includes('app')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>';
    }
    if (lower.includes('poll') || lower.includes('survey')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>';
    }
    if (lower.includes('writing') || lower.includes('grammar') || lower.includes('spelling') || lower.includes('phonics')) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path><path d="M2 2l7.586 7.586"></path></svg>';
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>';
}
