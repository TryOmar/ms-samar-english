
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

        // Extract and render filters
        const categories = extractTags(data, 'category');
        const pricingTypes = extractTags(data, 'pricing');

        renderFilters(categories, 'category');
        renderFilters(pricingTypes, 'pricing');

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

function renderFilters(tags, type) {
    const containerId = type === 'category' ? 'categoryFilter' : 'pricingFilter';
    let container = document.getElementById(containerId);

    if (!container) {
        const parent = document.getElementById('filterContainer');
        const wrapper = document.createElement('div');
        wrapper.className = 'filter-group-wrapper';
        wrapper.innerHTML = `<h3>${type === 'category' ? 'Categories' : 'Pricing'}</h3><div id="${containerId}" class="filter-group"></div>`;
        parent.appendChild(wrapper);
        container = wrapper.querySelector('.filter-group');
    }

    container.innerHTML = '';

    // "All" chip
    const allChip = document.createElement('div');
    allChip.className = 'filter-chip active';
    allChip.textContent = 'All';
    allChip.dataset.tag = 'all';
    allChip.onclick = () => toggleFilter('all', allChip, type);
    container.appendChild(allChip);

    tags.forEach(tag => {
        const chip = document.createElement('div');
        chip.className = 'filter-chip';
        chip.textContent = tag;
        chip.dataset.tag = tag;
        chip.onclick = () => toggleFilter(tag, chip, type);
        container.appendChild(chip);
    });
}

function toggleFilter(tag, chipElement, type) {
    const activeSet = type === 'category' ? activeCategoryFilters : activePricingFilters;
    const containerId = type === 'category' ? 'categoryFilter' : 'pricingFilter';
    const allChip = document.querySelector(`#${containerId} .filter-chip[data-tag="all"]`);

    if (tag === 'all') {
        activeSet.clear();
        document.querySelectorAll(`#${containerId} .filter-chip`).forEach(c => c.classList.remove('active'));
        allChip.classList.add('active');
    } else {
        if (activeSet.size === 0) {
            allChip.classList.remove('active');
        }

        if (activeSet.has(tag)) {
            activeSet.delete(tag);
            chipElement.classList.remove('active');
        } else {
            activeSet.add(tag);
            chipElement.classList.add('active');
        }

        if (activeSet.size === 0) {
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
        const pricingText = (item.pricing || 'Free').trim();
        const lowerPricing = pricingText.toLowerCase();

        let pricingClass = 'pricing-paid';
        if (lowerPricing === 'free') {
            pricingClass = 'pricing-free';
        } else if (lowerPricing.includes('partial') || lowerPricing.includes('freemium')) {
            pricingClass = 'pricing-partial';
        }

        card.innerHTML = `
            <div class="resource-meta">
                <span class="resource-category">${item.category || 'General'}</span>
                <span class="resource-pricing ${pricingClass}">${pricingText}</span>
            </div>
            <h3 class="resource-name">${item.name}</h3>
            <p class="resource-desc">${item.description || 'No description available.'}</p>
            <a href="${link}" target="_blank" rel="noopener noreferrer" class="resource-link">
                Visit Resource
            </a>
        `;

        grid.appendChild(card);
    });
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
