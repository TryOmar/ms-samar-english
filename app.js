
// ==========================================
// PARTICLE SYSTEM - Interactive Background
// ==========================================
class ParticleSystem {
    constructor() {
        this.canvas = document.getElementById('particleCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.mouse = { x: null, y: null, radius: 80 };
        // Responsive particle count - less on mobile
        const isMobile = window.innerWidth <= 768;
        this.particleCount = isMobile ? 1200 : 4000;
        this.colors = ['#1a365d', '#2c5282', '#d69e2e', '#38a169', '#718096'];
        
        this.init();
        this.animate();
        this.setupEventListeners();
    }
    
    init() {
        this.resize();
        this.createParticles();
    }
    
    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }
    
    createParticles() {
        this.particles = [];
        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push(new Particle(this));
        }
    }
    
    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.resize();
            this.createParticles();
        });
        
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
        
        window.addEventListener('mouseout', () => {
            this.mouse.x = null;
            this.mouse.y = null;
        });
        
        // Touch support for mobile
        window.addEventListener('touchmove', (e) => {
            if (e.touches[0]) {
                this.mouse.x = e.touches[0].clientX;
                this.mouse.y = e.touches[0].clientY;
            }
        }, { passive: true });
        
        window.addEventListener('touchend', () => {
            this.mouse.x = null;
            this.mouse.y = null;
        });
    }
    
    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        for (let particle of this.particles) {
            particle.update();
            particle.draw();
        }
        
        requestAnimationFrame(() => this.animate());
    }
}

class Particle {
    constructor(system) {
        this.system = system;
        this.ctx = system.ctx;
        this.canvas = system.canvas;
        
        this.x = Math.random() * this.canvas.width;
        this.y = Math.random() * this.canvas.height;
        this.baseX = this.x;
        this.baseY = this.y;
        
        this.size = Math.random() * 1.5 + 0.5; // Very small particles (0.5 - 2px)
        this.density = Math.random() * 30 + 10; // How strongly it reacts to mouse
        
        this.color = system.colors[Math.floor(Math.random() * system.colors.length)];
        this.alpha = Math.random() * 0.5 + 0.3;
        
        // Subtle floating motion
        this.vx = (Math.random() - 0.5) * 0.3;
        this.vy = (Math.random() - 0.5) * 0.3;
        this.angle = Math.random() * Math.PI * 2;
        this.angleSpeed = Math.random() * 0.01 + 0.005;
        this.floatRadius = Math.random() * 2 + 1;
    }
    
    update() {
        const mouse = this.system.mouse;
        
        // Subtle floating animation
        this.angle += this.angleSpeed;
        const floatX = Math.cos(this.angle) * this.floatRadius;
        const floatY = Math.sin(this.angle) * this.floatRadius;
        
        // Mouse interaction - particles flee from cursor
        if (mouse.x !== null && mouse.y !== null) {
            const dx = mouse.x - this.x;
            const dy = mouse.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < mouse.radius) {
                const force = (mouse.radius - distance) / mouse.radius;
                const forceDirectionX = dx / distance;
                const forceDirectionY = dy / distance;
                
                // Push particle away from mouse
                const moveX = forceDirectionX * force * this.density;
                const moveY = forceDirectionY * force * this.density;
                
                this.x -= moveX;
                this.y -= moveY;
            } else {
                // Smoothly return to base position with floating
                const targetX = this.baseX + floatX;
                const targetY = this.baseY + floatY;
                this.x += (targetX - this.x) * 0.03;
                this.y += (targetY - this.y) * 0.03;
            }
        } else {
            // No mouse - gentle floating only
            const targetX = this.baseX + floatX;
            const targetY = this.baseY + floatY;
            this.x += (targetX - this.x) * 0.05;
            this.y += (targetY - this.y) * 0.05;
        }
    }
    
    draw() {
        this.ctx.save();
        this.ctx.globalAlpha = this.alpha;
        this.ctx.fillStyle = this.color;
        this.ctx.beginPath();
        this.ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
    }
}

// Initialize particle system when DOM is ready
let particleSystem;
document.addEventListener('DOMContentLoaded', () => {
    particleSystem = new ParticleSystem();
});

// ==========================================
// MAIN APPLICATION CODE
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    init();
    setupMobileScrollColorTrigger();
    setupScrollAnimations();
    setupParallaxEffect();
});

