
// Global state
let currentLang = localStorage.getItem('siteLang') || 'ku';
let currentTheme = localStorage.getItem('siteTheme') || 'light';
let currentCategory = 'all';

// Toast system
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 3000);
}

// Ripple effect on buttons
document.addEventListener('click', function(e) {
    const btn = e.target.closest('.download-btn, .lang-btn, .category-btn, .report-btn, .payment-method-card');
    if (!btn) return;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - rect.left - size/2) + 'px';
    ripple.style.top = (e.clientY - rect.top - size/2) + 'px';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
});

// DOM Elements
const grid = document.getElementById('programs-grid');
// const categoriesContainer = document.getElementById('categories'); // Moved to local scope
const searchInput = document.getElementById('search-input');
const langBtns = document.querySelectorAll('.lang-btn:not(#theme-toggle)'); // Exclude theme toggle
const themeToggle = document.getElementById('theme-toggle');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Load custom programs from localStorage and merge with default programs
    let customPrograms = JSON.parse(localStorage.getItem('customPrograms') || '[]');
    
    // Remove specific program "ايوب" if it exists (Requested by user)
    // Checking for both exact match and partial match to be safe
    const initialLength = customPrograms.length;
    customPrograms = customPrograms.filter(p => {
        const name = (p.name || '').trim().toLowerCase();
        // Remove if name contains "ayub" or "ايوب"
        return !name.includes('ايوب') && !name.includes('ayub');
    });
    
    if (customPrograms.length < initialLength) {
        localStorage.setItem('customPrograms', JSON.stringify(customPrograms));
        // Force reload to reflect changes immediately if needed, but usually re-rendering is enough
        console.log('Removed Ayub program from localStorage');
    }

    if (customPrograms.length > 0) {
        programs.push(...customPrograms);
    }

    // Apply edits from localStorage
    const editedPrograms = JSON.parse(localStorage.getItem('editedPrograms') || '{}');
    programs = programs.map(p => editedPrograms[p.id] ? {...p, ...editedPrograms[p.id]} : p);

    // Filter out deleted programs
    const deletedIds = JSON.parse(localStorage.getItem('deletedPrograms') || '[]');
    programs = programs.filter(p => !deletedIds.includes(p.id));

    // Sort programs by ID descending (newest first)
    programs.sort((a, b) => b.id - a.id);

    updateLanguage(currentLang);
    updateTheme(currentTheme);
    updateStats(); // Track visit
    renderCategories();
    renderPrograms(programs);
    
    // Apply category from hash if present (e.g., #games)
    applyHashCategory();
    
    // Event Listeners
    searchInput.addEventListener('input', (e) => {
        filterPrograms(e.target.value);
    });

    langBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.dataset.lang;
            if (lang) updateLanguage(lang);
        });
    });

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            updateTheme(newTheme);
        });
    }

    // Home button functionality
    const navHomeLink = document.querySelector('.nav-home-link');
    if (navHomeLink) {
        navHomeLink.addEventListener('click', (e) => {
            e.preventDefault();
            // Reset state
            currentCategory = 'all';
            searchInput.value = '';
            
            // Update UI
            filterPrograms('');
        });
    }
    // Games and Launchers nav links - use hash-based category filtering
    const navGamesLink = document.querySelector('.nav-games-link');
    if (navGamesLink) {
        navGamesLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.hash = 'games';
        });
    }
    const navLaunchersLink = document.querySelector('.nav-launchers-link');
    if (navLaunchersLink) {
        navLaunchersLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.hash = 'game_launchers';
        });
    }
    // Scroll to Top Button
    const scrollBtn = document.getElementById('scroll-top-btn');
    if (scrollBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 400) {
                scrollBtn.classList.add('visible');
            } else {
                scrollBtn.classList.remove('visible');
            }
        });
        scrollBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Cursor glow effect
    let cursorGlow = document.querySelector('.cursor-glow');
    if (!cursorGlow) {
        cursorGlow = document.createElement('div');
        cursorGlow.className = 'cursor-glow';
        document.body.appendChild(cursorGlow);
    }
    let glowTimeout;
    document.addEventListener('mousemove', (e) => {
        cursorGlow.style.left = e.clientX + 'px';
        cursorGlow.style.top = e.clientY + 'px';
        cursorGlow.style.opacity = '0.08';
        clearTimeout(glowTimeout);
        glowTimeout = setTimeout(() => { cursorGlow.style.opacity = '0'; }, 2000);
    });

    // 3D Card Tilt
    document.querySelectorAll('.program-card').forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = (y - centerY) / centerY * -8;
            const rotateY = (x - centerX) / centerX * 8;
            card.style.transform = `translateY(-8px) perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
            card.style.borderColor = 'transparent';
            
            // Parallax inner elements
            const icon = card.querySelector('.program-icon');
            const title = card.querySelector('.program-title');
            const desc = card.querySelector('.program-desc');
            if (icon) icon.style.transform = `translateZ(20px)`;
            if (title) title.style.transform = `translateZ(15px)`;
            if (desc) desc.style.transform = `translateZ(10px)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
            card.style.borderColor = '';
            const els = card.querySelectorAll('.program-icon, .program-title, .program-desc');
            els.forEach(el => el.style.transform = '');
        });
    });

    // Scroll reveal animation for stats
    const statsEl = document.querySelector('.stats-dashboard');
    if (statsEl) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, { threshold: 0.3 });
        statsEl.style.opacity = '0';
        statsEl.style.transform = 'translateY(20px)';
        statsEl.style.transition = 'all 0.6s ease-out';
        observer.observe(statsEl);
    }

    // ESC key to close overlays
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeProgramDetail();
            closeStaticOverlay();
        }
    });

    // Show program count
    const countWrap = document.createElement('div');
    countWrap.style.cssText = 'text-align:center; margin-bottom: 10px;';
    const countEl = document.createElement('span');
    countEl.className = 'program-count';
    countWrap.appendChild(countEl);
    const gridContainer = document.getElementById('programs-grid');
    if (gridContainer) {
        gridContainer.parentNode.insertBefore(countWrap, gridContainer);
    }

    // Toast container
    const toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);

    // Check for AdBlock
    checkAdBlock();

    // Listen to hash changes to update category
    window.addEventListener('hashchange', applyHashCategory);

    const navFaqLink = document.querySelector('.nav-faq-link');
    if (navFaqLink) {
        navFaqLink.addEventListener('click', (e) => {
            e.preventDefault();
            openStaticOverlay();
        });
    }

});

