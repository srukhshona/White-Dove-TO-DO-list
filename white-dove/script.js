// ==================== STATE MANAGEMENT ====================
let currentUser = null;
let todos = [];
let categories = [];
let currentSection = 'all';
let selectedTasks = new Set();
let currentFilterPriority = null;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', () => {
    // Load theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    // Check if user is logged in
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showDashboard();
        loadUserData();
    } else {
        showWelcome();
    }
    
    // Setup install button
    setupInstallButton();
    
    // Load default categories if none
    if (categories.length === 0) {
        loadDefaultCategories();
    }
});

// ==================== THEME MANAGEMENT ====================
document.getElementById('themeToggle')?.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    const icon = document.querySelector('#themeToggle i');
    if (icon) {
        icon.className = theme === 'light' ? 'fa-regular fa-moon' : 'fa-regular fa-sun';
    }
}

// ==================== WELCOME / AUTH ====================
function showWelcome() {
    document.getElementById('welcomeSection').style.display = 'block';
    document.getElementById('dashboard').style.display = 'none';
}

function showDashboard() {
    document.getElementById('welcomeSection').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    document.getElementById('dashboard').classList.add('active');
    
    if (currentUser) {
        document.getElementById('userInitials').textContent = currentUser.name.charAt(0).toUpperCase();
        document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
        document.getElementById('userDisplayName').textContent = currentUser.name;
        document.getElementById('userEmail').textContent = currentUser.email;
    }
}

function openAuthModal(tab) {
    document.getElementById('authModal').classList.add('active');
    switchAuthTab(tab);
}

function closeAuthModal() {
    document.getElementById('authModal').classList.remove('active');
    document.getElementById('loginForm').reset();
    document.getElementById('registerForm').reset();
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
    if (tab === 'login') {
        document.getElementById('loginForm').classList.add('active');
    } else {
        document.getElementById('registerForm').classList.add('active');
    }
}

// Login
document.getElementById('loginForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        closeAuthModal();
        showDashboard();
        loadUserData();
        showToast('Welcome back!', 'success');
    } else {
        showToast('Invalid email or password', 'error');
    }
});

// Register
document.getElementById('registerForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    if (users.find(u => u.email === email)) {
        showToast('Email already exists', 'error');
        return;
    }
    
    const newUser = {
        id: Date.now().toString(),
        name,
        email,
        password
    };
    
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    
    // Load default categories for new user
    loadDefaultCategories();
    
    closeAuthModal();
    showDashboard();
    showToast('Welcome to White Dove!', 'success');
});

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    selectedTasks.clear();
    showWelcome();
    showToast('Signed out', 'info');
}

// ==================== DEFAULT CATEGORIES ====================
function loadDefaultCategories() {
    categories = [
        { id: '1', name: 'Work', color: '#a5b4fc' },
        { id: '2', name: 'Personal', color: '#f9a8d4' },
        { id: '3', name: 'Ideas', color: '#86efac' },
        { id: '4', name: 'Health', color: '#fdba74' }
    ];
    saveCategories();
}

// ==================== DATA MANAGEMENT ====================
function loadUserData() {
    if (!currentUser) return;
    
    const userTodos = localStorage.getItem(`todos_${currentUser.id}`);
    const userCategories = localStorage.getItem(`categories_${currentUser.id}`);
    
    todos = userTodos ? JSON.parse(userTodos) : [];
    categories = userCategories ? JSON.parse(userCategories) : [];
    
    if (categories.length === 0) {
        loadDefaultCategories();
    }
    
    updateUI();
}

function saveTodos() {
    if (currentUser) {
        localStorage.setItem(`todos_${currentUser.id}`, JSON.stringify(todos));
    }
}

function saveCategories() {
    if (currentUser) {
        localStorage.setItem(`categories_${currentUser.id}`, JSON.stringify(categories));
    }
}

// ==================== CATEGORIES MANAGEMENT ====================
function openCategoryManager() {
    renderCategoryEditList();
    document.getElementById('categoryModalTitle').textContent = 'Manage Categories';
    document.getElementById('categoryModal').classList.add('active');
}

