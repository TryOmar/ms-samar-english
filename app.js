
document.addEventListener('DOMContentLoaded', () => {
    init();
});

const SHEET_ID = '1sv3u28K_GZgOdbuWWKI9FGNw_V-HgY7fh7U7n2BSnG8';
const API_KEY = 'AIzaSyCeHpaKdtMFln7tpZefeNluAfwvPlQbzjk';
const SHEET_NAME = 'Sheet1';
const API_URL = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${SHEET_NAME}?key=${API_KEY}`;

// State
let allResources = [];
let activeFilters = new Set();
let currentSearchTerm = '';

async function init() {
    try {
        const data = await fetchResources();
        allResources = data;

        // Extract and render filters first
        const tags = extractTags(data);
        renderFilters(tags);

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

            entry[key] = row[index] || '';
        });

        // Only add if it has a name
        if (entry.name) {
            data.push(entry);
        }
    }
    return data;
}

function extractTags(items) {
    const tags = new Set();
    items.forEach(item => {
        if (!item.category) return;
        // Split by " / " or just "/" or ","
        const parts = item.category.split(/\s*\/\s*|\s*,\s*/);
        parts.forEach(part => {
            if (part.trim()) tags.add(part.trim());
        });
    });
    return Array.from(tags).sort();
}

function renderFilters(tags) {
    const container = document.getElementById('filterContainer');
    container.innerHTML = '';

    // "All" chip (effectively clears filters)
    const allChip = document.createElement('div');
    allChip.className = 'filter-chip active'; // Default active
    allChip.textContent = 'All';
    allChip.dataset.tag = 'all';
    allChip.onclick = () => toggleFilter('all', allChip);
    container.appendChild(allChip);

    tags.forEach(tag => {
        const chip = document.createElement('div');
        chip.className = 'filter-chip';
        chip.textContent = tag;
        chip.dataset.tag = tag;
        chip.onclick = () => toggleFilter(tag, chip);
        container.appendChild(chip);
    });
}

function toggleFilter(tag, chipElement) {
    const allChip = document.querySelector('.filter-chip[data-tag="all"]');

    if (tag === 'all') {
        // Clear all filters
        activeFilters.clear();
        // Reset visual state
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        allChip.classList.add('active');
    } else {
        // If "All" was active, deactivate it
        if (activeFilters.size === 0) {
            allChip.classList.remove('active');
        }

        if (activeFilters.has(tag)) {
            activeFilters.delete(tag);
            chipElement.classList.remove('active');
        } else {
            activeFilters.add(tag);
            chipElement.classList.add('active');
        }

        // If no filters left, reactivate "All"
        if (activeFilters.size === 0) {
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
        // 1. Text Search Filter
        const matchesSearch = !currentSearchTerm ||
            (item.name && item.name.toLowerCase().includes(currentSearchTerm)) ||
            (item.description && item.description.toLowerCase().includes(currentSearchTerm)) ||
            (item.category && item.category.toLowerCase().includes(currentSearchTerm));

        // 2. Tag Filter
        // If activeFilters is empty, we show all (technically "All" mode)
        // If activeFilters has items, the resource must match AT LEAST ONE of the selected tags (OR logic)
        // OR strict AND logic? Usually for categories "OR" is better for exploration, but "AND" is better for narrowing.
        // Given the data "Listening / Vocabulary", a user clicking "Listening" expects to see it.
        // Let's do: If filters are selected, Item must contain at least one of the active tags.

        let matchesTags = true;
        if (activeFilters.size > 0) {
            // Check if item categories overlap with active filters
            const itemTags = item.category.split(/\s*\/\s*|\s*,\s*/).map(t => t.trim());
            matchesTags = itemTags.some(tag => activeFilters.has(tag));
        }

        return matchesSearch && matchesTags;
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

        card.innerHTML = `
            <span class="resource-category">${item.category || 'General'}</span>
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