function openStaticOverlay() {
    const overlay = document.getElementById('static-page-overlay');
    const iframe = document.getElementById('static-iframe');
    if (!overlay || !iframe) return;
    iframe.src = 'faq.html';
    overlay.classList.add('active');
}

function closeStaticOverlay() {
    const overlay = document.getElementById('static-page-overlay');
    if (overlay) overlay.classList.remove('active');
}

// toggleFAQ no longer needed with iframe

function updateTheme(theme) {
    currentTheme = theme;
    localStorage.setItem('siteTheme', theme);
    document.documentElement.setAttribute('data-theme', theme);
    
    if (themeToggle) {
        const icon = themeToggle.querySelector('i');
        if (icon) {
            icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        }
    }
}

function updateLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('siteLang', lang);
    
    // Update HTML dir and lang
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    
    // Update static text
    const t = translations[lang];
    if (t) {
        document.getElementById('site-title').textContent = t.siteTitle;
        document.getElementById('site-desc').textContent = t.siteDesc;
        const navHome = document.querySelector('.nav-home');
        if (navHome && t.home) navHome.textContent = t.home;
        
        const navFaq = document.querySelector('.nav-faq');
        if (navFaq && t.faq) navFaq.textContent = t.faq;
        const navGames = document.querySelector('.nav-games');
        if (navGames && t.categories && t.categories.games) navGames.textContent = t.categories.games;
        const navLaunchers = document.querySelector('.nav-launchers');
        if (navLaunchers && t.categories && t.categories.game_launchers) navLaunchers.textContent = t.categories.game_launchers;

        const heroSubEl = document.querySelector('.hero-subtitle');
        if (heroSubEl && t.heroSubtitle) heroSubEl.textContent = t.heroSubtitle;

        document.getElementById('search-input').placeholder = t.searchPlaceholder;
        document.getElementById('footer-text').innerHTML = t.footerText;
        
        // Update stats labels
        if (t.stats) {
            document.querySelectorAll('[data-i18n]').forEach(el => {
                const key = el.getAttribute('data-i18n');
                if (t.stats[key]) el.textContent = t.stats[key];
            });
        }
    }
    
    // Update buttons state
    langBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.lang === lang);
    });

    // Re-render categories to update text
    renderCategories();

    // Re-render content
    // Re-filter programs to maintain search/category state but update text
    filterPrograms(searchInput.value);
}

