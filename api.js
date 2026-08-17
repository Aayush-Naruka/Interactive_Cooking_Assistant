// API configuration and functions
class RecipeAPI {
    constructor() {
        this.baseURL = 'https://api.spoonacular.com/recipes';
        this.apiKey = '2ef1e2ea89ad43278cd2eec3082df282';
    }

    // Set API key
    setApiKey(key) {
        this.apiKey = key;
        // Save to localStorage
        if (key) {
            localStorage.setItem('spoonacular_api_key', key);
        }
    }

    // Get API key from localStorage
    loadApiKey() {
        const savedApiKey = localStorage.getItem('spoonacular_api_key');
        if (savedApiKey) {
            this.apiKey = savedApiKey;
            return savedApiKey;
        }
        return null;
    }

    // Search recipes using Spoonacular API
    async searchRecipes(query, diet, cuisine, number = 12) {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        const params = new URLSearchParams({
            apiKey: this.apiKey,
            number: number,
            addRecipeInformation: true,
            fillIngredients: true
        });

        if (query) params.append('query', query);
        if (diet) params.append('diet', diet);
        if (cuisine) params.append('cuisine', cuisine);

        try {
            const response = await fetch(`${this.baseURL}/complexSearch?${params}`);
            
            if (!response.ok) {
                await this.handleAPIError(response);
            }

            const data = await response.json();
            return data.results || [];
        } catch (error) {
            console.error('Search recipes error:', error);
            throw error;
        }
    }

    // Get detailed recipe information
    async getRecipeDetails(recipeId) {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        try {
            const response = await fetch(`${this.baseURL}/${recipeId}/information?apiKey=${this.apiKey}`);
            
            if (!response.ok) {
                await this.handleAPIError(response);
            }

            return await response.json();
        } catch (error) {
            console.error('Get recipe details error:', error);
            throw error;
        }
    }

    // Get random recipes
    async getRandomRecipes(number = 6, tags = '') {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        const params = new URLSearchParams({
            apiKey: this.apiKey,
            number: number
        });

        if (tags) params.append('tags', tags);

        try {
            const response = await fetch(`${this.baseURL}/random?${params}`);
            
            if (!response.ok) {
                await this.handleAPIError(response);
            }

            const data = await response.json();
            return data.recipes || [];
        } catch (error) {
            console.error('Get random recipes error:', error);
            throw error;
        }
    }

    // Get similar recipes
    async getSimilarRecipes(recipeId, number = 6) {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        try {
            const response = await fetch(`${this.baseURL}/${recipeId}/similar?apiKey=${this.apiKey}&number=${number}`);
            
            if (!response.ok) {
                await this.handleAPIError(response);
            }

            return await response.json();
        } catch (error) {
            console.error('Get similar recipes error:', error);
            throw error;
        }
    }

    // Handle API errors
    async handleAPIError(response) {
        let errorMessage = 'API request failed';
        
        try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
        } catch (e) {
            // If we can't parse the error response, use status-based messages
        }

        switch (response.status) {
            case 401:
                throw new Error('Invalid API key. Please check your Spoonacular API key.');
            case 402:
                throw new Error('API quota exceeded. Please check your Spoonacular plan.');
            case 403:
                throw new Error('Access forbidden. Please check your API permissions.');
            case 404:
                throw new Error('Recipe not found.');
            case 429:
                throw new Error('Too many requests. Please wait a moment and try again.');
            case 500:
                throw new Error('Server error. Please try again later.');
            default:
                throw new Error(`${errorMessage} (Status: ${response.status})`);
        }
    }

    // Check if API key is valid
    async validateApiKey() {
        if (!this.apiKey) {
            return false;
        }

        try {
            // Make a simple API call to test the key
            await this.getRandomRecipes(1);
            return true;
        } catch (error) {
            console.error('API key validation failed:', error);
            return false;
        }
    }

    // Get recipe nutrition information
    async getRecipeNutrition(recipeId) {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        try {
            const response = await fetch(`${this.baseURL}/${recipeId}/nutritionWidget.json?apiKey=${this.apiKey}`);
            
            if (!response.ok) {
                await this.handleAPIError(response);
            }

            return await response.json();
        } catch (error) {
            console.error('Get recipe nutrition error:', error);
            throw error;
        }
    }

    // Search recipes by ingredients
    async searchRecipesByIngredients(ingredients, number = 12) {
        if (!this.apiKey) {
            throw new Error('API key is required');
        }

        const params = new URLSearchParams({
            apiKey: this.apiKey,
            ingredients: ingredients.join(','),
            number: number,
            ranking: 1,
            ignorePantry: true
        });

        try {
            const response = await fetch(`${this.baseURL}/findByIngredients?${params}`);
            
            if (!response.ok) {
                await this.handleAPIError(response);
            }

            return await response.json();
        } catch (error) {
            console.error('Search recipes by ingredients error:', error);
            throw error;
        }
    }
}

// Create a global instance
const recipeAPI = new RecipeAPI();