function renderCategoryEditList() {
    const modal = document.getElementById('categoryModal');
    const content = modal.querySelector('.modal-content');
    
    // Create edit list if not exists
    let editList = document.getElementById('categoriesEditList');
    if (!editList) {
        editList = document.createElement('div');
        editList.id = 'categoriesEditList';
        editList.className = 'categories-edit-list';
        
        // Insert after form
        const form = modal.querySelector('form');
        form.parentNode.insertBefore(editList, form);
    }
    
    if (categories.length === 0) {
        editList.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-tags"></i>
                <p>No categories yet</p>
            </div>
        `;
    } else {
        editList.innerHTML = categories.map(cat => {
            const taskCount = todos.filter(t => t.category === cat.name).length;
            return `
                <div class="category-list-item" data-id="${cat.id}">
                    <div class="category-info">
                        <div class="category-color-preview" style="background: ${cat.color}"></div>
                        <span class="category-name">${cat.name}</span>
                        <span class="category-stats">${taskCount} tasks</span>
                    </div>
                    <div class="category-actions">
                        <button class="category-edit-btn" onclick="editCategory('${cat.id}')">
                            <i class="fa-regular fa-pen"></i>
                        </button>
                        <button class="category-delete-btn" onclick="confirmDeleteCategory('${cat.id}', '${cat.name}')">
                            <i class="fa-regular fa-trash-can"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function editCategory(categoryId) {
    const category = categories.find(c => c.id === categoryId);
    if (!category) return;
    
    document.getElementById('categoryId').value = category.id;
    document.getElementById('categoryName').value = category.name;
    document.getElementById('categoryColor').value = category.color;
    document.getElementById('categoryModalTitle').textContent = 'Edit Category';
}

function closeCategoryModal() {
    document.getElementById('categoryModal').classList.remove('active');
    document.getElementById('categoryId').value = '';
    document.getElementById('categoryName').value = '';
    document.getElementById('categoryColor').value = '#a5b4fc';
    document.getElementById('categoryModalTitle').textContent = 'New Category';
}

function saveCategory(e) {
    e.preventDefault();
    
    const categoryId = document.getElementById('categoryId').value;
    const name = document.getElementById('categoryName').value;
    const color = document.getElementById('categoryColor').value;
    
    if (categoryId) {
        // Edit existing category
        const index = categories.findIndex(c => c.id === categoryId);
        const oldName = categories[index].name;
        
        // Update category
        categories[index] = { ...categories[index], name, color };
        
        // Update todos with this category
        todos.forEach(todo => {
            if (todo.category === oldName) {
                todo.category = name;
            }
        });
        
        saveTodos();
        showToast('Category updated', 'success');
    } else {
        // Create new category
        const newCategory = {
            id: Date.now().toString(),
            name,
            color
        };
        
        categories.push(newCategory);
        showToast('Category created', 'success');
    }
    
    saveCategories();
    renderCategories();
    updateCategorySelect();
    renderTodos();
    closeCategoryModal();
}

function confirmDeleteCategory(categoryId, categoryName) {
    const taskCount = todos.filter(t => t.category === categoryName).length;
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content confirm-modal">
            <div class="confirm-icon">
                <i class="fa-regular fa-triangle-exclamation"></i>
            </div>
            <h3 class="confirm-title">Delete Category?</h3>
            <p class="confirm-message">
                Are you sure you want to delete <strong>"${categoryName}"</strong>?<br>
                ${taskCount} ${taskCount === 1 ? 'task' : 'tasks'} will be affected.
            </p>
            <div class="confirm-actions">
                <button class="confirm-btn cancel" onclick="this.closest('.modal').remove()">
                    Cancel
                </button>
                <button class="confirm-btn delete" onclick="deleteCategory('${categoryId}', '${categoryName}')">
                    Delete Category
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function deleteCategory(categoryId, categoryName) {
    // Remove category from todos
    todos.forEach(todo => {
        if (todo.category === categoryName) {
            todo.category = '';
        }
    });
    saveTodos();
    
    // Delete category
    categories = categories.filter(c => c.id !== categoryId);
    saveCategories();
    
    // Update UI
    renderCategories();
    updateCategorySelect();
    renderTodos();
    updateCounts();
    
    // Close modals
    document.querySelectorAll('.modal').forEach(m => m.remove());
    closeCategoryModal();
    
    showToast(`Category "${categoryName}" deleted`, 'info');
}

function renderCategories() {
    const list = document.getElementById('categoriesList');
    if (!list) return;
    
    list.innerHTML = categories.map(cat => {
        const count = todos.filter(t => t.category === cat.name).length;
        return `
            <div class="category-item" onclick="filterByCategory('${cat.name}')">
                <span class="category-color" style="background: ${cat.color}"></span>
                <span class="category-name">${cat.name}</span>
                <span class="category-count">${count}</span>
                <button class="category-delete" onclick="event.stopPropagation(); confirmDeleteCategory('${cat.id}', '${cat.name}')">
                    <i class="fa-regular fa-xmark"></i>
                </button>
            </div>
        `;
    }).join('');
}

function updateCategorySelect() {
    const select = document.getElementById('todoCategory');
    if (!select) return;
    
    select.innerHTML = '<option value="">Select category</option>' + 
        categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('');
}

// ==================== TODOS MANAGEMENT ====================
function openTodoModal(todo = null) {
    document.getElementById('todoModalTitle').textContent = todo ? 'Edit Task' : 'New Task';
    
    if (todo) {
        document.getElementById('todoId').value = todo.id;
        document.getElementById('todoTitle').value = todo.title;
        document.getElementById('todoDescription').value = todo.description || '';
        document.getElementById('todoCategory').value = todo.category || '';
        document.getElementById('todoPriority').value = todo.priority || 'medium';
        document.getElementById('todoDueDate').value = todo.dueDate || '';
        document.getElementById('todoTime').value = todo.time || '';
    } else {
        document.getElementById('todoId').value = '';
        document.getElementById('todoForm').reset();
    }
    
    document.getElementById('todoModal').classList.add('active');
}

function closeTodoModal() {
    document.getElementById('todoModal').classList.remove('active');
}

function saveTodo(e) {
    e.preventDefault();
    
    const todoId = document.getElementById('todoId').value;
    const todoData = {
        title: document.getElementById('todoTitle').value,
        description: document.getElementById('todoDescription').value,
        category: document.getElementById('todoCategory').value,
        priority: document.getElementById('todoPriority').value,
        dueDate: document.getElementById('todoDueDate').value,
        time: document.getElementById('todoTime').value
    };
    
    if (todoId) {
        // Update existing todo
        const index = todos.findIndex(t => t.id === todoId);
        todos[index] = { ...todos[index], ...todoData };
        showToast('Task updated', 'success');
    } else {
        // Create new todo
        const newTodo = {
            id: Date.now().toString(),
            ...todoData,
            completed: false,
            order: todos.length,
            createdAt: new Date().toISOString()
        };
        todos.push(newTodo);
        showToast('Task created', 'success');
    }
    
    saveTodos();
    renderTodos();
    closeTodoModal();
    updateCounts();
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveTodos();
        renderTodos();
        updateCounts();
        
        if (todo.completed) {
            showToast('Task completed! 🎉', 'success');
        }
    }
}

function deleteTodo(id) {
    const todo = todos.find(t => t.id === id);
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content confirm-modal">
            <div class="confirm-icon">
                <i class="fa-regular fa-trash-can"></i>
            </div>
            <h3 class="confirm-title">Delete Task?</h3>
            <p class="confirm-message">
                Are you sure you want to delete <strong>"${todo?.title}"</strong>?
            </p>
            <div class="confirm-actions">
                <button class="confirm-btn cancel" onclick="this.closest('.modal').remove()">
                    Cancel
                </button>
                <button class="confirm-btn delete" onclick="confirmDeleteTodo('${id}')">
                    Delete Task
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function confirmDeleteTodo(id) {
    todos = todos.filter(t => t.id !== id);
    saveTodos();
    renderTodos();
    updateCounts();
    
    document.querySelectorAll('.modal').forEach(m => m.remove());
    showToast('Task deleted', 'info');
}

function renderTodos() {
    const list = document.getElementById('todoList');
    if (!list) return;
    
    const filter = document.getElementById('filterSelect')?.value || 'all';
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    
    let filteredTodos = todos.filter(todo => {
        // Filter by status
        if (filter === 'active' && todo.completed) return false;
        if (filter === 'completed' && !todo.completed) return false;
        
        // Filter by section
        if (currentSection === 'today') {
            const today = new Date().toISOString().split('T')[0];
            if (todo.dueDate !== today) return false;
        } else if (currentSection === 'upcoming') {
            if (!todo.dueDate) return false;
            const today = new Date().toISOString().split('T')[0];
            if (todo.dueDate <= today) return false;
        }
        
        // Filter by priority
        if (currentFilterPriority && todo.priority !== currentFilterPriority) return false;
        
        // Search
        if (searchTerm) {
            return todo.title.toLowerCase().includes(searchTerm) || 
                   (todo.description && todo.description.toLowerCase().includes(searchTerm));
        }
        
        return true;
    });
    
    // Sort by order
    filteredTodos.sort((a, b) => (a.order || 0) - (b.order || 0));
    
    if (filteredTodos.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-smile"></i>
                <h3>All peaceful</h3>
                <p>No tasks to show</p>
            </div>
        `;
        return;
    }
    
    list.innerHTML = filteredTodos.map(todo => {
        const category = categories.find(c => c.name === todo.category);
        const isOverdue = todo.dueDate && new Date(todo.dueDate) < new Date() && !todo.completed;
        const isToday = todo.dueDate === new Date().toISOString().split('T')[0];
        const isSelected = selectedTasks.has(todo.id);
        
        return `
            <div class="todo-item ${todo.completed ? 'completed' : ''} ${isSelected ? 'selected' : ''}" 
                 data-id="${todo.id}"
                 onclick="handleTodoClick(event, '${todo.id}')">
                
                <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" 
                     onclick="event.stopPropagation(); toggleTodo('${todo.id}')"></div>
                
                <div class="todo-content">
                    <div class="todo-title">${escapeHtml(todo.title)}</div>
                    ${todo.description ? `<div class="todo-description">${escapeHtml(todo.description)}</div>` : ''}
                    
                    <div class="todo-meta">
                        ${todo.category ? `
                            <span class="todo-category" style="background: ${category?.color || '#a5b4fc'}">
                                ${escapeHtml(todo.category)}
                            </span>
                        ` : ''}
                        
                        ${todo.dueDate ? `
                            <span class="todo-due-date ${isOverdue ? 'overdue' : ''} ${isToday ? 'today' : ''}">
                                <i class="fa-regular fa-calendar"></i>
                                ${formatDate(todo.dueDate)}
                                ${todo.time ? ` at ${todo.time}` : ''}
                                ${isOverdue ? ' (overdue)' : ''}
                            </span>
                        ` : ''}
                        
                        <span class="todo-priority priority-${todo.priority || 'medium'}"></span>
                    </div>
                </div>
                
                <div class="todo-actions">
                    <button onclick="event.stopPropagation(); openTodoModal(${JSON.stringify(todo).replace(/'/g, "\\'")})">
                        <i class="fa-regular fa-pen"></i>
                    </button>
                    <button class="delete" onclick="event.stopPropagation(); deleteTodo('${todo.id}')">
                        <i class="fa-regular fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Initialize drag & drop
    if (document.querySelector('.todo-list')) {
        new Sortable(document.getElementById('todoList'), {
            animation: 150,
            onEnd: function(evt) {
                const items = [...document.querySelectorAll('.todo-item')];
                const newOrder = items.map(item => item.dataset.id);
                
                todos.sort((a, b) => newOrder.indexOf(a.id) - newOrder.indexOf(b.id));
                todos.forEach((todo, index) => { todo.order = index; });
                saveTodos();
            }
        });
    }
}

// Helper function to escape HTML
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Helper function to format date
function formatDate(dateString) {
    const options = { month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

// Handle todo item click (for selection)
function handleTodoClick(event, todoId) {
    if (event.shiftKey || event.ctrlKey || event.metaKey) {
        event.preventDefault();
        toggleTaskSelection(todoId);
    }
}

// ==================== BATCH OPERATIONS ====================
function toggleTaskSelection(taskId) {
    if (selectedTasks.has(taskId)) {
        selectedTasks.delete(taskId);
    } else {
        selectedTasks.add(taskId);
    }
    
    updateSelectionUI();
    renderTodos();
}

function selectAllTasks() {
    const filter = document.getElementById('filterSelect')?.value || 'all';
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    
    const filteredTodos = getFilteredTodos(filter, searchTerm);
    
    if (selectedTasks.size === filteredTodos.length) {
        // Deselect all
        selectedTasks.clear();
    } else {
        // Select all filtered
        filteredTodos.forEach(todo => selectedTasks.add(todo.id));
    }
    
    updateSelectionUI();
    renderTodos();
}

function getFilteredTodos(filter, searchTerm) {
    return todos.filter(todo => {
        if (filter === 'active' && todo.completed) return false;
        if (filter === 'completed' && !todo.completed) return false;
        
        if (currentSection === 'today') {
            const today = new Date().toISOString().split('T')[0];
            if (todo.dueDate !== today) return false;
        } else if (currentSection === 'upcoming') {
            if (!todo.dueDate) return false;
        }
        
        if (currentFilterPriority && todo.priority !== currentFilterPriority) return false;
        
        if (searchTerm) {
            return todo.title.toLowerCase().includes(searchTerm) || 
                   (todo.description && todo.description.toLowerCase().includes(searchTerm));
        }
        
        return true;
    });
}

function clearSelection() {
    selectedTasks.clear();
    updateSelectionUI();
    renderTodos();
}

function deleteSelectedTasks() {
    if (selectedTasks.size === 0) return;
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content confirm-modal">
            <div class="confirm-icon">
                <i class="fa-regular fa-trash-can"></i>
            </div>
            <h3 class="confirm-title">Delete ${selectedTasks.size} Tasks?</h3>
            <p class="confirm-message">
                Are you sure you want to delete ${selectedTasks.size} selected tasks?
            </p>
            <div class="confirm-actions">
                <button class="confirm-btn cancel" onclick="this.closest('.modal').remove()">
                    Cancel
                </button>
                <button class="confirm-btn delete" onclick="confirmDeleteSelected()">
                    Delete Tasks
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function confirmDeleteSelected() {
    todos = todos.filter(todo => !selectedTasks.has(todo.id));
    selectedTasks.clear();
    
    saveTodos();
    renderTodos();
    updateCounts();
    updateSelectionUI();
    
    document.querySelectorAll('.modal').forEach(m => m.remove());
    showToast('Selected tasks deleted', 'info');
}

function updateSelectionUI() {
    const selectionBar = document.getElementById('selectionBar');
    const selectAllBtn = document.getElementById('selectAllBtn');
    
    if (selectedTasks.size > 0) {
        selectionBar.style.display = 'flex';
        selectionBar.querySelector('.selected-count').textContent = 
            `${selectedTasks.size} task${selectedTasks.size > 1 ? 's' : ''} selected`;
        
        const filter = document.getElementById('filterSelect')?.value || 'all';
        const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
        const filteredTodos = getFilteredTodos(filter, searchTerm);
        
        if (selectAllBtn) {
            if (selectedTasks.size === filteredTodos.length) {
                selectAllBtn.innerHTML = '<i class="fa-regular fa-square"></i>';
                selectAllBtn.title = 'Deselect all';
            } else {
                selectAllBtn.innerHTML = '<i class="fa-regular fa-check-double"></i>';
                selectAllBtn.title = 'Select all';
            }
        }
    } else {
        selectionBar.style.display = 'none';
    }
}

// ==================== FILTERS ====================
function showSection(section) {
    currentSection = section;
    
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    event.target.closest('.nav-item').classList.add('active');
    
    const titles = {
        all: 'All Lists',
        today: 'Today',
        upcoming: 'Upcoming'
    };
    document.getElementById('sectionTitle').textContent = titles[section];
    
    renderTodos();
}

function filterTodos() {
    renderTodos();
    updateSelectionUI();
}

function filterByCategory(category) {
    currentSection = 'all';
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.getElementById('sectionTitle').textContent = category;
    
    // Filter todos by category
    const filterFn = (todo) => todo.category === category;
    renderTodos();
}

function filterByPriority(priority) {
    currentFilterPriority = priority === currentFilterPriority ? null : priority;
    renderTodos();
}

// ==================== STATISTICS ====================
function showStatistics() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const active = total - completed;
    const overdue = todos.filter(t => {
        return t.dueDate && new Date(t.dueDate) < new Date() && !t.completed;
    }).length;
    
    const priorityCounts = {
        high: todos.filter(t => t.priority === 'high').length,
        medium: todos.filter(t => t.priority === 'medium').length,
        low: todos.filter(t => t.priority === 'low').length
    };
    
    const categoryCounts = categories.map(cat => ({
        name: cat.name,
        count: todos.filter(t => t.category === cat.name).length
    }));
    
    const completionRate = total ? Math.round((completed / total) * 100) : 0;
    
    const statsContent = document.getElementById('statsContent');
    statsContent.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${total}</div>
            <div class="stat-label">Total Tasks</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${completed}</div>
            <div class="stat-label">Completed</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${active}</div>
            <div class="stat-label">Active</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${overdue}</div>
            <div class="stat-label">Overdue</div>
        </div>
        
        <div class="stat-progress">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span>Completion Rate</span>
                <span>${completionRate}%</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${completionRate}%"></div>
            </div>
        </div>
        
        <div class="stat-card">
            <div class="stat-value">${priorityCounts.high}</div>
            <div class="stat-label">High Priority</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${priorityCounts.medium}</div>
            <div class="stat-label">Medium Priority</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${priorityCounts.low}</div>
            <div class="stat-label">Low Priority</div>
        </div>
        
        ${categoryCounts.map(cat => `
            <div class="stat-card">
                <div class="stat-value">${cat.count}</div>
                <div class="stat-label">${cat.name}</div>
            </div>
        `).join('')}
    `;
    
    document.getElementById('statsModal').classList.add('active');
}

function closeStatsModal() {
    document.getElementById('statsModal').classList.remove('active');
}

// ==================== EXPORT ====================
function exportMenu() {
    document.getElementById('exportModal').classList.add('active');
}

function closeExportModal() {
    document.getElementById('exportModal').classList.remove('active');
}

function exportTasks(format) {
    const data = todos.map(todo => ({
        title: todo.title,
        description: todo.description || '',
        category: todo.category || '',
        priority: todo.priority || 'medium',
        dueDate: todo.dueDate || '',
        time: todo.time || '',
        completed: todo.completed ? 'Yes' : 'No',
        createdAt: new Date(todo.createdAt).toLocaleDateString()
    }));
    
    switch(format) {
        case 'json':
            const jsonStr = JSON.stringify(data, null, 2);
            downloadFile(jsonStr, 'whitedove-tasks.json', 'application/json');
            showToast('Tasks exported as JSON', 'success');
            break;
            
        case 'csv':
            const headers = ['Title', 'Description', 'Category', 'Priority', 'Due Date', 'Time', 'Completed', 'Created At'];
            const csvRows = [
                headers.join(','),
                ...data.map(row => Object.values(row).map(val => `"${val}"`).join(','))
            ];
            const csvStr = csvRows.join('\n');
            downloadFile(csvStr, 'whitedove-tasks.csv', 'text/csv');
            showToast('Tasks exported as CSV', 'success');
            break;
            
        case 'pdf':
            showToast('PDF export coming soon!', 'info');
            break;
    }
    
    closeExportModal();
}

function downloadFile(content, fileName, contentType) {
    const blob = new Blob(['\uFEFF' + content], { type: contentType + ';charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
}

// ==================== COUNTS UPDATE ====================
function updateCounts() {
    document.getElementById('allCount').textContent = todos.length;
    document.getElementById('todayCount').textContent = todos.filter(t => 
        t.dueDate === new Date().toISOString().split('T')[0]
    ).length;
    document.getElementById('upcomingCount').textContent = todos.filter(t => t.dueDate).length;
}

// ==================== UI UPDATE ====================
function updateUI() {
    renderCategories();
    updateCategorySelect();
    renderTodos();
    updateCounts();
}

// ==================== TOAST ====================
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==================== PWA INSTALL ====================
function setupInstallButton() {
    let deferredPrompt;
    
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        
        const installButton = document.getElementById('installButton');
        if (installButton) {
            installButton.style.display = 'flex';
            
            installButton.addEventListener('click', async () => {
                installButton.style.display = 'none';
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                console.log('Install outcome:', outcome);
                deferredPrompt = null;
            });
        }
    });
    
    window.addEventListener('appinstalled', () => {
        showToast('White Dove installed! 🕊️', 'success');
        document.getElementById('installButton').style.display = 'none';
    });
}