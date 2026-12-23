
import { config } from './config.js';
import { products } from './products.js';

// Estado
const state = {
    cart: JSON.parse(localStorage.getItem('barbosa_cart')) || {},
    filterCategory: 'todos',
    filterAudience: 'todos',
    searchQuery: '',
    heroIndex: 0,
    toastTimeout: null
};

const featuredProducts = products.filter(p => p.featured);

// Formatação
const formatPrice = (price) => price === null ? 'Sob consulta' : `R$ ${price.toFixed(2).replace('.', ',')}`;

// Elementos DOM
const elements = {
    catalogContent: document.getElementById('catalog-content'),
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('clear-search'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    cartBadge: document.getElementById('cart-badge'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartOverlay: document.getElementById('cart-overlay'),
    cartItems: document.getElementById('cart-items'),
    cartTotal: document.getElementById('cart-total-value'),
    toast: document.getElementById('toast'),
    differentialsGrid: document.getElementById('differentials-grid'),
    currentYear: document.getElementById('current-year'),
    backToTop: document.getElementById('back-to-top'),
    heroImg: document.getElementById('hero-img'),
    heroName: document.getElementById('hero-name'),
    heroBrand: document.getElementById('hero-brand'),
    heroIndicators: document.getElementById('hero-indicators')
};

// Inicialização
function init() {
    elements.currentYear.textContent = new Date().getFullYear();
    renderDifferentials();
    renderHeroIndicators();
    startHeroCarousel();
    setupEventListeners();
    updateCartUI();
    renderCatalog();
}

// Hero Carousel
function updateHero() {
    if (featuredProducts.length === 0) return;
    const p = featuredProducts[state.heroIndex];
    elements.heroImg.src = p.image;
    elements.heroName.textContent = p.name;
    elements.heroBrand.textContent = p.brand;
    
    document.querySelectorAll('.indicator').forEach((ind, idx) => {
        ind.classList.toggle('active', idx === state.heroIndex);
    });
}
function renderHeroIndicators() {
    elements.heroIndicators.innerHTML = featuredProducts.map((_, i) => 
        `<button class="indicator ${i === 0 ? 'active' : ''}" aria-label="Slide ${i+1}" data-index="${i}"></button>`
    ).join('');
    
    document.querySelectorAll('.indicator').forEach(ind => {
        ind.addEventListener('click', (e) => {
            state.heroIndex = parseInt(e.target.dataset.index);
            updateHero();
        });
    });
}
function startHeroCarousel() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) {
        setInterval(() => {
            state.heroIndex = (state.heroIndex + 1) % featuredProducts.length;
            updateHero();
        }, config.carouselInterval);
    }
    updateHero();
}

// Catálogo & Filtros
function renderCatalog() {
    let filtered = products.filter(p => {
        const matchCat = state.filterCategory === 'todos' || p.category === state.filterCategory;
        const matchAud = state.filterAudience === 'todos' || p.audience === state.filterAudience;
        const q = state.searchQuery.toLowerCase();
        const matchSearch = q === '' || 
                            p.name.toLowerCase().includes(q) || 
                            p.brand.toLowerCase().includes(q) ||
                            (p.notes && Object.values(p.notes).some(n => n.toLowerCase().includes(q)));
        return matchCat && matchAud && matchSearch;
    });

    if (filtered.length === 0) {
        elements.catalogContent.innerHTML = `<p class="empty-cart-msg">Nenhum produto encontrado para os filtros selecionados.</p>`;
        return;
    }

    // Agrupar por categoria
    const groups = {};
    filtered.forEach(p => {
        const catName = p.category === 'arabes' ? 'Perfumes árabes' : 
                        p.category === 'importados' ? 'Importados' : 'Tech';
        if (!groups[catName]) groups[catName] = [];
        groups[catName].push(p);
    });

    let html = '';
    for (const [title, prods] of Object.entries(groups)) {
        html += `<div class="category-group">
            <h3 class="display-title">${title}</h3>
            <div class="catalog-grid">
                ${prods.map(p => createProductCard(p)).join('')}
            </div>
        </div>`;
    }
    
    elements.catalogContent.innerHTML = html;
    attachCartButtons();
}

