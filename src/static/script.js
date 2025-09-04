// Configuration de l'API
const API_BASE = '/api';

// État global de l'application
let currentScanResults = {};

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', function() {
    initializeTabs();
    initializeEventListeners();
});

// Gestion des onglets
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');
            
            // Désactiver tous les onglets
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Activer l'onglet sélectionné
            button.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });
}

// Initialisation des événements
function initializeEventListeners() {
    // Découverte d'hôtes
    document.getElementById('discover-btn').addEventListener('click', discoverHosts);
    
    // Scan de ports
    document.getElementById('port-scan-btn').addEventListener('click', scanPorts);
    
    // Scan rapide
    document.getElementById('quick-scan-btn').addEventListener('click', quickScan);
    
    // Modal
    document.querySelector('.modal-close').addEventListener('click', closeModal);
    document.getElementById('banner-modal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeModal();
    });
    
    // Entrée sur les champs de saisie
    document.getElementById('subnet-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') discoverHosts();
    });
    
    document.getElementById('target-ip').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') scanPorts();
    });
    
    document.getElementById('quick-subnet').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') quickScan();
    });
}

// Fonctions utilitaires
function showLoading(elementId) {
    document.getElementById(elementId).classList.remove('hidden');
}

function hideLoading(elementId) {
    document.getElementById(elementId).classList.add('hidden');
}

function showResults(elementId) {
    document.getElementById(elementId).classList.remove('hidden');
}

function hideResults(elementId) {
    document.getElementById(elementId).classList.add('hidden');
}

function showError(message) {
    alert('Erreur: ' + message);
}

// Découverte d'hôtes
async function discoverHosts() {
    const subnet = document.getElementById('subnet-input').value.trim();
    
    if (!subnet) {
        showError('Veuillez entrer un sous-réseau valide');
        return;
    }
    
    showLoading('discovery-loading');
    hideResults('discovery-results');
    
    try {
        const response = await fetch(`${API_BASE}/discover?subnet=${encodeURIComponent(subnet)}`);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Erreur lors de la découverte');
        }
        
        displayHostResults(data);
        
    } catch (error) {
        console.error('Erreur:', error);
        showError(error.message);
    } finally {
        hideLoading('discovery-loading');
    }
}

function displayHostResults(data) {
    document.getElementById('host-count').textContent = data.count;
    document.getElementById('scan-time').textContent = data.scan_time;
    
    const hostsGrid = document.getElementById('hosts-grid');
    hostsGrid.innerHTML = '';
    
    if (data.hosts.length === 0) {
        hostsGrid.innerHTML = '<p class="text-center">Aucun hôte actif trouvé dans ce sous-réseau.</p>';
    } else {
        data.hosts.forEach(host => {
            const hostCard = createHostCard(host);
            hostsGrid.appendChild(hostCard);
        });
    }
    
    showResults('discovery-results');
}

function createHostCard(host) {
    const card = document.createElement('div');
    card.className = 'host-card';
    card.innerHTML = `
        <div class="host-ip">${host}</div>
        <div class="host-status">
            <i class="fas fa-circle"></i>
            Actif
        </div>
    `;
    
    card.addEventListener('click', () => {
        // Remplir automatiquement l'IP dans l'onglet scan de ports
        document.getElementById('target-ip').value = host;
        
        // Basculer vers l'onglet scan de ports
        document.querySelector('[data-tab="port-scan"]').click();
    });
    
    return card;
}

// Scan de ports
async function scanPorts() {
    const targetIp = document.getElementById('target-ip').value.trim();
    const startPort = parseInt(document.getElementById('start-port').value);
    const endPort = parseInt(document.getElementById('end-port').value);
    
    if (!targetIp) {
        showError('Veuillez entrer une adresse IP valide');
        return;
    }
    
    if (startPort >= endPort) {
        showError('Le port de début doit être inférieur au port de fin');
        return;
    }
    
    showLoading('port-scan-loading');
    hideResults('port-scan-results');
    
    try {
        const response = await fetch(`${API_BASE}/scan/${encodeURIComponent(targetIp)}?start_port=${startPort}&end_port=${endPort}`);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Erreur lors du scan de ports');
        }
        
        currentScanResults[targetIp] = data;
        displayPortResults(data);
        
    } catch (error) {
        console.error('Erreur:', error);
        showError(error.message);
    } finally {
        hideLoading('port-scan-loading');
    }
}

