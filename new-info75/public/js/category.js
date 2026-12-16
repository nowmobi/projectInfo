
class CategoryPage {
    
    constructor() {
        this.currentCategory = null;
        this.articles = [];
        this.categories = [];
        this.sidebarMenu = null;
        this.init();
    }

    
    async init() {
       
        this.showLoadingState();
        
        await this.loadData();
        this.setupEventListeners();
        
       
        const urlParams = new URLSearchParams(window.location.search);
        const type = urlParams.get('type');
        
        if (type) {
           
            const decodedType = decodeURIComponent(type);
            this.showArticlesByType(decodedType);
        } else {
            this.renderCategories();
        }
        

    }

    
    async loadData() {
        const maxRetries = 3;
        let retryCount = 0;
        
        while (retryCount < maxRetries) {
            try {
                const response = await fetch(RemoteDataConfig.dbUrl, { cache: 'no-store' });
                
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                
                const rawData = await response.json();
                const articles = RemoteDataConfig.extractArticles(rawData);
                
                if (!Array.isArray(articles) || articles.length === 0) {
                    throw new Error('Invalid or empty data received');
                }
                
                this.articles = articles;
                this.categories = this.extractCategoriesFromArticles();
                this.initializeSidebarMenu();
                
                try {
                    localStorage.setItem('cachedArticles', JSON.stringify(this.articles));
                    localStorage.setItem('cachedArticlesTimestamp', Date.now());
                } catch (e) {
                    }
                
                break;
                
            } catch (error) {
                retryCount++;
                if (retryCount >= maxRetries) {
                    this.showError(`Failed to load articles after ${maxRetries} attempts. Please check your connection and refresh the page.`);
                    this.loadFallbackData();
                } else {
                    await new Promise(resolve => setTimeout(resolve, retryCount * 1000));
                }
            }
        }
    }

    
    setupEventListeners() {

       
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            const debouncedSearch = Utils.debounce((query) => {
                this.handleSearch(query);
            }, 300);

            searchInput.addEventListener('input', (e) => {
                debouncedSearch(e.target.value);
            });
        }
        