function filterCategory(cat) {
    currentCategory = cat;
    renderCategories(); // Update active state
    filterPrograms(searchInput.value);
}

function renderCategories() {
    const container = document.getElementById('categories');
    if (!container) {
        console.error('Categories container not found!');
        return;
    }
    
    const t = translations[currentLang];
    if (!t || !t.categories) return;

    const cats = t.categories;
    
    container.innerHTML = Object.keys(cats).map(key => {
        const activeClass = currentCategory === key ? 'active' : '';
        return `<button class="category-btn ${activeClass}" onclick="filterCategory('${key}')">${cats[key]}</button>`;
    }).join('');
}

function applyHashCategory() {
    const hash = (window.location.hash || '').replace('#', '').trim();
    if (!hash) return;
    const t = translations[currentLang];
    if (t && t.categories && t.categories[hash]) {
        filterCategory(hash);
    }
}
function filterPrograms(searchTerm = '') {
    const term = searchTerm.toLowerCase();
    const filtered = programs.filter(p => {
        const desc = p['desc_' + currentLang] || '';
        const matchesSearch = p.name.toLowerCase().includes(term) || 
                            desc.toLowerCase().includes(term);
        const matchesCategory = currentCategory === 'all' || p.category === currentCategory;
        return matchesSearch && matchesCategory;
    });
    renderPrograms(filtered);
    // Update program count
    const countEl = document.querySelector('.program-count');
    if (countEl) {
        const t = translations[currentLang];
        const langMap = { ar: 'برنامج', ku: 'بەرنامە', en: filtered.length === 1 ? 'program' : 'programs' };
        countEl.textContent = `${filtered.length} ${langMap[currentLang] || 'programs'}`;
    }
}

function renderPrograms(items) {
    const t = translations[currentLang];
    
    if (items.length === 0) {
        grid.innerHTML = `<div class="no-results" style="grid-column: 1/-1; text-align: center; color: var(--text-light);">${t.noResults}</div>`;
        return;
    }

    grid.innerHTML = items.map((program, index) => {
        const desc = program['desc_' + currentLang] || program.desc_en; // Fallback
        const categoryName = t.categories[program.category] || program.category;
        const downloadCount = getDownloadCount(program);
        
        // Check for VMware (88) or VirtualBox (89) to add special class
        const imgClass = (program.id === 88 || program.id === 89) ? 'small-icon' : ((program.id === 120 || program.id === 121 || program.id === 141) ? 'large-icon' : '');
        const baseCard = program.isPaid ? 'program-card premium' : 'program-card';
        const withLarge = ((program.id === 120 || program.id === 121 || program.id === 141) ? baseCard + ' large-logo' : baseCard);
        const cardClass = (program.category === 'games' ? withLarge + ' game-card' : withLarge);
        const badgeHtml = program.isPaid ? '<div class="premium-badge"><i class="fas fa-crown"></i> Premium</div>' : '';
        
        const btnText = program.isPaid 
            ? (currentLang === 'en' ? 'Buy Now' : (currentLang === 'ku' ? 'کڕین' : 'شراء الآن')) 
            : t.downloadBtn;

        return `
            <div class="${cardClass}" style="animation-delay: ${index * 0.05}s">
                ${badgeHtml}
                <div class="program-icon">
                    <img src="${program.icon}" alt="${program.name}" class="${imgClass}" loading="lazy" onerror="this.src='https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/windows.png'; this.onerror=null;">
                </div>
                <h3 class="program-title">${program.name}</h3>
                <p class="program-desc">${desc}</p>
                <div class="program-meta">
                    <span class="meta-tag">${categoryName}</span>
                    <span class="meta-tag">${t.version}: ${program.version}</span>
                    <span class="meta-tag" id="download-count-${program.id}">${t.downloads}: ${downloadCount}</span>
                </div>
                <button type="button" class="download-btn" onclick="openProgramDetail(${program.id})">${btnText}</button>
            </div>
        `;
    }).join('');
}

