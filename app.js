// Dane symulowanej giełdy i kryptowalut
const assets = [
    { id: 'AAPL', name: 'Apple Inc.', symbol: 'AAPL', price: 155.50, change: 1.2, type: 'stock', history: [155.50] },
    { id: 'GOOGL', name: 'Google', symbol: 'GOOGL', price: 120.30, change: -0.5, type: 'stock', history: [120.30] },
    { id: 'TSLA', name: 'Tesla', symbol: 'TSLA', price: 80.00, change: 2.5, type: 'stock', history: [80.00] },
    { id: 'MSFT', name: 'Microsoft', symbol: 'MSFT', price: 115.00, change: 0.8, type: 'stock', history: [115.00] },
    { id: 'NVDA', name: 'NVIDIA', symbol: 'NVDA', price: 180.30, change: 3.2, type: 'stock', history: [180.30] },
    { id: 'BTC', name: 'Bitcoin', symbol: 'BTC', price: 245000.00, change: 4.2, type: 'crypto', history: [245000.00] },
    { id: 'ETH', name: 'Ethereum', symbol: 'ETH', price: 12500.00, change: -2.1, type: 'crypto', history: [12500.00] },
    { id: 'SOL', name: 'Solana', symbol: 'SOL', price: 450.00, change: 8.5, type: 'crypto', history: [450.00] },
    { id: 'KGHM', name: 'KGHM Polska', symbol: 'KGHM', price: 45.20, change: -1.1, type: 'stock', history: [45.20] },
    { id: 'ALE', name: 'Allegro', symbol: 'ALE', price: 22.50, change: -0.5, type: 'stock', history: [22.50] }
];

// Stan aplikacji
let userBalance = parseFloat(localStorage.getItem('balance')) || 100.00;
let portfolio = JSON.parse(localStorage.getItem('portfolio')) || [];
let tradeHistory = JSON.parse(localStorage.getItem('tradeHistory')) || [];
let currentFilter = 'all';
let activeStockId = null;
let currentChart = null;

// DOM Elements
const stockList = document.getElementById('stock-list');
const balanceDisplay = document.getElementById('user-balance');
const portfolioValueDisplay = document.getElementById('portfolio-value');
const views = document.querySelectorAll('.view');
const navButtons = document.querySelectorAll('.nav-btn');
const modal = document.getElementById('trade-modal');

// --- Funkcje pomocnicze ---

function saveState() {
    localStorage.setItem('balance', userBalance);
    localStorage.setItem('portfolio', JSON.stringify(portfolio));
    localStorage.setItem('tradeHistory', JSON.stringify(tradeHistory));
}

function updateUI() {
    if (balanceDisplay) balanceDisplay.textContent = `${userBalance.toFixed(2)} PLN`;

    // Oblicz wartość portfela na podstawie AKTUALNYCH cen
    const totalValue = portfolio.reduce((sum, item) => {
        const asset = assets.find(a => a.id === item.id);
        return sum + (asset ? asset.price * item.qty : 0);
    }, 0);

    if (portfolioValueDisplay) portfolioValueDisplay.textContent = `${totalValue.toFixed(2)} PLN`;
}

window.topUpBalance = function () {
    const amount = parseFloat(prompt("Ile PLN chcesz wpłacić na konto?", "1000"));
    if (!isNaN(amount) && amount > 0) {
        userBalance += amount;
        updateUI();
        saveState();
        alert(`Wpłacono ${amount.toFixed(2)} PLN!`);
    }
};

window.resetGame = function () {
    if (confirm("Czy na pewno chcesz zresetować całą grę? Stracisz saldo i portfel.")) {
        localStorage.clear();
        location.reload();
    }
};

// --- Renderowanie ---

window.setFilter = function (filter) {
    currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    renderStocks();
};

function renderStocks() {
    if (!stockList) return;
    stockList.innerHTML = '';

    let filteredAssets = assets;
    if (currentFilter !== 'all') {
        filteredAssets = assets.filter(a => a.type === currentFilter);
    }

    filteredAssets.forEach(asset => {
        const changeClass = asset.change >= 0 ? 'up' : 'down';
        const changeSign = asset.change >= 0 ? '+' : '';
        const isOwned = portfolio.some(p => p.id === asset.id);
        const ownedClass = isOwned ? 'owned' : '';
        const badge = isOwned ? '<span class="owned-badge">W portfelu</span>' : '';

        const div = document.createElement('div');
        div.className = `stock-item ${ownedClass}`;
        div.innerHTML = `
            <div class="stock-info">
                <span class="name">${asset.name} ${badge}</span>
                <span class="symbol">${asset.symbol}</span>
            </div>
            <div class="stock-price">
                <div class="price-value">${asset.price.toFixed(2)} PLN</div>
                <div class="price-change ${changeClass}">${changeSign}${asset.change}%</div>
            </div>
            <button class="btn-trade" onclick="window.openTradeModal('${asset.id}')">Kup</button>
        `;
        stockList.appendChild(div);
    });
}