        this.initializeSidebarMenu();
    }
    
    
    initializeSidebarMenu() {
        if (typeof SidebarMenu === 'undefined') return;

        const sidebarCategories = this.categories.map(category => ({
            id: category.id,
            name: category.name
        }));

        if (!this.sidebarMenu) {
            this.sidebarMenu = new SidebarMenu({
                categories: sidebarCategories,
                fetchCategories: sidebarCategories.length === 0
            });
        } else {
            this.sidebarMenu.updateCategories(sidebarCategories);
        }
    }
    
    
    showError(message) {
        const categoryGrid = document.querySelector('.cat-grid');
        if (categoryGrid) {
            categoryGrid.innerHTML = `
                <div class="error-state">
                    <div class="error-icon">⚠️</div>
                    <div class="error-text">${message}</div>
                    <button class="retry-btn">Retry</button>
                </div>
            `;
            
           
            const retryBtn = categoryGrid.querySelector('.retry-btn');
            if (retryBtn) {
                retryBtn.addEventListener('click', () => this.retryLoadData());
            }
        }
        
    }
    
    
    async retryLoadData() {
        this.showLoadingState();
        await this.loadData();
    }
    
    
    showLoadingState() {
        const categoryGrid = document.querySelector('.cat-grid');
        if (categoryGrid) {
            categoryGrid.innerHTML = `
                <div class="loading-state">
                    <div class="loading-icon">⏳</div>
                    <div class="loading-text">Loading articles...</div>
                </div>
            `;
        }
    }
    
    
    loadFallbackData() {
       
        const cachedData = localStorage.getItem('cachedArticles');
        if (cachedData) {
            try {
                const parsedData = JSON.parse(cachedData);
                if (Array.isArray(parsedData) && parsedData.length > 0) {
                    this.articles = parsedData;
                    this.categories = this.extractCategoriesFromArticles();
                    this.initializeSidebarMenu();
                    this.showCacheNotice();
                    return;
                }
            } catch (e) {
                }
        }
        
       
        this.showDefaultCategories();
    }
    
    
    showCacheNotice() {
        const categoryGrid = document.querySelector('.cat-grid');
        if (categoryGrid) {
            categoryGrid.innerHTML = `
                <div class="cache-notice">
                    <div class="notice-icon">📋</div>
                    <div class="notice-text">Showing cached data</div>
                    <div class="notice-subtext">Some content may be outdated</div>
                    <button class="refresh-btn">Refresh Now</button>
                </div>
            `;
            
            const refreshBtn = categoryGrid.querySelector('.refresh-btn');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => this.refreshData());
            }
        }
        
        this.renderCategories();
    }
    
    
    showDefaultCategories() {
        const categoryGrid = document.querySelector('.cat-grid');
        if (categoryGrid) {
            categoryGrid.innerHTML = `
                <div class="default-categories">
                    <div class="default-icon">📚</div>
                    <div class="default-text">Default Categories</div>
                    <div class="default-subtext">Please check your connection and try again</div>
                    <button class="refresh-btn">Refresh Now</button>
                </div>
            `;
            
           
            const refreshBtn = categoryGrid.querySelector('.refresh-btn');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => this.refreshData());
            }
        }
    }
    
    
    async refreshData() {
        this.showLoadingState();
        await this.loadData();
    }

    
    extractCategoriesFromArticles() {
        const categoryMap = new Map();
        
        this.articles.forEach(article => {
            if (article.type && !categoryMap.has(article.type)) {
                categoryMap.set(article.type, {
                    id: article.type,
                    name: article.type,
                    count: 1
                });
            } else if (article.type) {
                categoryMap.get(article.type).count++;
            }
        });
        
        return Array.from(categoryMap.values());
    }

    
    showArticlesByType(type) {
        const filteredArticles = this.articles.filter(article => {
            if (!article || !article.id) return false;
            const articleId = String(article.id).trim();
            if (articleId === "" || articleId === "undefined" || articleId === "null") return false;
            return article.type === type;
        });
        this.currentCategory = type;
        this.renderArticles(filteredArticles, type);
    }

    
    renderArticles(articles, categoryName, emptyStateOptions = {}) {
        const categoryGrid = document.querySelector('.cat-grid');
        if (categoryGrid) {
            categoryGrid.style.display = 'none';
        }

        const articlesSection = document.getElementById('currentCategoryArticles');
        const articlesContainer = document.getElementById('categoryArticlesContainer');
        const categoryHeader = document.getElementById('categoryHeader');
        const categoryTitle = document.getElementById('categoryTitle');
        
        if (!articlesSection || !articlesContainer) {
            return;
        }

        articlesSection.style.display = 'block';
        
       
        if (categoryHeader && categoryName) {
            categoryHeader.style.display = 'flex';
            if (categoryTitle) {
                categoryTitle.textContent = categoryName;
            }
            
           
            const categoryIcon = categoryHeader.querySelector('.category-section-icon');
            if (categoryIcon) {
                categoryIcon.remove();
            }
        } else if (categoryHeader) {
           
            categoryHeader.style.display = 'none';
        }
        
       
        Utils.setupArticlesContainer(articlesContainer);

        if (!articles.length) {
            const emptyIcon = emptyStateOptions.icon || '📭';
            const emptyText = emptyStateOptions.text || 'No articles found';
            const emptySubtext = emptyStateOptions.subtext || 'Please select another category or check back later';
            
            articlesContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">${emptyIcon}</div>
                    <div class="empty-state-text">${emptyText}</div>
                    <div class="empty-state-subtext">${emptySubtext}</div>
                </div>
            `;
            return;
        }

       
        const articlesHTML = articles.map((article, index) => {
            let html = Utils.generateArticleListCardHTML(article, 2);
            if ((index + 1) === 3) {
                html += `
                    <div class="ads">
                        <div id="div-gpt-ad-category2"></div>
                    </div>
                `;
            }
            return html;
        }).join('');

        articlesContainer.innerHTML = articlesHTML;
    }

    
    renderCategories() {
        const categoryGrid = document.querySelector('.cat-grid');
        const articlesSection = document.getElementById('currentCategoryArticles');
        const articlesContainer = document.getElementById('categoryArticlesContainer');
        const categoryHeader = document.getElementById('categoryHeader');
        
        if (!categoryGrid) {
            return;
        }
        
        categoryGrid.innerHTML = '';
        categoryGrid.style.display = 'grid';
        
        if (articlesSection) {
            articlesSection.style.display = 'none';
        }
        if (articlesContainer) {
            articlesContainer.innerHTML = '';
        }
        if (categoryHeader) {
            categoryHeader.style.display = 'none';
        }
        
        if (!this.categories.length) {
            categoryGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <div class="empty-state-text">No categories found</div>
                    <div class="empty-state-subtext">Please try refreshing the page</div>
                </div>
            `;
            return;
        }

        const gridHTML = this.categories.map(category => `
            <div class="cat-card" data-category="${category.name}">
                <div class="cat-card-icon">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2.5v2M4.5 5l1.5 1.5M19.5 5L18 6.5M2.5 12h2M19.5 12h2M5 19l1.5-1.5M19 19l-1.5-1.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
                        <path d="M8 14a5 5 0 118 0c-.8.7-1 1.4-1 2.2V17H9v-.8c0-.8-.2-1.5-1-2.2z" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" fill="none"/>
                        <path d="M10 11.5a2.2 2.2 0 014 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        <path d="M9 19.5h6M10.5 22h3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
                    </svg>
                </div>
                <h3 class="cat-card-title">${category.name}</h3>
                <p class="cat-card-count">${category.count} articles</p>
            </div>
        `).join('');

        categoryGrid.innerHTML = gridHTML;

       
        this.bindCategoryEvents();
    }

    
    bindCategoryEvents() {
        const categoryCards = document.querySelectorAll('.cat-card');
        categoryCards.forEach(card => {
            card.addEventListener('click', (e) => {
                const categoryName = card.dataset.category;
                if (categoryName) {
                    this.showArticlesByType(categoryName);
                }
            });
        });
    }


    
    handleSearch(query) {
        if (!query.trim()) {
            if (this.currentCategory) {
                const filteredArticles = this.articles.filter(article => {
                    if (!article || !article.id) return false;
                    const articleId = String(article.id).trim();
                    if (articleId === "" || articleId === "undefined" || articleId === "null") return false;
                    return article.type === this.currentCategory;
                });
                this.renderArticles(filteredArticles, this.currentCategory);
            } else {
                this.renderCategories();
            }
            return;
        }

        const searchTerm = query.toLowerCase();
        const filteredArticles = this.articles.filter(article => {
            if (!article || !article.id) return false;
            const articleId = String(article.id).trim();
            if (articleId === "" || articleId === "undefined" || articleId === "null") return false;
            return (article.title || '').toLowerCase().includes(searchTerm) ||
                   (article.summary && article.summary.toLowerCase().includes(searchTerm)) ||
                   (article.type || '').toLowerCase().includes(searchTerm);
        });

        this.renderSearchResults(filteredArticles);
    }

    
    renderSearchResults(filteredArticles) {
       
       
        this.renderArticles(filteredArticles, null, {
            icon: '🔍',
            text: 'No related articles found',
            subtext: 'Please try other search keywords'
        });
    }

}


document.addEventListener('DOMContentLoaded', () => {
    new CategoryPage();
});

