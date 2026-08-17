// UI management functions with timer support
class RecipeUI {
    constructor() {
        this.elements = {
            loading: document.getElementById('loading'),
            noResults: document.getElementById('noResults'),
            errorMessage: document.getElementById('errorMessage'),
            recipeGrid: document.getElementById('recipeGrid'),
            recipeModal: document.getElementById('recipeModal'),
            modalBody: document.getElementById('modalBody'),
            searchBtn: document.getElementById('searchBtn'),
            closeModal: document.getElementById('closeModal'),
            modalOverlay: document.querySelector('.modal-overlay')
        };
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        if (this.elements.closeModal) {
            this.elements.closeModal.addEventListener('click', () => this.closeRecipeModal());
        }
        const overlay = document.querySelector('.modal-overlay');
        if (overlay) {
            overlay.addEventListener('click', () => this.closeRecipeModal());
        }
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.elements.recipeModal.style.display === 'block') {
                this.closeRecipeModal();
            }
        });
    }

    showLoading() {
        this.elements.loading.style.display = 'block';
        this.elements.recipeGrid.style.display = 'none';
        this.elements.noResults.style.display = 'none';
        this.elements.searchBtn.disabled = true;
    }

    hideLoading() {
        this.elements.loading.style.display = 'none';
        this.elements.recipeGrid.style.display = 'grid';
        this.elements.searchBtn.disabled = false;
    }

    showNoResults() {
        this.elements.noResults.style.display = 'block';
        this.elements.recipeGrid.style.display = 'none';
    }

    hideNoResults() {
        this.elements.noResults.style.display = 'none';
    }

    showError(message) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.style.display = 'block';
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }

    hideError() {
        this.elements.errorMessage.style.display = 'none';
    }

    displayRecipes(recipes) {
        if (recipes.length === 0) {
            this.showNoResults();
            return;
        }
        this.hideNoResults();
        this.elements.recipeGrid.innerHTML = recipes.map(recipe => this.createRecipeCard(recipe)).join('');
        this.addRecipeCardListeners();
    }

    createRecipeCard(recipe) {
        const readyInMinutes = recipe.readyInMinutes || 'N/A';
        const servings = recipe.servings || 'N/A';
        const summary = recipe.summary ? 
            this.stripHtmlTags(recipe.summary).substring(0, 100) + '...' : 
            'Delicious recipe to try!';
        return `
            <div class="recipe-card" data-recipe-id="${recipe.id}">
                <div class="recipe-image">
                    ${recipe.image ? 
                        `<img src="${recipe.image}" alt="${recipe.title}" loading="lazy">` : 
                        '<div class="placeholder-image">🍽️</div>'
                    }
                </div>
                <div class="recipe-content">
                    <h3 class="recipe-title">${recipe.title}</h3>
                    <div class="recipe-meta">
                        <span>⏱️ ${readyInMinutes} min</span>
                        <span>👥 ${servings} servings</span>
                        ${recipe.healthScore ? `<span>💚 ${recipe.healthScore}</span>` : ''}
                    </div>
                    <p class="recipe-description">${summary}</p>
                </div>
            </div>
        `;
    }

    addRecipeCardListeners() {
        document.querySelectorAll('.recipe-card').forEach(card => {
            card.addEventListener('click', async () => {
                const recipeId = parseInt(card.getAttribute('data-recipe-id'));
                await this.showRecipeModal(recipeId);
            });
        });
    }

    async showRecipeModal(recipeId) {
        try {
            this.showModalLoading();
            const recipe = await recipeAPI.getRecipeDetails(recipeId);
            this.elements.modalBody.innerHTML = this.createRecipeModalContent(recipe);
            this.elements.recipeModal.style.display = 'block';
            const overlay = document.querySelector('.modal-overlay');
            if (overlay) overlay.style.display = 'block';
            document.body.style.overflow = 'hidden';
            this.setupInstructionTimers();
        } catch (error) {
            console.error('Error loading recipe details:', error);
            this.showError('Failed to load recipe details. Please try again.');
            this.closeRecipeModal();
        }
    }

    showModalLoading() {
        this.elements.modalBody.innerHTML = `
            <div class="modal-loading">
                <div class="loading-spinner"></div>
                <p>Loading recipe details...</p>
            </div>
        `;
        this.elements.recipeModal.style.display = 'block';
        const overlay = document.querySelector('.modal-overlay');
        if (overlay) overlay.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeRecipeModal() {
        this.elements.recipeModal.style.display = 'none';
        const overlay = document.querySelector('.modal-overlay');
        if (overlay) overlay.style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    createRecipeModalContent(recipe) {
        const instructions = this.getInstructions(recipe);
        const ingredients = recipe.extendedIngredients || [];
        const instructionsHTML = instructions.map((instruction, index) => {
            const timeMatch = instruction.match(/(\d+)\s*(minutes|min|hours|hour)/i);
            let seconds = 0;
            if (timeMatch) {
                const num = parseInt(timeMatch[1]);
                if (/hour/i.test(timeMatch[2])) {
                    seconds = num * 3600;
                } else {
                    seconds = num * 60;
                }
            }
            return `
                <li>
                    <div class="instruction-text">${instruction}</div>
                    <div class="timer-controls">
                        ${seconds > 0 ? `
                            <button class="start-timer-btn" data-seconds="${seconds}" data-index="${index}">Start Timer</button>
                            <span class="timer-display" id="timer-${index}"></span>
                        ` : '<span class="no-timer">No timer</span>'}
                    </div>
                </li>
            `;
        }).join('');
        return `
            <div class="modal-recipe-content">
                <h2 class="modal-recipe-title">${recipe.title}</h2>
                <div class="modal-section">
                    <h3>Ingredients</h3>
                    <ul class="ingredients-list">${ingredients.map(ing => `<li>${ing.original}</li>`).join('')}</ul>
                </div>
                <div class="modal-section">
                    <h3>Instructions</h3>
                    <ol class="instructions-list">${instructionsHTML}</ol>
                </div>
            </div>
        `;
    }

    getInstructions(recipe) {
        if (recipe.analyzedInstructions && recipe.analyzedInstructions.length > 0) {
            return recipe.analyzedInstructions[0].steps.map(step => step.step);
        }
        if (recipe.instructions && typeof recipe.instructions === 'string') {
            return recipe.instructions.split(/\d+\.|\\n/).filter(step => step.trim().length > 10).map(step => step.trim());
        }
        return [];
    }

    setupInstructionTimers() {
        const buttons = document.querySelectorAll('.start-timer-btn');
        buttons.forEach(button => {
            button.addEventListener('click', () => {
                const index = button.getAttribute('data-index');
                const display = document.getElementById(`timer-${index}`);
                let seconds = parseInt(button.getAttribute('data-seconds'));
                if (button.textContent === 'Start Timer') {
                    button.textContent = 'Stop Timer';
                    this.startCountdown(display, button, seconds);
                } else {
                    button.textContent = 'Start Timer';
                    display.textContent = '';
                    if (button.timerInterval) clearInterval(button.timerInterval);
                }
            });
        });
    }

    startCountdown(display, button, seconds) {
        const updateDisplay = () => {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            display.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        };
        updateDisplay();
        button.timerInterval = setInterval(() => {
            seconds--;
            updateDisplay();
            if (seconds <= 0) {
                clearInterval(button.timerInterval);
                display.textContent = "✅ Done!";
                button.textContent = 'Start Timer';
            }
        }, 1000);
    }

    stripHtmlTags(html) {
        const temp = document.createElement('div');
        temp.innerHTML = html;
        return temp.textContent || temp.innerText || '';
    }
}
