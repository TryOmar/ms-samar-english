
document.addEventListener('DOMContentLoaded', () => {
    init();
});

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

        card.innerHTML = `
            <div class="resource-header-row">
                <div class="resource-icon-wrapper">
                    ${getCategoryIcon(item.category)}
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

        grid.appendChild(card);
    });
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
