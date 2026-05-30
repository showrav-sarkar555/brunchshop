/**
 * Theme Manager - Dark/Light Mode Toggle
 */

class ThemeManager {
    constructor() {
        this.currentTheme = this.loadTheme();
        this.init();
    }

    init() {
        // Apply theme immediately
        this.applyTheme(this.currentTheme);
        
        // Create toggle button
        this.createToggleButton();
        
        // Listen for system theme changes
        this.watchSystemTheme();

        // Mobile sidebar backdrop (auto-injected on dashboard pages)
        this.setupSidebarBackdrop();
    }

    setupSidebarBackdrop() {
        if (!document.body.classList.contains('dashboard-layout')) return;
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        // Inject backdrop element if missing
        let backdrop = document.getElementById('sidebar-backdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'sidebar-backdrop';
            backdrop.className = 'sidebar-backdrop';
            document.body.appendChild(backdrop);
        }

        const closeSidebar = () => {
            sidebar.classList.remove('open');
            backdrop.classList.remove('active');
        };

        backdrop.addEventListener('click', closeSidebar);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && sidebar.classList.contains('open')) closeSidebar();
        });

        // Observe sidebar class changes to sync backdrop
        const observer = new MutationObserver(() => {
            if (sidebar.classList.contains('open')) {
                backdrop.classList.add('active');
            } else {
                backdrop.classList.remove('active');
            }
        });
        observer.observe(sidebar, { attributes: true, attributeFilter: ['class'] });
    }

    loadTheme() {
        // Check localStorage first
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            return savedTheme;
        }
        
        // Check system preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        
        return 'light';
    }

    saveTheme(theme) {
        localStorage.setItem('theme', theme);
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this.currentTheme = theme;
        this.saveTheme(theme);
        this.updateToggleButton();
    }

    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme(newTheme);
    }

    createToggleButton() {
        // Check if toggle already exists
        if (document.getElementById('theme-toggle')) {
            return;
        }

        // Create toggle button HTML
        const toggleHTML = `
            <button id="theme-toggle" class="theme-toggle" title="Toggle Dark Mode" aria-label="Toggle Dark Mode">
                <i class="fas fa-moon theme-icon-dark"></i>
                <i class="fas fa-sun theme-icon-light"></i>
            </button>
        `;

        // Find header right section or create one
        let headerRight = document.querySelector('.header-right');
        
        if (!headerRight) {
            // Create header-right if it doesn't exist
            const header = document.querySelector('.dashboard-header');
            if (header) {
                headerRight = document.createElement('div');
                headerRight.className = 'header-right';
                header.appendChild(headerRight);
            }
        }

        if (headerRight) {
            // Insert at the beginning of header-right
            headerRight.insertAdjacentHTML('afterbegin', toggleHTML);
            
            // Add click event
            const toggleButton = document.getElementById('theme-toggle');
            if (toggleButton) {
                toggleButton.addEventListener('click', () => this.toggleTheme());
            }
        }

        this.updateToggleButton();
    }

    updateToggleButton() {
        const toggle = document.getElementById('theme-toggle');
        if (toggle) {
            if (this.currentTheme === 'dark') {
                toggle.classList.add('dark-mode');
            } else {
                toggle.classList.remove('dark-mode');
            }
        }
    }

    watchSystemTheme() {
        if (window.matchMedia) {
            const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
            
            // Only apply system theme if user hasn't manually chosen one
            darkModeQuery.addEventListener('change', (e) => {
                if (!localStorage.getItem('theme')) {
                    this.applyTheme(e.matches ? 'dark' : 'light');
                }
            });
        }
    }
}

// Initialize theme manager when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.themeManager = new ThemeManager();
    });
} else {
    window.themeManager = new ThemeManager();
}