// Parallax effect for background
function setupParallaxEffect() {
    const isMobile = window.innerWidth <= 768;
    let ticking = false;
    
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                const scrolled = window.pageYOffset;
                const header = document.querySelector('.main-header');
                
                if (header) {
                    if (!isMobile) {
                        // Desktop: parallax with fade
                        header.style.transform = `translateY(${scrolled * 0.3}px)`;
                        header.style.opacity = Math.max(0, 1 - scrolled / 400);
                    } else {
                        // Mobile: subtle fade only
                        header.style.opacity = Math.max(0.3, 1 - scrolled / 500);
                    }
                }
                ticking = false;
            });
            ticking = true;
        }
    }, { passive: true });
}

// Scroll animations for cards and elements
function setupScrollAnimations() {
    const isMobile = window.innerWidth <= 768;
    
    const observerOptions = {
        threshold: isMobile ? 0.05 : 0.1,
        rootMargin: isMobile ? '0px 0px -50px 0px' : '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                // Add stagger delay for cards - faster on mobile
                const staggerDelay = isMobile ? index * 30 : index * 50;
                setTimeout(() => {
                    entry.target.style.animationPlayState = 'running';
                    entry.target.classList.add('animate-in');
                    
                    // Add subtle bounce effect on mobile
                    if (isMobile) {
                        entry.target.style.animation = 'mobileSlideIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards';
                    }
                }, staggerDelay);
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe cards when they're added to the DOM
    const observeNewCards = () => {
        const cards = document.querySelectorAll('.resource-card:not(.animate-in)');
        cards.forEach((card, idx) => {
            card.style.animationPlayState = 'paused';
            // Add stagger to initial cards on page load
            if (isMobile) {
                card.style.animationDelay = `${idx * 0.1}s`;
            }
            observer.observe(card);
        });
    };

    // Animate filter chips with stagger
    const animateFilterChips = () => {
        const chips = document.querySelectorAll('.filter-chip');
        chips.forEach((chip, idx) => {
            chip.style.animationDelay = `${0.9 + idx * 0.05}s`;
        });
    };

    // Initial observation
    setTimeout(observeNewCards, 100);
    setTimeout(animateFilterChips, 100);

    // Re-observe when filters change
    const originalRender = window.renderResources;
    if (originalRender) {
        window.renderResources = function(items) {
            originalRender(items);
            setTimeout(observeNewCards, 50);
        };
    }
}

// Mobile scroll trigger for card coloring
function setupMobileScrollColorTrigger() {
    // Only apply on mobile devices
    const isMobile = window.innerWidth <= 768;
    if (!isMobile) return;

    let lastScrollY = window.scrollY;
    let lastScrollTime = Date.now();
    let scrollVelocity = 0;

    function updateCardColors() {
        const cards = document.querySelectorAll('.resource-card');
        const viewportTop = window.scrollY;
        const viewportCenter = viewportTop + (window.innerHeight / 3);
        
        // Calculate scroll velocity (pixels per millisecond)
        const currentTime = Date.now();
        const timeDelta = currentTime - lastScrollTime;
        const scrollDelta = Math.abs(viewportTop - lastScrollY);
        scrollVelocity = timeDelta > 0 ? scrollDelta / timeDelta : 0;
        
        lastScrollY = viewportTop;
        lastScrollTime = currentTime;
        
        let closestCard = null;
        let closestDistance = Infinity;

        // Find the card closest to the top third of viewport
        cards.forEach(card => {
            const rect = card.getBoundingClientRect();
            const cardTop = rect.top + viewportTop;
            const cardCenter = cardTop + (rect.height / 2);
            const distance = Math.abs(cardCenter - viewportCenter);

            if (rect.top < window.innerHeight && rect.bottom > 0) {
                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestCard = card;
                }
            }
        });

        // Remove colored class from all cards first
        cards.forEach(card => card.classList.remove('colored'));

        // Calculate transition duration based on scroll speed
        // Fast scroll = short duration (100ms), slow scroll = longer duration (500ms)
        const minDuration = 100;
        const maxDuration = 500;
        const velocityThreshold = 2; // pixels per ms
        
        let duration = maxDuration - (scrollVelocity / velocityThreshold) * (maxDuration - minDuration);
        duration = Math.max(minDuration, Math.min(maxDuration, duration));

        // Add colored class to the closest card and set dynamic transition
        if (closestCard && closestDistance < 300) {
            closestCard.style.setProperty('--transition-duration', `${duration}ms`);
            // Apply colored class immediately - no delay
            requestAnimationFrame(() => {
                closestCard.classList.add('colored');
            });
        }
    }

    // Update on scroll
    let scrollTimeout;
    window.addEventListener('scroll', () => {
        clearTimeout(scrollTimeout);
        updateCardColors();
        scrollTimeout = setTimeout(updateCardColors, 50);
    }, { passive: true });

    // Initial check
    setTimeout(updateCardColors, 300);

    // Re-check when filters are applied
    const originalRender = window.renderResources;
    if (originalRender) {
        window.renderResources = function (items) {
            originalRender(items);
            setTimeout(updateCardColors, 300);
        };
    }
}