function createProductCard(p) {
    const badgeHtml = p.badge ? `<span class="product-badge">${p.badge}</span>` : '';
    const audHtml = p.audience ? `<span class="product-audience">${p.audience.toUpperCase()}</span>` : '';
    
    let notesHtml = '';
    if (p.notes) {
        notesHtml = `<div class="product-notes">
            ${p.notes.top ? `<div><strong>TOPO</strong> ${p.notes.top}</div>` : ''}
            ${p.notes.heart ? `<div><strong>CORAÇÃO</strong> ${p.notes.heart}</div>` : ''}
            ${p.notes.base ? `<div><strong>FUNDO</strong> ${p.notes.base}</div>` : ''}
        </div>`;
    } else if (p.description) {
        notesHtml = `<div class="product-notes">${p.description}</div>`;
    }

    const priceClass = p.price === null ? 'consult-price' : 'product-price';

    return `
    <article class="product-card">
        <div class="product-image-container">
            ${badgeHtml}
            <img src="${p.image}" alt="${p.name}" loading="lazy" class="product-img">
            ${audHtml}
        </div>
        <div class="product-info">
            <div class="product-brand">${p.brand}</div>
            <h4 class="product-title display-title">${p.name}</h4>
            ${p.volume ? `<div class="product-volume">${p.volume}</div>` : ''}
            ${notesHtml}
            <div class="product-bottom">
                <span class="${priceClass}">${formatPrice(p.price)}</span>
                <button class="add-to-cart-btn" data-id="${p.id}" aria-label="Adicionar ${p.name}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                </button>
            </div>
        </div>
    </article>`;
}

// Sacola (Cart)
function updateCartUI() {
    localStorage.setItem('barbosa_cart', JSON.stringify(state.cart));
    
    const totalItems = Object.values(state.cart).reduce((a, b) => a + b, 0);
    elements.cartBadge.textContent = totalItems;
    elements.cartBadge.classList.toggle('hidden', totalItems === 0);

    if (totalItems === 0) {
        elements.cartItems.innerHTML = `<p class="empty-cart-msg">${config.messages.cartEmpty}</p>`;
        elements.cartTotal.textContent = 'R$ 0,00';
        return;
    }

    let html = '';
    let total = 0;

    for (const [id, qty] of Object.entries(state.cart)) {
        const p = products.find(prod => prod.id === id);
        if (!p) continue;

        if (p.price !== null) total += p.price * qty;

        html += `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-title">${p.name}</div>
                <div class="cart-item-meta">${p.brand} ${p.volume ? `- ${p.volume}` : ''}</div>
                <div class="cart-item-price">${formatPrice(p.price)}</div>
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn dec" data-id="${id}" aria-label="Diminuir">&minus;</button>
                <span class="qty-value">${qty}</span>
                <button class="qty-btn inc" data-id="${id}" aria-label="Aumentar">&plus;</button>
            </div>
        </div>`;
    }
    
    elements.cartItems.innerHTML = html;
    elements.cartTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;

    // Attach listeners aos botões do drawer
    document.querySelectorAll('.qty-btn.inc').forEach(btn => {
        btn.addEventListener('click', () => changeQty(btn.dataset.id, 1));
    });
    document.querySelectorAll('.qty-btn.dec').forEach(btn => {
        btn.addEventListener('click', () => changeQty(btn.dataset.id, -1));
    });
}

function changeQty(id, delta) {
    if (!state.cart[id]) state.cart[id] = 0;
    state.cart[id] += delta;
    if (state.cart[id] <= 0) delete state.cart[id];
    updateCartUI();
}

function showToast(msg) {
    elements.toast.textContent = msg;
    elements.toast.classList.remove('hidden');
    if (state.toastTimeout) clearTimeout(state.toastTimeout);
    state.toastTimeout = setTimeout(() => elements.toast.classList.add('hidden'), 3000);
}

function attachCartButtons() {
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = e.currentTarget.dataset.id;
            changeQty(id, 1);
            showToast('Adicionado ao pedido');
        });
    });
}