function displayPortResults(data) {
    document.getElementById('port-count').textContent = data.count;
    document.getElementById('port-scan-time').textContent = data.scan_time;
    
    const tbody = document.getElementById('ports-tbody');
    tbody.innerHTML = '';
    
    if (data.open_ports.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">Aucun port ouvert trouvé dans la plage spécifiée.</td></tr>';
    } else {
        data.open_ports.forEach(port => {
            const row = createPortRow(port, data.target);
            tbody.appendChild(row);
        });
    }
    
    showResults('port-scan-results');
}

function createPortRow(portData, targetIp) {
    const row = document.createElement('tr');
    
    const bannerPreview = portData.banner.length > 30 
        ? portData.banner.substring(0, 30) + '...' 
        : portData.banner;
    
    row.innerHTML = `
        <td class="port-number">${portData.port}</td>
        <td class="service-name">${portData.service}</td>
        <td class="banner-preview">${bannerPreview}</td>
        <td>
            <button class="btn btn-secondary btn-small" onclick="showBannerDetails('${targetIp}', ${portData.port}, '${portData.service}', '${escapeHtml(portData.banner)}')">
                <i class="fas fa-eye"></i>
                Détails
            </button>
        </td>
    `;
    
    return row;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Scan rapide
async function quickScan() {
    const subnet = document.getElementById('quick-subnet').value.trim();
    
    if (!subnet) {
        showError('Veuillez entrer un sous-réseau valide');
        return;
    }
    
    showLoading('quick-scan-loading');
    hideResults('quick-scan-results');
    
    try {
        const response = await fetch(`${API_BASE}/quick-scan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ subnet: subnet })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Erreur lors du scan rapide');
        }
        
        displayQuickScanResults(data);
        
    } catch (error) {
        console.error('Erreur:', error);
        showError(error.message);
    } finally {
        hideLoading('quick-scan-loading');
    }
}

function displayQuickScanResults(data) {
    document.getElementById('quick-total-hosts').textContent = data.total_hosts;
    document.getElementById('quick-hosts-with-ports').textContent = data.hosts_with_open_ports;
    document.getElementById('quick-scan-time').textContent = data.scan_time;
    
    const resultsGrid = document.getElementById('quick-results-grid');
    resultsGrid.innerHTML = '';
    
    if (data.results.length === 0) {
        resultsGrid.innerHTML = '<p class="text-center">Aucun hôte avec des ports ouverts trouvé dans ce sous-réseau.</p>';
    } else {
        data.results.forEach(result => {
            const hostCard = createQuickHostCard(result);
            resultsGrid.appendChild(hostCard);
        });
    }
    
    showResults('quick-scan-results');
}

function createQuickHostCard(hostData) {
    const card = document.createElement('div');
    card.className = 'quick-host-card';
    
    const portsHtml = hostData.open_ports.map(port => 
        `<span class="quick-port-tag">${port.port}/${port.service}</span>`
    ).join('');
    
    card.innerHTML = `
        <div class="quick-host-header">
            <div class="quick-host-ip">${hostData.ip}</div>
            <div class="quick-port-count">${hostData.open_ports.length} ports</div>
        </div>
        <div class="quick-ports-list">
            ${portsHtml}
        </div>
    `;
    
    card.addEventListener('click', () => {
        // Remplir automatiquement l'IP dans l'onglet scan de ports
        document.getElementById('target-ip').value = hostData.ip;
        
        // Basculer vers l'onglet scan de ports
        document.querySelector('[data-tab="port-scan"]').click();
    });
    
    return card;
}

// Modal pour les détails de bannière
function showBannerDetails(host, port, service, banner) {
    document.getElementById('modal-host').textContent = host;
    document.getElementById('modal-port').textContent = port;
    document.getElementById('modal-service').textContent = service;
    document.getElementById('modal-banner').textContent = banner;
    
    document.getElementById('banner-modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('banner-modal').classList.add('hidden');
}

// Gestion des erreurs globales
window.addEventListener('error', function(e) {
    console.error('Erreur JavaScript:', e.error);
});

// Gestion des erreurs de fetch non capturées
window.addEventListener('unhandledrejection', function(e) {
    console.error('Promesse rejetée:', e.reason);
});