const SHEET_ID = '1sv3u28K_GZgOdbuWWKI9FGNw_V-HgY7fh7U7n2BSnG8';
const API_KEY = 'AIzaSyCeHpaKdtMFln7tpZefeNluAfwvPlQbzjk';
const SHEET_NAME = 'Sheet1';
const API_URL = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}?key=${API_KEY}`;

// State
let allResources = [];
let activeCategoryFilters = new Set();
let activePricingFilters = new Set();
let currentSearchTerm = '';

async function init() {
    try {
        const data = await fetchResources();
        allResources = data;

        // Extract filters
        const categories = extractTags(data, 'category');
        const pricingTypes = extractTags(data, 'pricing');

        // Render merged filters
        renderMergedFilters(categories, pricingTypes);

        // Initial render
        filterAndRender();

        // Setup search listener
        setupSearch();
    } catch (error) {
        showError(error);
    }
}

async function fetchResources() {
    const response = await fetch(API_URL);
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error.message || 'Failed to fetch data from Google API');
    }
    const json = await response.json();
    return parseSheetData(json.values);
}

function parseSheetData(rows) {
    if (!rows || rows.length === 0) return [];

    // The first row contains headers
    const headers = rows[0];
    const data = [];

    for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length === 0) continue;

        const entry = {};
        // Map headers to keys
        headers.forEach((header, index) => {
            let key = header.toLowerCase();
            if (key.includes('website')) key = 'name';
            else if (key.includes('url')) key = 'url';
            else if (key.includes('category')) key = 'category';
            else if (key.includes('description')) key = 'description';
            else if (key.includes('pricing')) key = 'pricing';

            entry[key] = row[index] || '';
        });

        // Only add if it has a name
        if (entry.name) {
            data.push(entry);
        }
    }
    return data;
}

function extractTags(items, field) {
    const tags = new Set();
    items.forEach(item => {
        const value = item[field];
        if (!value) return;

        // Categories can be split, pricing usually isn't but let's be safe
        const parts = field === 'category' ? value.split(/\s*\/\s*|\s*,\s*/) : [value];
        parts.forEach(part => {
            if (part && part.trim()) tags.add(part.trim());
        });
    });
    return Array.from(tags).sort();
}

function renderMergedFilters(categories, pricingTypes) {
    const parent = document.getElementById('filterContainer');
    parent.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'filter-group';
    container.id = 'mainFilterGroup';
    parent.appendChild(container);

    // "All" chip
    const allChip = document.createElement('div');
    allChip.className = 'filter-chip active';
    allChip.textContent = 'All';
    allChip.dataset.tag = 'all';
    allChip.onclick = () => toggleFilter('all', allChip, null);
    container.appendChild(allChip);

    // Render Categories
    categories.forEach(tag => {
        const chip = document.createElement('div');
        chip.className = 'filter-chip';
        chip.textContent = tag;
        chip.dataset.tag = tag;
        chip.onclick = () => toggleFilter(tag, chip, 'category');
        container.appendChild(chip);
    });

    // Render Pricing
    pricingTypes.forEach(tag => {
        const chip = document.createElement('div');
        chip.className = 'filter-chip';
        // Kept neutral as requested
        chip.textContent = tag;
        chip.dataset.tag = tag;
        chip.onclick = () => toggleFilter(tag, chip, 'pricing');
        container.appendChild(chip);
    });
}

function toggleFilter(tag, chipElement, type) {
    const allChip = document.querySelector('#mainFilterGroup .filter-chip[data-tag="all"]');
    const allChips = document.querySelectorAll('#mainFilterGroup .filter-chip');

    if (tag === 'all') {
        activeCategoryFilters.clear();
        activePricingFilters.clear();
        allChips.forEach(c => c.classList.remove('active'));
        allChip.classList.add('active');
    } else {
        const activeSet = type === 'category' ? activeCategoryFilters : activePricingFilters;

        // Remove 'active' from All chip since we are selecting a specific filter
        if (activeCategoryFilters.size === 0 && activePricingFilters.size === 0) {
            allChip.classList.remove('active');
        }

        if (activeSet.has(tag)) {
            activeSet.delete(tag);
            chipElement.classList.remove('active');
        } else {
            activeSet.add(tag);
            chipElement.classList.add('active');
        }

        // Check if everything is cleared
        if (activeCategoryFilters.size === 0 && activePricingFilters.size === 0) {
            allChip.classList.add('active');
        }
    }

    filterAndRender();
}

function setupSearch() {
    const input = document.getElementById('searchInput');
    input.addEventListener('input', (e) => {
        currentSearchTerm = e.target.value.toLowerCase();
        filterAndRender();
    });
}

function filterAndRender() {
    const filtered = allResources.filter(item => {
        // 1. Text Search
        const matchesSearch = !currentSearchTerm ||
            (item.name && item.name.toLowerCase().includes(currentSearchTerm)) ||
            (item.description && item.description.toLowerCase().includes(currentSearchTerm)) ||
            (item.category && item.category.toLowerCase().includes(currentSearchTerm));

        // 2. Category Filter
        let matchesCategory = true;
        if (activeCategoryFilters.size > 0) {
            const itemTags = item.category.split(/\s*\/\s*|\s*,\s*/).map(t => t.trim());
            matchesCategory = itemTags.some(tag => activeCategoryFilters.has(tag));
        }

        // 3. Pricing Filter
        let matchesPricing = true;
        if (activePricingFilters.size > 0) {
            matchesPricing = activePricingFilters.has(item.pricing || 'Free');
        }

        return matchesSearch && matchesCategory && matchesPricing;
    });

    renderResources(filtered);
}

function renderResources(items) {
    const grid = document.getElementById('resourceGrid');
    grid.innerHTML = '';

    if (items.length === 0) {
        grid.innerHTML = `
            <div class="loading-state">
                <p>No resources match your filters.</p>
            </div>
        `;
        return;
    }

    items.forEach(item => {
        // Skip empty rows
        if (!item.name) return;

        const card = document.createElement('div');
        card.className = 'resource-card';
        card.style.animationDelay = `${Math.random() * 0.5}s`; // Staggered animation

        // Ensure URL has protocol
        let link = item.url;
        if (link && !link.startsWith('http')) {
            link = 'https://' + link;
        }

        // Professional Pricing Badge Logic
        let pricingText = (item.pricing || 'Free').trim();
        const lowerPricing = pricingText.toLowerCase();

        let pricingClass = 'pricing-paid';
        if (lowerPricing === 'free') {
            pricingClass = 'pricing-free';
        } else if (lowerPricing.includes('partial') || lowerPricing.includes('freemium')) {
            pricingClass = 'pricing-partial';
            pricingText = 'Partial Free'; // Updated Name
        }

        // ... existing link logic ...

        let brandHue = 215; // Default Blue
        let iconContent;

        try {
            if (link) {
                const urlObj = new URL(link);
                const domain = urlObj.hostname;
                // brandHue = getDomainHue(domain); // Removed to prevent random orange fallback

                // Smart Favicon
                iconContent = `<img src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" alt="${item.name}" class="resource-favicon">`;
            } else {
                iconContent = getCategoryIcon(item.category);
            }
        } catch (e) {
            iconContent = getCategoryIcon(item.category);
        }

        card.style.setProperty('--brand-hue', brandHue); // Smart Variable

        card.innerHTML = `
            <div class="resource-header-row">
                <div class="resource-icon-wrapper">
                    ${iconContent}
                </div>
                <h3 class="resource-name">${item.name}</h3>
            </div>
            <p class="resource-desc">${item.description || 'No description available.'}</p>
            <a href="${link}" target="_blank" rel="noopener noreferrer" class="resource-link">
                Visit Resource
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 8px;"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
            </a>
            <div class="resource-meta">
                ${item.category.split(/\s*[\/,]\s*/).filter(t => t.trim()).map(tag =>
            `<span class="resource-category">${tag}</span>`
        ).join('')}
                <span class="resource-category ${pricingClass}">${pricingText}</span>
            </div>
        `;

        if (link) {
            // Need to append first to querySelector
            grid.appendChild(card);

            // Now handle the image logic (Color Extraction)
            // We use unavatar.io because it supports CORS, which allows ColorThief to work.
            const domain = new URL(link).hostname;
            // Create image element programmatically to ensure we catch onload event correctly
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.className = "resource-favicon";
            img.alt = item.name;

            img.onload = function () {
                try {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    // Use natural dimensions to get accurate pixel data
                    canvas.width = img.naturalWidth || 50;
                    canvas.height = img.naturalHeight || 50;
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const data = imageData.data;

                    const colorCount = {};
                    let totalBrightness = 0;
                    let pixelCount = 0;

                    for (let i = 0; i < data.length; i += 4) {
                        const r = data[i];
                        const g = data[i + 1];
                        const b = data[i + 2];
                        const alpha = data[i + 3];

                        if (alpha < 128) continue; // skip transparent pixels

                        // Ignore strictly white/near-white backgrounds
                        if (r > 245 && g > 245 && b > 245) continue;

                        // For brightness calc
                        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
                        totalBrightness += brightness;
                        pixelCount++;

                        const key = `${r},${g},${b}`;
                        colorCount[key] = (colorCount[key] || 0) + 1;
                    }

                    // Smart Background Logic (Light/Dark Icon)
                    const avgBrightness = pixelCount > 0 ? totalBrightness / pixelCount : 255;
                    const iconWrapper = card.querySelector('.resource-icon-wrapper');
                    if (iconWrapper) {
                        if (avgBrightness > 200) {
                            // Very light icon -> needs dark background
                            iconWrapper.classList.add('bg-dark');
                        } else {
                            // Default clean white/light background
                            iconWrapper.classList.remove('bg-dark');
                            iconWrapper.classList.add('bg-light');
                        }
                    }

                    // Sort to find dominant color
                    const sortedColors = Object.entries(colorCount).sort((a, b) => b[1] - a[1]);

                    if (sortedColors.length > 0) {
                        const dominantColorKey = sortedColors[0][0]; // "r,g,b"
                        const [r, g, b] = dominantColorKey.split(',').map(Number);

                        const hsl = rgbToHsl(r, g, b); // [h, s, l]

                        // CHECK: If saturation is very low, it's black/gray/white.
                        // We don't want "Red" (Hue 0) or muddy colors. 
                        // Fallback to our nice Navy Blue (215) if it's achromatic.
                        if (hsl[1] < 15) {
                            card.style.setProperty('--brand-hue', 215);
                        } else {
                            card.style.setProperty('--brand-hue', hsl[0]);
                        }
                    }
                } catch (e) {
                    console.warn('Color extract failed', e);
                }
            };

            img.onerror = function () {
                // Return to category icon if fetch fails
                const wrapper = card.querySelector('.resource-icon-wrapper');
                if (wrapper) wrapper.innerHTML = getCategoryIcon(item.category);
                // Keep the hash-based color fallback
            };

            img.src = `https://unavatar.io/${domain}?fallback=false`;

            // Insert into the wrapper
            const wrapper = card.querySelector('.resource-icon-wrapper');
            if (wrapper) {
                wrapper.innerHTML = '';
                wrapper.appendChild(img);
            }
        } else {
            grid.appendChild(card);
        }
    });
}