function getDownloadCount(program) {
    // If no ID, return base downloads or 0
    if (!program.id) return program.downloads || 0;
    
    const stored = localStorage.getItem(`download_count_${program.id}`);
    if (stored) return parseInt(stored);
    return program.downloads || 0;
}

function incrementDownload(id) {
    const program = programs.find(p => p.id === id);
    if (!program) return;
    
    let current = getDownloadCount(program);
    current++;
    
    localStorage.setItem(`download_count_${id}`, current);
    
    // Update UI immediately
    const counterEl = document.getElementById(`download-count-${id}`);
    if (counterEl) {
        const t = translations[currentLang];
        counterEl.textContent = `${t.downloads}: ${current}`;
    }
}

// Expose functions needed for inline onclick
window.filterCategory = filterCategory;
window.incrementDownload = incrementDownload;

function openProgramDetail(id) {
    const program = programs.find(p => p.id === id);
    if (!program) return;
    
    const t = translations[currentLang];
    const overlay = document.getElementById('program-detail-overlay');
    if (!overlay) return;
    
    const desc = program['desc_' + currentLang] || program.desc_en;
    const categoryName = t.categories[program.category] || program.category;
    const downloadCount = getDownloadCount(program);
    
    const iconEl = document.getElementById('detail-icon');
    const titleEl = document.getElementById('detail-title');
    const metaEl = document.getElementById('detail-meta');
    const descEl = document.getElementById('detail-desc');
    const versionEl = document.getElementById('detail-version');
    const downloadsEl = document.getElementById('detail-downloads');
    const categoryEl = document.getElementById('detail-category');
    const linkEl = document.getElementById('detail-download-link');
    const cardEl = overlay.querySelector('.program-detail-card');
    
    if (iconEl) {
        iconEl.src = program.icon;
        iconEl.alt = program.name;
    }
    if (cardEl) {
        if (program.id === 120 || program.id === 121 || program.id === 141) {
            cardEl.classList.add('large-logo');
        } else {
            cardEl.classList.remove('large-logo');
        }
        if (program.category === 'games') {
            cardEl.classList.add('game-detail');
        } else {
            cardEl.classList.remove('game-detail');
        }
    }
    if (titleEl) {
        titleEl.textContent = program.name;
    }
    if (metaEl) {
        metaEl.textContent = `${t.version}: ${program.version}`;
    }
    if (descEl) {
        if (program.isPaid) {
             const paymentHtml = `
                <div class="payment-section">
                    <div class="payment-header">
                        <span class="payment-price-label">Price:</span>
                        <span class="payment-price-value">${program.price}</span>
                    </div>
                    <p class="payment-methods-label"><strong>Payment Methods:</strong></p>
                    <div class="payment-methods-list">
                        ${program.paymentMethods.map(m => {
                            let iconClass = 'fa-credit-card';
                            if (m.toLowerCase().includes('mastercard')) iconClass = 'fa-cc-mastercard';
                            else if (m.toLowerCase().includes('visa')) iconClass = 'fa-cc-visa';
                            else if (m.toLowerCase().includes('usdt') || m.toLowerCase().includes('crypto') || m.toLowerCase().includes('okx')) iconClass = 'fa-wallet';
                            else if (m.toLowerCase().includes('zain')) iconClass = 'fa-mobile-alt';
                            else if (m.toLowerCase().includes('fib')) iconClass = 'fa-university';
                            
                            return `
                            <button onclick="showPaymentDetails('${m}')" class="payment-method-card" id="btn-${m.replace(/\s+/g, '-')}">
                                <div class="method-icon">
                                    <i class="fas ${iconClass}"></i>
                                </div>
                                <span class="method-name">${m}</span>
                                <i class="fas fa-chevron-down method-arrow"></i>
                            </button>
                        `}).join('')}
                    </div>
                    <div id="payment-details-display" class="payment-details-box">
                        <div class="details-header">
                            <h4 id="payment-method-title"></h4>
                            <button onclick="copyPaymentDetails()" class="copy-btn" title="Copy to clipboard">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                        <div id="payment-method-content" class="details-content"></div>
                    </div>
                </div>
            `;
            descEl.innerHTML = desc + paymentHtml;
        } else {
            descEl.textContent = desc;
        }
    }
    if (versionEl) {
        versionEl.textContent = `${t.version}: ${program.version}`;
    }
    if (downloadsEl) {
        downloadsEl.textContent = `${t.downloads}: ${downloadCount}`;
    }
    if (categoryEl) {
        categoryEl.textContent = categoryName;
    }
    if (linkEl) {
        if (program.isPaid) {
            linkEl.style.display = 'none';
        } else {
            linkEl.style.display = 'inline-block';
            linkEl.href = program.downloadUrl;
            linkEl.textContent = t.downloadBtn;
            linkEl.onclick = function() {
                incrementDownload(program.id);
            };
        }
    }
    
    // Update report button text
    const reportBtn = document.getElementById('detail-report-btn');
    if (reportBtn) {
        reportBtn.textContent = t.reportBtn || "Report Broken Link";
        reportBtn.onclick = function() {
            reportBrokenLink(program.name);
        };
    }
    
    overlay.classList.add('active');
}