function renderPortfolio() {
    const portList = document.getElementById('portfolio-list');
    if (!portList) return;

    if (portfolio.length === 0) {
        portList.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 20px;">Twój portfel jest pusty.</p>';
        return;
    }

    portList.innerHTML = '';
    portfolio.forEach(item => {
        const asset = assets.find(a => a.id === item.id);
        const currentPrice = asset ? asset.price : item.purchasePrice;
        const pPrice = item.purchasePrice || currentPrice;

        const profit = (currentPrice - pPrice) * item.qty;
        const profitClass = profit >= 0 ? 'up' : 'down';

        const div = document.createElement('div');
        div.className = 'stock-item';
        div.innerHTML = `
            <div class="stock-info">
                <span class="name">${item.name}</span>
                <span class="symbol">${item.qty} szt.</span>
                <span style="font-size: 0.75rem; color: var(--text-muted)">Zakup: ${pPrice.toFixed(2)} | Teraz: ${currentPrice.toFixed(2)}</span>
            </div>
            <div class="stock-price">
                <div class="price-value">${(currentPrice * item.qty).toFixed(2)} PLN</div>
                <div class="price-change ${profitClass}" style="font-size: 0.75rem">
                    ${profit >= 0 ? '+' : ''}${profit.toFixed(2)} PLN
                </div>
            </div>
            <button class="btn-trade" style="background: var(--danger)" onclick="sellStock('${item.id}')">Sprzedaj</button>
        `;
        portList.appendChild(div);
    });
}