function rgbToHsl(r, g, b) {
    r /= 255, g /= 255, b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
        h = s = 0; // achromatic
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

// Generate a consistent hue (0-360) from a string
function getDomainHue(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash % 360);
}

function getCategoryIcon(categoryString) {
    const lower = categoryString.toLowerCase();

    // Default Icon (Book/Resource)
    let icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>';

    if (lower.includes('speaking') || lower.includes('pronunciation')) {
        // Mic
        icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
    } else if (lower.includes('listening') || lower.includes('audio') || lower.includes('podcast')) {
        // Headphones
        icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>';
    } else if (lower.includes('video') || lower.includes('youtube') || lower.includes('movie')) {
        // Play Button
        icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
    } else if (lower.includes('game') || lower.includes('interact')) {
        // Gamepad
        icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="12" x2="10" y2="12"></line><line x1="8" y1="10" x2="8" y2="14"></line><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line><rect x="2" y="6" width="20" height="12" rx="2"></rect></svg>';
    } else if (lower.includes('ai') && lower.length < 5) { // "AI" check
        // CPU/Sparkles
        icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" ry="2"></rect><rect x="9" y="9" width="6" height="6"></rect><line x1="9" y1="1" x2="9" y2="4"></line><line x1="15" y1="1" x2="15" y2="4"></line><line x1="9" y1="20" x2="9" y2="23"></line><line x1="15" y1="20" x2="15" y2="23"></line><line x1="20" y1="9" x2="23" y2="9"></line><line x1="20" y1="14" x2="23" y2="14"></line><line x1="1" y1="9" x2="4" y2="9"></line><line x1="1" y1="14" x2="4" y2="14"></line></svg>';
    } else if (lower.includes('writing') || lower.includes('grammar')) {
        // Pen tool
        icon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path><path d="M2 2l7.586 7.586"></path><circle cx="11" cy="11" r="2"></circle></svg>';
    }

    return icon;

}

function showError(error) {
    const grid = document.getElementById('resourceGrid');
    grid.innerHTML = `
        <div class="loading-state">
            <p style="color: #e53e3e;">Unable to load resources. Please try again later.</p>
            <p style="font-size: 0.8rem; margin-top: 0.5rem;">${error.message}</p>
        </div>
    `;
    console.error(error);
}
