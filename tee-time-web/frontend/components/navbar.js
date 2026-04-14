// components/navbar.js
const NavbarComponent = {
    render: function() {
        const userData = localStorage.getItem('user');
        const user = userData ? JSON.parse(userData) : null;
        const userName = user ? user.name.split(' ')[0] : 'User';
        const userEmail = user ? user.email : 'user@email.com';
        
        return `
            <nav class="glass-nav text-white shadow-lg sticky top-0 z-50">
                <div class="container mx-auto px-4">
                    <div class="flex justify-between items-center h-20">
                        <!-- Logo -->
                        <div class="flex items-center space-x-3">
                            <a href="/home-two" class="flex items-center space-x-3">
                                <div class="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg">
                                    <div class="w-8 h-8 bg-gradient-to-br from-green-600 to-green-400 rounded-lg flex items-center justify-center">
                                        <i class="fas fa-golf-ball text-white text-sm"></i>
                                    </div>
                                </div>
                                <div>
                                    <span class="text-2xl font-bold tracking-tight">TeeTime</span>
                                    <div class="text-xs text-green-200 -mt-1">Golf Booking Platform</div>
                                </div>
                            </a>
                        </div>
                        
                        <!-- Menu untuk user login -->
                        <div class="flex items-center space-x-8">
                            <a href="/home-two" class="hover:text-green-300 transition-colors font-medium flex items-center space-x-2">
                                <div class="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors">
                                    <i class="fas fa-home"></i>
                                </div>
                                <span>Home</span>
                            </a>
                            <a href="/booking" class="hover:text-green-300 transition-colors font-medium flex items-center space-x-2">
                                <div class="w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors">
                                    <i class="fas fa-calendar-alt"></i>
                                </div>
                                <span>Booking</span>
                            </a>
                            
                            <!-- Profile Icon dengan Dropdown -->
                            <div class="relative" id="profileContainer">
                                <button id="profileButton" class="flex items-center space-x-3 hover:opacity-90 transition-opacity">
                                    <div class="text-right hidden md:block">
                                        <div id="userName" class="font-semibold">${userName}</div>
                                        <div class="text-xs text-green-200">Member</div>
                                    </div>
                                    <div class="w-12 h-12 bg-gradient-to-br from-green-600 to-green-400 rounded-2xl flex items-center justify-center shadow-lg">
                                        <i class="fas fa-user text-white text-lg"></i>
                                    </div>
                                </button>
                                
                                <!-- Dropdown Menu -->
                                <div class="profile-menu" id="profileMenu">
                                    <div class="px-5 py-4 border-b border-gray-100">
                                        <p class="text-sm text-gray-500">Login Sebagai</p>
                                        <p class="font-semibold text-gray-900 truncate" id="dropdownEmail">${userEmail}</p>
                                    </div>
                                    <a href="/profile" class="block px-5 py-4 text-gray-700 hover:bg-green-50 transition-colors flex items-center space-x-3">
                                        <div class="w-10 h-10 rounded-full flex items-center justify-center bg-green-100 text-green-600">
                                            <i class="fas fa-user-circle"></i>
                                        </div>
                                        <span>Profile Saya</span>
                                    </a>
                                    <a href="/my-bookings" class="block px-5 py-4 text-gray-700 hover:bg-green-50 transition-colors flex items-center space-x-3">
                                        <div class="w-10 h-10 rounded-full flex items-center justify-center bg-green-100 text-green-600">
                                            <i class="fas fa-calendar"></i>
                                        </div>
                                        <span>History Booking</span>
                                    </a>
                                    <div class="border-t border-gray-100">
                                        <button id="logoutButton" class="w-full text-left px-5 py-4 text-red-600 hover:bg-red-50 transition-colors flex items-center space-x-3">
                                            <div class="w-10 h-10 rounded-full flex items-center justify-center bg-red-100">
                                                <i class="fas fa-sign-out-alt"></i>
                                            </div>
                                            <span>Logout</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>
        `;
    },
    
    init: function() {
        const navbarContainer = document.getElementById('navbar-container');
        if (navbarContainer) {
            navbarContainer.innerHTML = this.render();
            this.initializeDropdown();
            this.initializeLogout();
            this.updateUserData();
        }
    },
    
    initializeDropdown: function() {
        const profileButton = document.getElementById('profileButton');
        const profileMenu = document.getElementById('profileMenu');
        const profileContainer = document.getElementById('profileContainer');
        
        if (profileButton && profileMenu && profileContainer) {
            // Remove existing listeners to prevent duplicates
            const newProfileButton = profileButton.cloneNode(true);
            profileButton.parentNode.replaceChild(newProfileButton, profileButton);
            
            newProfileButton.addEventListener('click', function(e) {
                e.stopPropagation();
                profileMenu.classList.toggle('show');
            });
            
            document.addEventListener('click', function(e) {
                if (!profileContainer.contains(e.target)) {
                    profileMenu.classList.remove('show');
                }
            });
        }
    },
    
    initializeLogout: function() {
        const logoutButton = document.getElementById('logoutButton');
        if (logoutButton) {
            logoutButton.addEventListener('click', function() {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/';
            });
        }
    },
    
    updateUserData: function() {
        const userData = localStorage.getItem('user');
        if (userData) {
            const user = JSON.parse(userData);
            const userNameElement = document.getElementById('userName');
            const userEmailElement = document.getElementById('dropdownEmail');
            
            if (userNameElement) {
                userNameElement.textContent = user.name.split(' ')[0];
            }
            if (userEmailElement) {
                userEmailElement.textContent = user.email;
            }
        }
    }
};

// Auto-initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => NavbarComponent.init());
} else {
    NavbarComponent.init();
}