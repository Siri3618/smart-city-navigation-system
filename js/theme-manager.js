// Theme Manager Module
export class ThemeManager {
    constructor() {
        this.currentTheme = localStorage.getItem('theme') || 'dark'; // Premium dark mode by default
        this.themeToggleBtn = null;
        this.sunIcon = null;
        this.moonIcon = null;
        this.mapContainer = null;
    }

    init() {
        this.themeToggleBtn = document.getElementById('theme-toggle');
        this.sunIcon = document.querySelector('.icon-sun');
        this.moonIcon = document.querySelector('.icon-moon');
        this.mapContainer = document.getElementById('map');

        this.applyTheme(this.currentTheme);

        if (this.themeToggleBtn) {
            this.themeToggleBtn.addEventListener('click', () => this.toggleTheme());
        }
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        this.currentTheme = theme;

        // Toggle Icons
        if (this.sunIcon && this.moonIcon) {
            if (theme === 'dark') {
                this.sunIcon.style.display = 'none';
                this.moonIcon.style.display = 'block';
            } else {
                this.sunIcon.style.display = 'block';
                this.moonIcon.style.display = 'none';
            }
        }

        // Apply dark mode CSS filter class to map container
        if (this.mapContainer) {
            if (theme === 'dark') {
                this.mapContainer.classList.add('dark-theme-map');
            } else {
                this.mapContainer.classList.remove('dark-theme-map');
            }
        }

        // Dispatch a custom event so other components (e.g. Chart.js) can react to theme changes
        const event = new CustomEvent('themeChanged', { detail: { theme } });
        window.dispatchEvent(event);
    }

    toggleTheme() {
        const nextTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(nextTheme);
    }

    getTheme() {
        return this.currentTheme;
    }
}