// Drawer Toggle
function toggleDrawer(forceOpen = null) {
    const isOpen = elements.cartDrawer.classList.contains('open');
    const newState = forceOpen !== null ? forceOpen : !isOpen;
    
    if (newState) {
        elements.cartDrawer.classList.add('open');
        elements.cartOverlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden'; // Evita scroll do body
    } else {
        elements.cartDrawer.classList.remove('open');
        elements.cartOverlay.classList.add('hidden');
        document.body.style.overflow = '';
    }
}

// Montagem do Pedido para Envio
function generateOrderText() {
    if (Object.keys(state.cart).length === 0) return null;
    
    let text = `Olá, ${config.brandName}! Meu pedido:

`;
    let total = 0;
    let hasConsult = false;

    for (const [id, qty] of Object.entries(state.cart)) {
        const p = products.find(prod => prod.id === id);
        if (!p) continue;
        
        text += `${qty}x ${p.name} ${p.volume ? `(${p.volume})` : ''} - ${formatPrice(p.price)}
`;
        if (p.price !== null) total += p.price * qty;
        else hasConsult = true;
    }

    text += `
Total: R$ ${total.toFixed(2).replace('.', ',')}`;
    if (hasConsult) text += ` + Itens sob consulta`;
    
    return text;
}

function handleDirectAction() {
    const text = generateOrderText();
    const igUrl = config.instagramUser ? `https://ig.me/m/${config.instagramUser}` : '#';
    
    if (text) {
        navigator.clipboard.writeText(text).then(() => {
            showToast(config.messages.copied);
            setTimeout(() => window.open(igUrl, '_blank'), 1500);
        }).catch(() => {
            // Fallback clipboard
            alert(`Copie o pedido abaixo e cole no Direct:

${text}`);
            window.open(igUrl, '_blank');
        });
    } else {
        window.open(igUrl, '_blank');
    }
}

function handleWhatsAppAction() {
    const text = generateOrderText();
    if (text) {
        const url = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    } else {
        window.open(`https://wa.me/${config.whatsappNumber}`, '_blank');
    }
}

// Render estático
function renderDifferentials() {
    elements.differentialsGrid.innerHTML = config.differentials.map(d => `
        <div class="step-card">
            <div class="step-number">${d.number}</div>
            <h3 class="display-title">${d.title}</h3>
            <p>${d.desc}</p>
        </div>
    `).join('');
}

// Listeners
function setupEventListeners() {
    // Busca
    elements.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        elements.clearSearch.classList.toggle('hidden', state.searchQuery === '');
        renderCatalog();
    });
    elements.clearSearch.addEventListener('click', () => {
        state.searchQuery = '';
        elements.searchInput.value = '';
        elements.clearSearch.classList.add('hidden');
        renderCatalog();
    });

    // Filtros
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const parent = e.target.parentElement;
            parent.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            if (parent.id === 'filter-category') state.filterCategory = e.target.dataset.filter;
            if (parent.id === 'filter-audience') state.filterAudience = e.target.dataset.filter;
            renderCatalog();
        });
    });

    // Cart Drawer
    document.getElementById('cart-toggle').addEventListener('click', () => toggleDrawer(true));
    document.getElementById('close-cart').addEventListener('click', () => toggleDrawer(false));
    elements.cartOverlay.addEventListener('click', () => toggleDrawer(false));
    
    // Ações do Cart
    document.getElementById('clear-cart').addEventListener('click', () => {
        if(confirm('Deseja limpar seu pedido?')) {
            state.cart = {};
            updateCartUI();
        }
    });

    document.getElementById('cart-send-direct').addEventListener('click', handleDirectAction);
    document.getElementById('cart-send-wa').addEventListener('click', handleWhatsAppAction);

    // Contatos Globais
    document.querySelectorAll('.direct-action').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if(e.currentTarget.id !== 'cart-send-direct') handleDirectAction();
        });
    });
    document.querySelectorAll('.whatsapp-action').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if(e.currentTarget.id !== 'cart-send-wa') handleWhatsAppAction();
        });
    });

    // Scroll Back to Top
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) elements.backToTop.classList.remove('hidden');
        else elements.backToTop.classList.add('hidden');
    });
    elements.backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// Start
document.addEventListener('DOMContentLoaded', init);
