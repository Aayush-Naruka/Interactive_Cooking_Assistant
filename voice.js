// Voice Assistant Module for Recipe Finder
class VoiceAssistant {
    constructor() {
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isListening = false;
        this.isSupported = this.checkSupport();
        this.currentVoice = null;
        this.speechRate = 1;
        this.speechPitch = 1;
        this.speechVolume = 1;
        
        // Voice commands configuration
        this.commands = {
            search: ['search for', 'find', 'look for', 'show me'],
            random: ['random recipe', 'surprise me', 'random', 'get random'],
            clear: ['clear', 'reset', 'start over'],
            help: ['help', 'what can you do', 'commands'],
            stop: ['stop', 'quiet', 'shut up'],
            repeat: ['repeat', 'say again', 'read again'],
            next: ['next', 'continue', 'go on'],
            back: ['back', 'previous', 'go back'],
            ingredients: ['ingredients', 'what do I need', 'shopping list'],
            instructions: ['instructions', 'how to make', 'steps', 'recipe steps'],
            timer: ['start timer', 'set timer', 'timer'],
            close: ['close', 'exit', 'done']
        };
        
        this.currentRecipe = null;
        this.currentStep = 0;
        this.isReadingInstructions = false;
        
        this.initializeVoice();
        this.setupUI();
    }

    // Check if speech recognition and synthesis are supported
    checkSupport() {
        const hasRecognition = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
        const hasSynthesis = 'speechSynthesis' in window;
        
        if (!hasRecognition) {
            console.warn('Speech recognition not supported in this browser');
        }
        if (!hasSynthesis) {
            console.warn('Speech synthesis not supported in this browser');
        }
        
        return hasRecognition && hasSynthesis;
    }

    // Initialize speech recognition
    initializeVoice() {
        if (!this.isSupported) return;

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
        this.recognition.maxAlternatives = 3;

        this.recognition.onstart = () => {
            this.isListening = true;
            this.updateVoiceButton();
            this.showVoiceIndicator('Listening...');
        };

        this.recognition.onend = () => {
            this.isListening = false;
            this.updateVoiceButton();
            this.hideVoiceIndicator();
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            this.isListening = false;
            this.updateVoiceButton();
            this.hideVoiceIndicator();
            
            if (event.error === 'not-allowed') {
                this.showNotification('Microphone access denied. Please allow microphone access to use voice commands.', 'error');
            }
        };

        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            this.showVoiceIndicator(interimTranscript || finalTranscript);

            if (finalTranscript) {
                this.processVoiceCommand(finalTranscript.toLowerCase().trim());
            }
        };

        // Load available voices
        this.synthesis.addEventListener('voiceschanged', () => {
            this.loadVoices();
        });
        