function renderHistory() {
    const historyList = document.getElementById('history-list');
    if (!historyList) return;

    if (tradeHistory.length === 0) {
        historyList.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 20px;">Brak historii transakcji.</p>';
        return;
    }

    historyList.innerHTML = '';
    tradeHistory.forEach(trade => {
        const typeClass = trade.type === 'KUPNO' ? 'up' : 'down';
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div class="history-main">
                <span class="date">${trade.date}</span>
                <span class="type ${typeClass}">${trade.type}</span>
                <span class="name">${trade.assetName}</span>
            </div>
            <div class="history-details">
                <span>${trade.qty} szt. x ${trade.price.toFixed(2)} PLN</span>
                <span class="total">${trade.total.toFixed(2)} PLN</span>
            </div>
        `;
        historyList.appendChild(div);
    });
}

// --- Logika Handlu ---

window.openTradeModal = function (stockId) {
    const asset = assets.find(a => a.id === stockId);
    if (!asset) return;

    activeStockId = stockId;
    const confirmBtn = document.getElementById('confirm-trade');
    if (confirmBtn) confirmBtn.dataset.stockId = stockId;

    document.getElementById('modal-title').textContent = `Kupno ${asset.name}`;
    document.getElementById('modal-stock-info').innerHTML = `
        Cena: <strong style="color: var(--success)">${asset.price.toFixed(2)} PLN</strong><br>
        Twoje saldo: <strong>${userBalance.toFixed(2)} PLN</strong>
    `;

    const qtyInp = document.getElementById('stock-qty');
    if (qtyInp) qtyInp.value = 1;

    if (modal) modal.classList.remove('hidden');

    updateModalTotal();
    renderChart(asset);
};

function updateModalTotal() {
    if (!activeStockId) return;
    const asset = assets.find(a => a.id === activeStockId);
    const qtyInput = document.getElementById('stock-qty');
    const totalDisp = document.getElementById('purchase-total');
    const confirmBtn = document.getElementById('confirm-trade');

    if (!asset || !qtyInput || !totalDisp || !confirmBtn) return;

    const qty = parseInt(qtyInput.value) || 0;
    const total = qty * asset.price;

    totalDisp.textContent = `${total.toFixed(2)} PLN`;

    if (total > userBalance || qty <= 0) {
        totalDisp.style.color = '#ef4444';
        confirmBtn.disabled = true;
        confirmBtn.style.opacity = '0.5';
    } else {
        totalDisp.style.color = '#10b981';
        confirmBtn.disabled = false;
        confirmBtn.style.opacity = '1';
    }
}

function executeTrade() {
    if (!activeStockId) return;
    const asset = assets.find(a => a.id === activeStockId);
    const qtyInput = document.getElementById('stock-qty');
    const qty = parseInt(qtyInput.value) || 0;
    const total = qty * asset.price;

    if (userBalance >= total && qty > 0) {
        userBalance -= total;

        const existing = portfolio.find(p => p.id === asset.id);
        if (existing) {
            const oldTotal = existing.qty * (existing.purchasePrice || asset.price);
            existing.qty += qty;
            existing.purchasePrice = (oldTotal + total) / existing.qty;
        } else {
            portfolio.push({
                id: asset.id,
                name: asset.name,
                symbol: asset.symbol,
                qty: qty,
                purchasePrice: asset.price,
                type: asset.type
            });
        }

        tradeHistory.unshift({
            date: new Date().toLocaleTimeString(),
            type: 'KUPNO',
            assetName: asset.name,
            qty: qty,
            price: asset.price,
            total: total
        });

        if (modal) modal.classList.add('hidden');
        saveState();
        updateUI();
        renderStocks();
        alert(`Kupiono ${qty} szt. ${asset.name}`);
    }
}

window.sellStock = function (stockId) {
    const index = portfolio.findIndex(p => p.id === stockId);
    const asset = assets.find(a => a.id === stockId);

    if (index !== -1 && asset) {
        const item = portfolio[index];
        const sellPrice = asset.price;

        userBalance += sellPrice;

        tradeHistory.unshift({
            date: new Date().toLocaleTimeString(),
            type: 'SPRZEDAŻ',
            assetName: asset.name,
            qty: 1,
            price: sellPrice,
            total: sellPrice
        });

        if (item.qty > 1) {
            item.qty -= 1;
        } else {
            portfolio.splice(index, 1);
        }

        saveState();
        updateUI();
        renderPortfolio();
        renderStocks();
    }
};

// --- Wykresy ---

function renderChart(asset) {
    const ctx = document.getElementById('stockChart');
    if (!ctx) return;

    if (currentChart) currentChart.destroy();

    currentChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: asset.history.map((_, i) => i),
            datasets: [{
                label: 'Cena (PLN)',
                data: asset.history,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                tension: 0.3,
                fill: true,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { display: false },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8', font: { size: 10 } }
                }
            }
        }
    });
}

// --- Symulacja i Advisor ---

function updateAdvisor() {
    const msg = document.getElementById('advisor-msg');
    if (!msg) return;

    const sorted = [...assets].sort((a, b) => b.change - a.change);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];

    if (portfolio.length === 0) {
        msg.innerHTML = `Witaj! Rynek jest dziś ${best.change > 0 ? "dynamiczny" : "spokojny"}. 
        <strong>${best.name}</strong> to lider wzrostów (${best.change}%). Masz ${userBalance.toFixed(2)} PLN na start. Kup swojego pierwszego coina lub akcję!`;
    } else {
        msg.innerHTML = `Analiza portfela: Twoje aktywa pracują. 
        <strong>${best.name}</strong> rośnie o ${best.change}%. Może warto dokupić więcej? 
        Uważaj na <strong>${worst.name}</strong>, zanotował spadek ${worst.change}%.`;
    }
}

function simulateMarket() {
    assets.forEach(asset => {
        const volatility = asset.type === 'crypto' ? 0.08 : 0.03;
        const changePercent = (Math.random() * volatility * 2) - volatility;
        const oldPrice = asset.price;
        asset.price *= (1 + changePercent);
        asset.change = parseFloat(((asset.price - oldPrice) / oldPrice * 100).toFixed(2));

        asset.history.push(asset.price);
        if (asset.history.length > 20) asset.history.shift();
    });

    renderStocks();
    updateUI();
    updateAdvisor();

    // Jeśli widok portfela jest aktywny, odśwież go
    const portView = document.getElementById('portfolio-view');
    if (portView && !portView.classList.contains('hidden')) renderPortfolio();
}

// --- Nawigacja ---

function setupNavigation() {
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const viewId = btn.dataset.view;
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            views.forEach(v => v.classList.add('hidden'));
            const activeView = document.getElementById(`${viewId}-view`);
            if (activeView) activeView.classList.remove('hidden');

            if (viewId === 'portfolio') renderPortfolio();
            if (viewId === 'history') renderHistory();
            if (viewId === 'advisor') updateAdvisor();
        });
    });
}

function setupModalEvents() {
    const closeBtn = document.getElementById('close-modal');
    const confirmBtn = document.getElementById('confirm-trade');
    const qtyInput = document.getElementById('stock-qty');

    if (closeBtn) {
        closeBtn.onclick = () => {
            modal.classList.add('hidden');
            activeStockId = null;
        };
    }

    if (qtyInput) {
        qtyInput.oninput = updateModalTotal;
    }

    if (confirmBtn) {
        confirmBtn.onclick = (e) => {
            e.preventDefault();
            executeTrade();
        };
    }

    if (modal) {
        modal.onclick = (e) => {
            if (e.target === modal) {
                modal.classList.add('hidden');
                activeStockId = null;
            }
        };
    }
}

// --- Start ---

setInterval(simulateMarket, 20000);

document.addEventListener('DOMContentLoaded', () => {
    renderStocks();
    setupNavigation();
    setupModalEvents();
    updateUI();
    updateAdvisor();
    console.log("Giełda v8 gotowa!");
});
