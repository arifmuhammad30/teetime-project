// js/include-components.js
async function loadComponent(elementId, componentPath) {
    const element = document.getElementById(elementId);
    if (element) {
        try {
            const response = await fetch(componentPath);
            if (response.ok) {
                const html = await response.text();
                element.innerHTML = html;
                
                // Re-initialize any JavaScript needed for the component
                if (elementId === 'navbar-container') {
                    if (typeof NavbarComponent !== 'undefined') {
                        NavbarComponent.init();
                    }
                }
            }
        } catch (error) {
            console.error(`Error loading component ${componentPath}:`, error);
        }
    }
}

// Load all components when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    loadComponent('navbar-container', '/components/navbar.html');
});