        // Initial voice load
        setTimeout(() => this.loadVoices(), 100);
    }

    // Load available voices
    loadVoices() {
        const voices = this.synthesis.getVoices();
        this.currentVoice = voices.find(voice => voice.lang.startsWith('en')) || voices[0];
    }

    // Setup voice UI elements
    setupUI() {
        this.createVoiceButton();
        this.createVoiceIndicator();
        this.createVoiceSettings();
        this.createNotificationArea();
    }

    // Create voice control button
    createVoiceButton() {
        const voiceButton = document.createElement('button');
        voiceButton.id = 'voiceButton';
        voiceButton.className = 'voice-btn';
        voiceButton.innerHTML = '🎤 Voice Commands';
        voiceButton.title = 'Click to start/stop voice commands';
        
        voiceButton.addEventListener('click', () => {
            this.toggleVoiceRecognition();
        });

        // Add to search form
        const searchForm = document.querySelector('.search-form');
        if (searchForm) {
            searchForm.appendChild(voiceButton);
        }
    }

    // Create voice indicator
    createVoiceIndicator() {
        const indicator = document.createElement('div');
        indicator.id = 'voiceIndicator';
        indicator.className = 'voice-indicator';
        indicator.style.display = 'none';
        
        document.body.appendChild(indicator);
    }

    // Create voice settings panel
    createVoiceSettings() {
        const settingsPanel = document.createElement('div');
        settingsPanel.id = 'voiceSettings';
        settingsPanel.className = 'voice-settings';
        settingsPanel.innerHTML = `
            <h4>🎵 Voice Settings</h4>
            <div class="voice-controls">
                <label>
                    Speed: <input type="range" id="speechRate" min="0.5" max="2" step="0.1" value="1">
                    <span id="rateValue">1</span>
                </label>
                <label>
                    Pitch: <input type="range" id="speechPitch" min="0" max="2" step="0.1" value="1">
                    <span id="pitchValue">1</span>
                </label>
                <label>
                    Volume: <input type="range" id="speechVolume" min="0" max="1" step="0.1" value="1">
                    <span id="volumeValue">1</span>
                </label>
                <button id="testVoice" class="test-voice-btn">Test Voice</button>
            </div>
        `;

        // Add after search container
        const searchContainer = document.querySelector('.search-container');
        if (searchContainer) {
            searchContainer.parentNode.insertBefore(settingsPanel, searchContainer.nextSibling);
        }

        // Setup event listeners for voice settings
        this.setupVoiceSettingsListeners();
    }

    // Setup voice settings event listeners
    setupVoiceSettingsListeners() {
        const rateSlider = document.getElementById('speechRate');
        const pitchSlider = document.getElementById('speechPitch');
        const volumeSlider = document.getElementById('speechVolume');
        const testButton = document.getElementById('testVoice');

        if (rateSlider) {
            rateSlider.addEventListener('input', (e) => {
                this.speechRate = parseFloat(e.target.value);
                document.getElementById('rateValue').textContent = this.speechRate;
            });
        }

        if (pitchSlider) {
            pitchSlider.addEventListener('input', (e) => {
                this.speechPitch = parseFloat(e.target.value);
                document.getElementById('pitchValue').textContent = this.speechPitch;
            });
        }

        if (volumeSlider) {
            volumeSlider.addEventListener('input', (e) => {
                this.speechVolume = parseFloat(e.target.value);
                document.getElementById('volumeValue').textContent = this.speechVolume;
            });
        }

        if (testButton) {
            testButton.addEventListener('click', () => {
                this.speak('This is a test of the voice settings. How do I sound?');
            });
        }
    }

    // Create notification area
    createNotificationArea() {
        const notificationArea = document.createElement('div');
        notificationArea.id = 'voiceNotifications';
        notificationArea.className = 'voice-notifications';
        document.body.appendChild(notificationArea);
    }

    // Toggle voice recognition
    toggleVoiceRecognition() {
        if (!this.isSupported) {
            this.showNotification('Voice commands are not supported in this browser.', 'error');
            return;
        }

        if (this.isListening) {
            this.stopListening();
        } else {
            this.startListening();
        }
    }

    // Start listening for voice commands
    startListening() {
        try {
            this.recognition.start();
            this.speak('Voice commands activated. You can now speak your commands.');
        } catch (error) {
            console.error('Error starting speech recognition:', error);
            this.showNotification('Failed to start voice recognition.', 'error');
        }
    }

    // Stop listening for voice commands
    stopListening() {
        if (this.recognition) {
            this.recognition.stop();
        }
        this.synthesis.cancel(); // Stop any current speech
    }

    // Update voice button appearance
    updateVoiceButton() {
        const button = document.getElementById('voiceButton');
        if (button) {
            if (this.isListening) {
                button.innerHTML = '🔴 Stop Listening';
                button.classList.add('listening');
            } else {
                button.innerHTML = '🎤 Voice Commands';
                button.classList.remove('listening');
            }
        }
    }

    // Show voice indicator
    showVoiceIndicator(text) {
        const indicator = document.getElementById('voiceIndicator');
        if (indicator) {
            indicator.textContent = text;
            indicator.style.display = 'block';
        }
    }

    // Hide voice indicator
    hideVoiceIndicator() {
        const indicator = document.getElementById('voiceIndicator');
        if (indicator) {
            indicator.style.display = 'none';
        }
    }

    // Process voice commands
    processVoiceCommand(command) {
        console.log('Processing command:', command);
        
        // Search commands
        if (this.matchesCommand(command, this.commands.search)) {
            const searchTerm = this.extractSearchTerm(command);
            if (searchTerm) {
                this.executeSearch(searchTerm);
            } else {
                this.speak('What would you like to search for?');
            }
            return;
        }

        // Random recipe
        if (this.matchesCommand(command, this.commands.random)) {
            this.executeRandomSearch();
            return;
        }

        // Clear search
        if (this.matchesCommand(command, this.commands.clear)) {
            this.executeClear();
            return;
        }

        // Help command
        if (this.matchesCommand(command, this.commands.help)) {
            this.provideHelp();
            return;
        }

        // Stop speaking
        if (this.matchesCommand(command, this.commands.stop)) {
            this.synthesis.cancel();
            this.speak('Okay, I\'ll be quiet.');
            return;
        }

        // Repeat last instruction
        if (this.matchesCommand(command, this.commands.repeat)) {
            if (this.currentRecipe && this.isReadingInstructions) {
                this.readCurrentStep();
            } else {
                this.speak('Nothing to repeat. Open a recipe first.');
            }
            return;
        }

        // Next instruction
        if (this.matchesCommand(command, this.commands.next)) {
            this.readNextStep();
            return;
        }

        // Previous instruction
        if (this.matchesCommand(command, this.commands.back)) {
            this.readPreviousStep();
            return;
        }

        // Read ingredients
        if (this.matchesCommand(command, this.commands.ingredients)) {
            this.readIngredients();
            return;
        }

        // Read instructions
        if (this.matchesCommand(command, this.commands.instructions)) {
            this.readInstructions();
            return;
        }

        // Timer commands
        if (this.matchesCommand(command, this.commands.timer)) {
            this.handleTimerCommand(command);
            return;
        }

        // Close modal
        if (this.matchesCommand(command, this.commands.close)) {
            this.closeModal();
            return;
        }

        // If no command matched, provide feedback
        this.speak('Sorry, I didn\'t understand that command. Say "help" to hear available commands.');
    }

    // Check if command matches any of the patterns
    matchesCommand(command, patterns) {
        return patterns.some(pattern => command.includes(pattern));
    }

    // Extract search term from voice command
    extractSearchTerm(command) {
        const searchPatterns = this.commands.search;
        for (const pattern of searchPatterns) {
            if (command.includes(pattern)) {
                return command.replace(pattern, '').trim();
            }
        }
        return null;
    }

    // Execute search with voice input
    executeSearch(searchTerm) {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = searchTerm;
            this.speak(`Searching for ${searchTerm}`);
            
            // Trigger search
            const searchForm = document.getElementById('searchForm');
            if (searchForm) {
                searchForm.dispatchEvent(new Event('submit'));
            }
        }
    }

    // Execute random recipe search
    executeRandomSearch() {
        this.speak('Getting random recipes for you');
        const randomBtn = document.getElementById('randomBtn');
        if (randomBtn) {
            randomBtn.click();
        }
    }

    // Execute clear search
    executeClear() {
        this.speak('Clearing search');
        const clearBtn = document.getElementById('clearBtn');
        if (clearBtn) {
            clearBtn.click();
        }
    }

    // Provide help information
    provideHelp() {
        const helpText = `Here are the voice commands you can use:
        Say "search for" followed by ingredients or recipe names to search.
        Say "random recipe" to get random recipes.
        Say "clear" to clear the search.
        Say "ingredients" to hear the ingredients of an open recipe.
        Say "instructions" to hear the cooking steps.
        Say "next" or "back" to navigate through recipe steps.
        Say "start timer" to set cooking timers.
        Say "stop" to stop me from talking.
        Say "close" to close the recipe details.`;
        
        this.speak(helpText);
    }

    // Read recipe ingredients
    readIngredients() {
        const modal = document.getElementById('recipeModal');
        if (modal && modal.style.display === 'block') {
            const ingredientsList = document.querySelector('.ingredients-list');
            if (ingredientsList) {
                const ingredients = Array.from(ingredientsList.querySelectorAll('li'))
                    .map(li => li.textContent);
                
                if (ingredients.length > 0) {
                    const ingredientsText = `Here are the ingredients you'll need: ${ingredients.join(', ')}`;
                    this.speak(ingredientsText);
                } else {
                    this.speak('No ingredients found for this recipe.');
                }
            }
        } else {
            this.speak('Please open a recipe first to hear the ingredients.');
        }
    }

    // Read recipe instructions
    readInstructions() {
        const modal = document.getElementById('recipeModal');
        if (modal && modal.style.display === 'block') {
            const instructionsList = document.querySelector('.instructions-list');
            if (instructionsList) {
                const instructions = Array.from(instructionsList.querySelectorAll('li'))
                    .map(li => li.querySelector('.instruction-text')?.textContent || li.textContent);
                
                if (instructions.length > 0) {
                    this.currentRecipe = { instructions };
                    this.currentStep = 0;
                    this.isReadingInstructions = true;
                    this.speak('Starting cooking instructions. Say "next" for the next step or "back" for the previous step.');
                    this.readCurrentStep();
                } else {
                    this.speak('No instructions found for this recipe.');
                }
            }
        } else {
            this.speak('Please open a recipe first to hear the instructions.');
        }
    }

    // Read current step
    readCurrentStep() {
        if (this.currentRecipe && this.currentRecipe.instructions && this.currentStep < this.currentRecipe.instructions.length) {
            const stepText = `Step ${this.currentStep + 1}: ${this.currentRecipe.instructions[this.currentStep]}`;
            this.speak(stepText);
        }
    }

    // Read next step
    readNextStep() {
        if (this.currentRecipe && this.currentRecipe.instructions) {
            if (this.currentStep < this.currentRecipe.instructions.length - 1) {
                this.currentStep++;
                this.readCurrentStep();
            } else {
                this.speak('That was the last step. You\'re done cooking!');
            }
        } else {
            this.speak('Please start reading instructions first by saying "instructions".');
        }
    }

    // Read previous step
    readPreviousStep() {
        if (this.currentRecipe && this.currentRecipe.instructions) {
            if (this.currentStep > 0) {
                this.currentStep--;
                this.readCurrentStep();
            } else {
                this.speak('This is the first step.');
            }
        } else {
            this.speak('Please start reading instructions first by saying "instructions".');
        }
    }

    // Handle timer commands
    handleTimerCommand(command) {
        // Extract time from command (e.g., "start timer for 5 minutes")
        const timeMatch = command.match(/(\d+)\s*(minutes?|mins?|hours?|hrs?|seconds?|secs?)/i);
        if (timeMatch) {
            const amount = parseInt(timeMatch[1]);
            const unit = timeMatch[2].toLowerCase();
            let seconds = 0;
            
            if (unit.includes('hour')) {
                seconds = amount * 3600;
            } else if (unit.includes('minute') || unit.includes('min')) {
                seconds = amount * 60;
            } else if (unit.includes('second') || unit.includes('sec')) {
                seconds = amount;
            }
            
            if (seconds > 0) {
                this.startVoiceTimer(seconds, amount, unit);
            }
        } else {
            this.speak('Please specify a time. For example, say "start timer for 5 minutes".');
        }
    }

    // Start voice-controlled timer
    startVoiceTimer(seconds, amount, unit) {
        this.speak(`Starting timer for ${amount} ${unit}`);
        
        const timer = setInterval(() => {
            seconds--;
            if (seconds <= 0) {
                clearInterval(timer);
                this.speak(`Timer finished! Your ${amount} ${unit} are up.`);
                // Play notification sound if available
                this.playNotificationSound();
            }
        }, 1000);
    }

    // Play notification sound
    playNotificationSound() {
        // Create a simple beep sound using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 1);
        } catch (error) {
            console.log('Could not play notification sound:', error);
        }
    }

    // Close modal via voice
    closeModal() {
        const modal = document.getElementById('recipeModal');
        if (modal && modal.style.display === 'block') {
            const closeBtn = document.getElementById('closeModal');
            if (closeBtn) {
                closeBtn.click();
                this.speak('Closing recipe details');
            }
        } else {
            this.speak('No recipe is currently open');
        }
    }

    // Text-to-speech function
    speak(text) {
        if (!this.synthesis) return;
        
        // Cancel any current speech
        this.synthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = this.currentVoice;
        utterance.rate = this.speechRate;
        utterance.pitch = this.speechPitch;
        utterance.volume = this.speechVolume;
        
        utterance.onstart = () => {
            console.log('Started speaking:', text);
        };
        
        utterance.onend = () => {
            console.log('Finished speaking');
        };
        
        utterance.onerror = (event) => {
            console.error('Speech synthesis error:', event.error);
        };
        
        this.synthesis.speak(utterance);
    }

    // Show notification message
    showNotification(message, type = 'info') {
        const notificationArea = document.getElementById('voiceNotifications');
        if (!notificationArea) return;
        
        const notification = document.createElement('div');
        notification.className = `voice-notification ${type}`;
        notification.textContent = message;
        
        notificationArea.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
    }

    // Initialize voice assistant when recipe modal opens
    onRecipeModalOpen(recipe) {
        this.currentRecipe = recipe;
        this.currentStep = 0;
        this.isReadingInstructions = false;
        
        // Announce recipe opening
        this.speak(`Opened recipe for ${recipe.title}. Say "ingredients" to hear ingredients or "instructions" to start cooking.`);
    }

    // Reset when modal closes
    onRecipeModalClose() {
        this.currentRecipe = null;
        this.currentStep = 0;
        this.isReadingInstructions = false;
    }
}

// Initialize voice assistant
const voiceAssistant = new VoiceAssistant();