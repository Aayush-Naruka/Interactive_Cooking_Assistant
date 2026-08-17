// Main application script
class RecipeFinder {
    constructor() {
        this.ui = new RecipeUI();
        this.currentRecipes = [];
        this.searchHistory = [];
        this.maxHistoryItems = 10;
        
        this.initializeApp();
    }

    // Initialize the application
    initializeApp() {
        // Set API key from localStorage or input
        const apiKeyInput = document.getElementById('apiKeyInput');
        if (apiKeyInput) {
            // Load saved key if available
            const savedKey = recipeAPI.loadApiKey();
            if (savedKey) apiKeyInput.value = savedKey;
            // Set key on input change
            apiKeyInput.addEventListener('change', (e) => {
                recipeAPI.setApiKey(e.target.value);
            });
        }
        this.setupEventListeners();
        this.loadSearchHistory();
        this.setupAdvancedFilters();
    }

    // Setup event listeners
    setupEventListeners() {
        const searchForm = document.getElementById('searchForm');
        const searchInput = document.getElementById('searchInput');
        const clearBtn = document.getElementById('clearBtn');
        const randomBtn = document.getElementById('randomBtn');

        // Search form submission
        if (searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.performSearch();
            });
        }

        // Clear search button
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.clearSearch();
            });
        }

        // Random recipe button
        if (randomBtn) {
            randomBtn.addEventListener('click', () => {
                this.getRandomRecipes();
            });
        }

        // Search input changes
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.handleSearchInput(e.target.value);
            });

            // Enter key in search input
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.performSearch();
                }
            });
        }

        // Advanced filters toggle
        const filtersToggle = document.getElementById('filtersToggle');
        if (filtersToggle) {
            filtersToggle.addEventListener('click', () => {
                this.toggleAdvancedFilters();
            });
        }

        // Filter changes
        this.setupFilterListeners();
    }

    // Setup filter event listeners
    setupFilterListeners() {
        const filterElements = [
            'cuisineFilter',
            'dietFilter',
            'intoleranceFilter',
            'typeFilter',
            'maxReadyTime',
            'minHealthScore'
        ];

        filterElements.forEach(filterId => {
            const element = document.getElementById(filterId);
            if (element) {
                element.addEventListener('change', () => {
                    if (this.currentRecipes.length > 0) {
                        this.performSearch();
                    }
                });
            }
        });
    }

    // Handle search input changes
    handleSearchInput(value) {
        const clearBtn = document.getElementById('clearBtn');
        if (clearBtn) {
            clearBtn.style.display = value.trim() ? 'block' : 'none';
        }
    }

    // Perform recipe search
    async performSearch() {
        const searchInput = document.getElementById('searchInput');
        const query = searchInput.value.trim();

        if (!query) {
            this.ui.showError('Please enter a search term');
            return;
        }

        try {
            this.ui.showLoading();
            this.ui.hideError();

            const searchParams = this.buildSearchParams(query);
            const recipes = await recipeAPI.searchRecipes(
                searchParams.query,
                searchParams.diet,
                searchParams.cuisine,
                12 // number
            );

            this.currentRecipes = recipes;
            this.ui.displayRecipes(recipes);
            this.ui.showRecipeCount(recipes.length);

            // Add to search history
            this.addToSearchHistory(query);

        } catch (error) {
            console.error('Search error:', error);
            this.ui.showError('Failed to search recipes. Please try again.');
        } finally {
            this.ui.hideLoading();
        }
    }

    // Build search parameters including filters
    buildSearchParams(query) {
        const params = { query };

        // Add filters
        const cuisine = document.getElementById('cuisineFilter')?.value;
        const diet = document.getElementById('dietFilter')?.value;
        const intolerance = document.getElementById('intoleranceFilter')?.value;
        const type = document.getElementById('typeFilter')?.value;
        const maxReadyTime = document.getElementById('maxReadyTime')?.value;
        const minHealthScore = document.getElementById('minHealthScore')?.value;

        if (cuisine) params.cuisine = cuisine;
        if (diet) params.diet = diet;
        if (intolerance) params.intolerances = intolerance;
        if (type) params.type = type;
        if (maxReadyTime) params.maxReadyTime = parseInt(maxReadyTime);
        if (minHealthScore) params.minHealthScore = parseInt(minHealthScore);

        return params;
    }

    // Get random recipes
    async getRandomRecipes() {
        try {
            this.ui.showLoading();
            this.ui.hideError();

            const recipes = await recipeAPI.getRandomRecipes(12);
            
            this.currentRecipes = recipes;
            this.ui.displayRecipes(recipes);
            this.ui.showRecipeCount(recipes.length);

            // Clear search input
            const searchInput = document.getElementById('searchInput');
            if (searchInput) {
                searchInput.value = '';
                this.handleSearchInput('');
            }

        } catch (error) {
            console.error('Random recipes error:', error);
            this.ui.showError('Failed to load random recipes. Please try again.');
        } finally {
            this.ui.hideLoading();
        }
    }

    // Clear search
    clearSearch() {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }

        this.handleSearchInput('');
        this.ui.clearRecipes();
        this.currentRecipes = [];

        // Reset filters
        this.resetFilters();
    }

    // Reset all filters
    resetFilters() {
        const filterElements = [
            'cuisineFilter',
            'dietFilter',
            'intoleranceFilter',
            'typeFilter',
            'maxReadyTime',
            'minHealthScore'
        ];

        filterElements.forEach(filterId => {
            const element = document.getElementById(filterId);
            if (element) {
                element.value = '';
            }
        });
    }

    // Toggle advanced filters
    toggleAdvancedFilters() {
        const filtersPanel = document.getElementById('advancedFilters');
        const toggleBtn = document.getElementById('filtersToggle');
        
        if (filtersPanel && toggleBtn) {
            const isVisible = filtersPanel.style.display === 'block';
            filtersPanel.style.display = isVisible ? 'none' : 'block';
            toggleBtn.textContent = isVisible ? 'Show Filters' : 'Hide Filters';
        }
    }

    // Setup advanced filters
    setupAdvancedFilters() {
        // Initialize filter options
        this.populateFilterOptions();
        
        // Hide filters by default
        const filtersPanel = document.getElementById('advancedFilters');
        if (filtersPanel) {
            filtersPanel.style.display = 'none';
        }
    }

    // Populate filter dropdown options
    populateFilterOptions() {
        // Cuisine options
        const cuisineOptions = [
            'African', 'American', 'British', 'Cajun', 'Caribbean', 'Chinese',
            'Eastern European', 'European', 'French', 'German', 'Greek', 'Indian',
            'Irish', 'Italian', 'Japanese', 'Jewish', 'Korean', 'Latin American',
            'Mediterranean', 'Mexican', 'Middle Eastern', 'Nordic', 'Southern',
            'Spanish', 'Thai', 'Vietnamese'
        ];

        // Diet options
        const dietOptions = [
            'Gluten Free', 'Ketogenic', 'Vegetarian', 'Lacto-Vegetarian',
            'Ovo-Vegetarian', 'Vegan', 'Pescetarian', 'Paleo', 'Primal', 'Whole30'
        ];

        // Intolerance options
        const intoleranceOptions = [
            'Dairy', 'Egg', 'Gluten', 'Grain', 'Peanut', 'Seafood',
            'Sesame', 'Shellfish', 'Soy', 'Sulfite', 'Tree Nut', 'Wheat'
        ];

        // Meal type options
        const typeOptions = [
            'main course', 'side dish', 'dessert', 'appetizer', 'salad',
            'bread', 'breakfast', 'soup', 'beverage', 'sauce', 'marinade',
            'fingerfood', 'snack', 'drink'
        ];

        this.populateSelect('cuisineFilter', cuisineOptions);
        this.populateSelect('dietFilter', dietOptions);
        this.populateSelect('intoleranceFilter', intoleranceOptions);
        this.populateSelect('typeFilter', typeOptions);
    }

    // Populate select element with options
    populateSelect(selectId, options) {
        const select = document.getElementById(selectId);
        if (!select) return;

        // Clear existing options except the first one
        select.innerHTML = select.innerHTML.split('</option>')[0] + '</option>';
        
        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option.toLowerCase();
            optionElement.textContent = option;
            select.appendChild(optionElement);
        });
    }

    // Add search term to history
    addToSearchHistory(query) {
        // Remove if already exists
        this.searchHistory = this.searchHistory.filter(item => item !== query);
        
        // Add to beginning
        this.searchHistory.unshift(query);
        
        // Limit history size
        if (this.searchHistory.length > this.maxHistoryItems) {
            this.searchHistory = this.searchHistory.slice(0, this.maxHistoryItems);
        }

        this.saveSearchHistory();
        this.updateSearchSuggestions();
    }

    // Save search history to localStorage
    saveSearchHistory() {
        try {
            localStorage.setItem('recipeSearchHistory', JSON.stringify(this.searchHistory));
        } catch (error) {
            console.warn('Could not save search history:', error);
        }
    }

    // Load search history from localStorage
    loadSearchHistory() {
        try {
            const saved = localStorage.getItem('recipeSearchHistory');
            if (saved) {
                this.searchHistory = JSON.parse(saved);
            }
        } catch (error) {
            console.warn('Could not load search history:', error);
            this.searchHistory = [];
        }
    }

    // Update search suggestions
    updateSearchSuggestions() {
        // This could be implemented to show search suggestions
        // For now, we'll just log the history
        console.log('Search history:', this.searchHistory);
    }

    // Handle keyboard shortcuts
    handleKeyboardShortcuts(event) {
        // Ctrl/Cmd + K to focus search
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            const searchInput = document.getElementById('searchInput');
            if (searchInput) {
                searchInput.focus();
            }
        }

        // Escape to clear search
        if (event.key === 'Escape') {
            const searchInput = document.getElementById('searchInput');
            if (searchInput && document.activeElement === searchInput) {
                this.clearSearch();
            }
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check if required elements exist
    const requiredElements = ['searchForm', 'searchInput', 'recipeGrid'];
    const missingElements = requiredElements.filter(id => !document.getElementById(id));
    
    if (missingElements.length > 0) {
        console.error('Missing required elements:', missingElements);
        return;
    }

    // Initialize the app
    const app = new RecipeFinder();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (event) => {
        app.handleKeyboardShortcuts(event);
    });

    // Handle online/offline events
    window.addEventListener('online', () => {
        console.log('Connection restored');
    });

    window.addEventListener('offline', () => {
        console.log('Connection lost');
        app.ui.showError('You are offline. Some features may not work.');
    });

    // Expose app to global scope for debugging
    window.recipeFinder = app;
});

// Service worker registration (if available)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}