function closeProgramDetail() {
    const overlay = document.getElementById('program-detail-overlay');
    if (!overlay) return;
    overlay.classList.remove('active');
}

function reportBrokenLink(programName) {
    const reports = JSON.parse(localStorage.getItem('brokenLinkReports') || '[]');
    const newReport = {
        id: Date.now(),
        programName: programName,
        date: new Date().toLocaleDateString('en-US'),
        status: 'pending'
    };
    
    reports.push(newReport);
    localStorage.setItem('brokenLinkReports', JSON.stringify(reports));
    
    showToast('تم إرسال البلاغ بنجاح! شكراً لمساعدتك.', 'success');
    
    // Close overlay
    closeProgramDetail();
}

function showPaymentDetails(method) {
    const displayEl = document.getElementById('payment-details-display');
    const titleEl = document.getElementById('payment-method-title');
    const contentEl = document.getElementById('payment-method-content');
    
    if (!displayEl || !titleEl || !contentEl) return;
    
    // Placeholder data - In a real app this would come from secure config
    const details = {
        'MasterCard': 'Card Number: XXXX-XXXX-XXXX-XXXX<br>Name: Ayub Gaming<br>Expiry: MM/YY',
        'OKX USDT': 'Network: TRC20<br>Address: TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX<br><br><div style="text-align: center;"><img src="./photo/okx_qr.jpg" alt="OKX QR Code" style="max-width: 200px; border-radius: 10px; margin-top: 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);"></div>',
        'ZainCash': 'Number: 07XXXXXXXXX',
        'FIB': 'Account Number: XXXXXXXXXX<br>Name: Ayub Gaming'
    };
    
    // Reset all buttons
    document.querySelectorAll('.payment-method-card').forEach(btn => {
        btn.classList.remove('active');
    });

    // Toggle if clicking same method
    if (displayEl.classList.contains('active') && titleEl.textContent === method) {
        displayEl.classList.remove('active');
        // Wait for animation to finish before hiding (optional, handled by CSS transition usually)
        setTimeout(() => {
             if(!displayEl.classList.contains('active')) displayEl.style.display = 'none';
        }, 300);
        return;
    }
    
    // Show new method
    displayEl.style.display = 'block';
    // Small delay to allow display:block to apply before adding opacity class for transition
    requestAnimationFrame(() => {
        displayEl.classList.add('active');
    });

    titleEl.textContent = method;
    contentEl.innerHTML = details[method] || 'Please contact admin for details.';
    
    // Highlight active button
    const activeBtn = document.getElementById(`btn-${method.replace(/\s+/g, '-')}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
}

function copyPaymentDetails() {
    const contentEl = document.getElementById('payment-method-content');
    if (!contentEl) return;

    // Create a temporary textarea to copy text (stripping HTML)
    const tempTextArea = document.createElement('textarea');
    tempTextArea.value = contentEl.innerText;
    document.body.appendChild(tempTextArea);
    tempTextArea.select();
    document.execCommand('copy');
    document.body.removeChild(tempTextArea);

    // Show feedback
    const btn = document.querySelector('.copy-btn');
    const originalIcon = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i>';
    btn.classList.add('copied');
    
    setTimeout(() => {
        btn.innerHTML = originalIcon;
        btn.classList.remove('copied');
    }, 2000);
}

window.showPaymentDetails = showPaymentDetails;
window.copyPaymentDetails = copyPaymentDetails;
window.openProgramDetail = openProgramDetail;
window.closeProgramDetail = closeProgramDetail;

function updateStats() {
    const now = new Date();
    const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
    const thisMonth = today.substring(0, 7); // YYYY-MM
    const thisYear = today.substring(0, 4); // YYYY

    let stats = JSON.parse(localStorage.getItem('siteStats') || '{}');
    
    // Initialize if empty or new structure
    if (!stats.date) {
        stats = {
            date: today,
            daily: 0,
            monthly: 0,
            yearly: 0,
            total: 0
        };
    }

    // Check if day changed
    if (stats.date !== today) {
        // Reset daily
        stats.daily = 0;
        
        // Check if month changed
        if (stats.date.substring(0, 7) !== thisMonth) {
            stats.monthly = 0;
        }
        
        // Check if year changed
        if (stats.date.substring(0, 4) !== thisYear) {
            stats.yearly = 0;
        }
        
        stats.date = today;
    }

    // Increment (Simulate traffic)
    // Note: In a static site without backend, this only counts local refreshes
    if (stats.total === 0) {
        stats.daily = 1;
        stats.monthly = 1;
        stats.yearly = 1;
        stats.total = 1;
    } else {
        stats.daily++;
        stats.monthly++;
        stats.yearly++;
        stats.total++;
    }

    localStorage.setItem('siteStats', JSON.stringify(stats));
    
    // Update UI
    const dailyEl = document.getElementById('stats-daily');
    const monthlyEl = document.getElementById('stats-monthly');
    const yearlyEl = document.getElementById('stats-yearly');
    const totalEl = document.getElementById('stats-total');
    
    if (dailyEl) dailyEl.textContent = stats.daily;
    if (monthlyEl) monthlyEl.textContent = stats.monthly;
    if (yearlyEl) yearlyEl.textContent = stats.yearly;
    if (totalEl) totalEl.textContent = stats.total;
}

function checkAdBlock() {
    const bait = document.createElement('div');
    bait.innerHTML = '&nbsp;';
    bait.className = 'adsbox';
    bait.style.position = 'absolute';
    bait.style.top = '-1000px';
    bait.style.left = '-1000px';
    bait.style.height = '1px';
    bait.style.width = '1px';
    
    document.body.appendChild(bait);
    
    setTimeout(() => {
        if (bait.offsetParent === null || bait.offsetHeight === 0 || bait.offsetWidth === 0 || window.getComputedStyle(bait).display === 'none') {
            const modal = document.getElementById('adblockModal');
            if (modal) {
                modal.style.display = 'flex';
                // Prevent scrolling
                document.body.style.overflow = 'hidden';
            }
        }
        document.body.removeChild(bait);
    }, 100);
}
