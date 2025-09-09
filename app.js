// TaskMaster Pro - Enhanced Task Management Application
class TaskMasterApp {
    constructor() {
        // Enhanced data structure with better persistence
        this.tasks = this.loadData('tasks', []);
        this.workoutTasks = this.loadData('workoutTasks', {});
        this.timetable = this.loadData('timetable', {});
        this.taskHistory = this.loadData('taskHistory', []);
        this.appSettings = this.loadData('appSettings', {
            theme: 'dark',
            notifications: true,
            autoSave: true,
            lastBackup: null
        });
        
        this.currentSection = 'dashboard';
        this.currentWorkoutDay = 'monday';
        this.timerInterval = null;
        this.timerSeconds = 0;
        this.timerRunning = false;
        this.currentDate = new Date();
        this.selectedCalendarDate = null;
        
        // Auto-save interval
        this.autoSaveInterval = null;
        
        // Workout form state
        this.selectedWorkoutExercises = [];
        
        // Enhanced workout features
        this.workoutTimer = {
            isRunning: false,
            currentTime: 0,
            totalTime: 0,
            mode: 'workout',
            intervalId: null
        };

        // Exercise Library
        this.exerciseLibrary = [
            { id: 1, name: 'Push-ups', category: 'strength', description: 'Classic bodyweight chest exercise' },
            { id: 2, name: 'Squats', category: 'strength', description: 'Lower body compound movement' },
            { id: 3, name: 'Pull-ups', category: 'strength', description: 'Upper body pulling exercise' },
            { id: 4, name: 'Planks', category: 'core', description: 'Isometric core strengthening' },
            { id: 5, name: 'Burpees', category: 'strength', description: 'Full-body explosive movement' },
            { id: 6, name: 'Running', category: 'cardio', description: 'Steady-state cardiovascular exercise' },
            { id: 7, name: 'Jump Rope', category: 'cardio', description: 'High-intensity cardio exercise' },
            { id: 8, name: 'Downward Dog', category: 'flexibility', description: 'Yoga pose for flexibility' }
        ];

        // Workout Templates
        this.workoutTemplates = this.loadData('workoutTemplates', []);
        this.workoutHistory = this.loadData('workoutHistory', []);
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDashboard();
        this.renderTasks();
        this.renderCalendar();
        this.renderWorkoutTasks();
        this.renderTimetable();
        this.checkNotifications();
        this.startNotificationCheck();
        this.startAutoSave();
        this.createBackup();
        document.body.classList.add('loaded');
    }

    // Placeholder for workout event listeners
    setupWorkoutEventListeners() {
        // Will be implemented when workout modals are functional
    }

    // Enhanced data persistence methods
    loadData(key, defaultValue) {
        try {
            const data = localStorage.getItem(key);
            if (data) {
                const parsed = JSON.parse(data);
                // Validate data structure
                return this.validateData(key, parsed) ? parsed : defaultValue;
            }
            return defaultValue;
        } catch (error) {
            console.warn(`Error loading ${key}:`, error);
            return defaultValue;
        }
    }

    validateData(key, data) {
        switch (key) {
            case 'tasks':
                return Array.isArray(data);
            case 'workoutTasks':
            case 'timetable':
            case 'appSettings':
                return typeof data === 'object' && data !== null;
            case 'taskHistory':
                return Array.isArray(data);
            default:
                return true;
        }
    }

    saveData(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            localStorage.setItem(`${key}_timestamp`, Date.now().toString());
            return true;
        } catch (error) {
            console.error(`Error saving ${key}:`, error);
            this.showNotification('Error saving data. Storage might be full.', 'error');
            return false;
        }
    }

    startAutoSave() {
        if (this.appSettings.autoSave) {
            this.autoSaveInterval = setInterval(() => {
                this.createBackup();
            }, 30000); // Auto-save every 30 seconds
        }
    }

    createBackup() {
        const backup = {
            tasks: this.tasks,
            workoutTasks: this.workoutTasks,
            timetable: this.timetable,
            taskHistory: this.taskHistory,
            appSettings: this.appSettings,
            timestamp: Date.now(),
            version: '2.0'
        };
        
        this.saveData('app_backup', backup);
        this.appSettings.lastBackup = Date.now();
        this.saveData('appSettings', this.appSettings);
    }

    restoreFromBackup() {
        try {
            const backup = this.loadData('app_backup', null);
            if (backup && backup.version) {
                this.tasks = backup.tasks || [];
                this.workoutTasks = backup.workoutTasks || {};
                this.timetable = backup.timetable || {};
                this.taskHistory = backup.taskHistory || [];
                this.appSettings = { ...this.appSettings, ...backup.appSettings };
                
                this.saveTasks();
                this.saveWorkoutTasks();
                this.saveTimetable();
                this.saveData('taskHistory', this.taskHistory);
                this.saveData('appSettings', this.appSettings);
                
                this.showNotification('Data restored from backup successfully!', 'success');
                this.refreshAllViews();
                return true;
            }
        } catch (error) {
            console.error('Error restoring backup:', error);
            this.showNotification('Error restoring backup', 'error');
        }
        return false;
    }

    refreshAllViews() {
        this.updateDashboard();
        this.renderTasks();
        this.renderCalendar();
        this.renderWorkoutTasks();
        this.renderTimetable();
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                this.switchSection(section);
            });
        });

        // Mobile navigation toggle
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            navToggle.classList.toggle('active');
        });

        // Workout modal event listeners
        document.getElementById('addWorkoutBtn')?.addEventListener('click', () => this.openWorkoutModal());
        document.getElementById('saveWorkoutBtn')?.addEventListener('click', () => this.saveWorkout());
        document.getElementById('cancelWorkoutBtn')?.addEventListener('click', () => this.closeWorkoutModal());

        // Workout tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchWorkoutTab(e.target.dataset.tab));
        });

        // Task management
        document.getElementById('addTaskBtn').addEventListener('click', () => {
            this.openTaskModal();
        });

        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeTaskModal();
        });

        document.getElementById('cancelTask').addEventListener('click', () => {
            this.closeTaskModal();
        });

        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });

        // Task filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filterTasks(e.target.dataset.filter);
            });
        });

        document.getElementById('priorityFilter').addEventListener('change', (e) => {
            this.filterTasksByPriority(e.target.value);
        });

        // Calendar navigation
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });

        // Calendar day click events will be added dynamically

        // Workout timer
        document.getElementById('startTimer').addEventListener('click', () => {
            this.startTimer();
        });

        document.getElementById('pauseTimer').addEventListener('click', () => {
            this.pauseTimer();
        });

        document.getElementById('resetTimer').addEventListener('click', () => {
            this.resetTimer();
        });

        // Workout day selector
        document.querySelectorAll('.day-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.day-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentWorkoutDay = e.target.dataset.day;
                this.renderWorkoutTasks();
            });
        });

        document.getElementById('workoutForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveWorkout();
        });

        // Exercise selection modal
        document.getElementById('browseExercises').addEventListener('click', () => {
            this.openExerciseSelectionModal();
        });

        document.getElementById('closeExerciseSelection').addEventListener('click', () => {
            this.closeExerciseSelectionModal();
        });

        // Custom exercise modal
        document.getElementById('addCustomExercise').addEventListener('click', () => {
            this.openCustomExerciseModal();
        });

        document.getElementById('closeCustomExercise').addEventListener('click', () => {
            this.closeCustomExerciseModal();
        });

        document.getElementById('cancelCustomExercise').addEventListener('click', () => {
            this.closeCustomExerciseModal();
        });

        document.getElementById('customExerciseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addCustomExerciseToWorkout();
        });

        // Recurring workout options
        document.getElementById('isRecurring').addEventListener('change', (e) => {
            const recurringOptions = document.getElementById('recurringOptions');
            recurringOptions.style.display = e.target.checked ? 'block' : 'none';
        });

        document.getElementById('recurringType').addEventListener('change', (e) => {
            const weeklyDaysGroup = document.getElementById('weeklyDaysGroup');
            weeklyDaysGroup.style.display = e.target.value === 'weekly' ? 'block' : 'none';
        });

        // Workout form live preview
        ['workoutTitle', 'workoutCategory', 'workoutType', 'estimatedDuration', 'workoutPriority'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => {
                this.updateWorkoutPreview();
            });
        });

        // Exercise search functionality
        document.getElementById('exerciseSearch').addEventListener('input', (e) => {
            this.filterExercises(e.target.value);
        });

        // Timetable management
        document.getElementById('addTimetableBtn').addEventListener('click', () => {
            this.openTimetableModal();
        });

        // Close modal on outside click
        document.getElementById('taskModal').addEventListener('click', (e) => {
            if (e.target.id === 'taskModal') {
                this.closeTaskModal();
            }
        });

        // Exercise library filter buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('.exercise-filters .filter-btn')) {
                const category = e.target.dataset.category;
                this.renderExerciseLibrary(category);
            }
        });

        // Close workout modal on outside click
        document.getElementById('workoutModal').addEventListener('click', (e) => {
            if (e.target.id === 'workoutModal') {
                this.closeWorkoutModal();
            }
        });

        // Close exercise selection modal on outside click
        document.getElementById('exerciseSelectionModal').addEventListener('click', (e) => {
            if (e.target.id === 'exerciseSelectionModal') {
                this.closeExerciseSelectionModal();
            }
        });

        // Close custom exercise modal on outside click
        document.getElementById('customExerciseModal').addEventListener('click', (e) => {
            if (e.target.id === 'customExerciseModal') {
                this.closeCustomExerciseModal();
            }
        });
    }

    switchSection(section) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Update sections
        document.querySelectorAll('.section').forEach(sec => {
            sec.classList.remove('active');
        });
        document.getElementById(section).classList.add('active');

        this.currentSection = section;

        // Update content based on section
        if (section === 'dashboard') {
            this.updateDashboard();
        } else if (section === 'calendar') {
            this.renderCalendar();
        } else if (section === 'workout') {
            this.renderWorkoutTasks();
        } else if (section === 'timetable') {
            this.renderTimetable();
        }

        // Close mobile menu
        document.getElementById('navMenu').classList.remove('active');
        document.getElementById('navToggle').classList.remove('active');
    }

    // Task Management
    openTaskModal(task = null) {
        const modal = document.getElementById('taskModal');
        const form = document.getElementById('taskForm');
        const title = document.getElementById('modalTitle');

        if (task) {
            title.textContent = 'Edit Task';
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDescription').value = task.description || '';
            document.getElementById('taskPriority').value = task.priority;
            document.getElementById('taskCategory').value = task.category;
            document.getElementById('taskDate').value = task.dueDate || '';
            document.getElementById('taskTime').value = task.dueTime || '';
            form.dataset.editId = task.id;
        } else {
            title.textContent = 'Add New Task';
            form.reset();
            delete form.dataset.editId;
        }

        modal.classList.add('active');
    }

    closeTaskModal() {
        document.getElementById('taskModal').classList.remove('active');
        document.getElementById('taskForm').reset();
    }

    saveTask() {
        const form = document.getElementById('taskForm');
        const formData = new FormData(form);
        
        const task = {
            id: form.dataset.editId || Date.now().toString(),
            title: document.getElementById('taskTitle').value,
            description: document.getElementById('taskDescription').value,
            priority: document.getElementById('taskPriority').value,
            category: document.getElementById('taskCategory').value,
            dueDate: document.getElementById('taskDate').value,
            dueTime: document.getElementById('taskTime').value,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null,
            completionTime: null,
            estimatedDuration: null,
            actualDuration: null
        };

        if (form.dataset.editId) {
            const index = this.tasks.findIndex(t => t.id === form.dataset.editId);
            const existingTask = this.tasks[index];
            this.tasks[index] = { ...existingTask, ...task };
            
            // Log task modification
            this.logTaskActivity(task.id, 'modified', {
                changes: this.getTaskChanges(existingTask, task)
            });
        } else {
            this.tasks.push(task);
            this.logTaskActivity(task.id, 'created');
        }

        this.saveTasks();
        this.renderTasks();
        this.updateDashboard();
        this.renderCalendar();
        this.closeTaskModal();
        this.showNotification('Task saved successfully!', 'success');
    }

    getTaskChanges(oldTask, newTask) {
        const changes = {};
        Object.keys(newTask).forEach(key => {
            if (oldTask[key] !== newTask[key]) {
                changes[key] = { from: oldTask[key], to: newTask[key] };
            }
        });
        return changes;
    }

    logTaskActivity(taskId, action, details = {}) {
        const activity = {
            id: Date.now().toString(),
            taskId: taskId,
            action: action, // 'created', 'modified', 'completed', 'uncompleted', 'deleted'
            timestamp: new Date().toISOString(),
            details: details
        };
        
        this.taskHistory.push(activity);
        this.saveData('taskHistory', this.taskHistory);
        
        // Keep only last 1000 activities to prevent storage overflow
        if (this.taskHistory.length > 1000) {
            this.taskHistory = this.taskHistory.slice(-1000);
            this.saveData('taskHistory', this.taskHistory);
        }
    }

    deleteTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task && confirm(`Are you sure you want to delete "${task.title}"?`)) {
            this.logTaskActivity(taskId, 'deleted', {
                taskData: { ...task }
            });
            
            this.tasks = this.tasks.filter(task => task.id !== taskId);
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
            this.renderCalendar();
            this.showNotification(`🗑️ Task "${task.title}" deleted successfully!`, 'success');
        }
    }

    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            const wasCompleted = task.completed;
            task.completed = !task.completed;
            
            if (task.completed) {
                task.completedAt = new Date().toISOString();
                task.completionTime = new Date().toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                });
                this.logTaskActivity(taskId, 'completed', {
                    completedAt: task.completedAt,
                    completionTime: task.completionTime
                });
            } else {
                task.completedAt = null;
                task.completionTime = null;
                this.logTaskActivity(taskId, 'uncompleted');
            }
            
            this.saveTasks();
            this.renderTasks();
            this.updateDashboard();
            this.renderCalendar();
            
            // Enhanced notification with animation
            const notification = task.completed ? 
                { message: `✅ Task "${task.title}" completed!`, type: 'success' } :
                { message: `🔄 Task "${task.title}" marked as pending`, type: 'info' };
            
            this.showNotification(notification.message, notification.type);
        }
    }

    renderTasks(filter = 'all') {
        const tasksList = document.getElementById('tasksList');
        let filteredTasks = this.tasks;

        // Apply filters
        if (filter !== 'all') {
            if (filter === 'completed') {
                filteredTasks = this.tasks.filter(task => task.completed);
            } else if (filter === 'pending') {
                filteredTasks = this.tasks.filter(task => !task.completed);
            } else if (filter === 'overdue') {
                filteredTasks = this.tasks.filter(task => {
                    if (!task.dueDate || task.completed) return false;
                    const dueDate = new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : ''));
                    return dueDate < new Date();
                });
            }
        }

        tasksList.innerHTML = filteredTasks.map(task => {
            const dueDate = task.dueDate ? new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : '')) : null;
            const isOverdue = dueDate && dueDate < new Date() && !task.completed;
            
            return `
                <div class="task-item priority-${task.priority} ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}">
                    <div class="task-header">
                        <div class="task-title ${task.completed ? 'line-through' : ''}">${task.title}</div>
                        <div class="task-actions">
                            <button onclick="app.toggleTask('${task.id}')" title="${task.completed ? 'Mark as pending' : 'Mark as completed'}">
                                <i class="fas ${task.completed ? 'fa-undo' : 'fa-check'}"></i>
                            </button>
                            <button onclick="app.openTaskModal(${JSON.stringify(task).replace(/"/g, '&quot;')})" title="Edit task">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button onclick="app.deleteTask('${task.id}')" title="Delete task">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                    <div class="task-meta">
                        <span class="task-priority ${task.priority}">${task.priority.toUpperCase()}</span>
                        <span class="task-category">${task.category}</span>
                        ${dueDate ? `<span class="task-due ${isOverdue ? 'overdue' : ''}">${this.formatDate(dueDate)}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    filterTasks(filter) {
        this.renderTasks(filter);
    }

    filterTasksByPriority(priority) {
        const tasksList = document.getElementById('tasksList');
        let filteredTasks = this.tasks;

        if (priority !== 'all') {
            filteredTasks = this.tasks.filter(task => task.priority === priority);
        }

        this.renderFilteredTasks(filteredTasks);
    }

    renderFilteredTasks(tasks) {
        const tasksList = document.getElementById('tasksList');
        tasksList.innerHTML = tasks.map(task => {
            const dueDate = task.dueDate ? new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : '')) : null;
            const isOverdue = dueDate && dueDate < new Date() && !task.completed;
            
            return `
                <div class="task-item priority-${task.priority} ${task.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}">
                    <div class="task-header">
                        <div class="task-title ${task.completed ? 'line-through' : ''}">${task.title}</div>
                        <div class="task-actions">
                            <button onclick="app.toggleTask('${task.id}')" title="${task.completed ? 'Mark as pending' : 'Mark as completed'}">
                                <i class="fas ${task.completed ? 'fa-undo' : 'fa-check'}"></i>
                            </button>
                            <button onclick="app.openTaskModal(${JSON.stringify(task).replace(/"/g, '&quot;')})" title="Edit task">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button onclick="app.deleteTask('${task.id}')" title="Delete task">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                    <div class="task-meta">
                        <span class="task-priority ${task.priority}">${task.priority.toUpperCase()}</span>
                        <span class="task-category">${task.category}</span>
                        ${dueDate ? `<span class="task-due ${isOverdue ? 'overdue' : ''}">${this.formatDate(dueDate)}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    // Dashboard
    updateDashboard() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const pendingTasks = this.tasks.filter(task => !task.completed).length;
        const overdueTasks = this.tasks.filter(task => {
            if (!task.dueDate || task.completed) return false;
            const dueDate = new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : ''));
            return dueDate < new Date();
        }).length;

        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('pendingTasks').textContent = pendingTasks;
        document.getElementById('overdueTasks').textContent = overdueTasks;

        this.renderRecentTasks();
        this.renderTodaySchedule();
        this.renderWorkoutProgress();
    }

    renderRecentTasks() {
        const recentTasks = this.tasks
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);

        const container = document.getElementById('recentTasks');
        container.innerHTML = recentTasks.map(task => `
            <div class="recent-task">
                <div class="task-title">${task.title}</div>
                <div class="task-status ${task.completed ? 'completed' : 'pending'}">
                    ${task.completed ? 'Completed' : 'Pending'}
                </div>
            </div>
        `).join('') || '<p>No tasks yet</p>';
    }

    renderTodaySchedule() {
        const today = new Date().toISOString().split('T')[0];
        const todayTasks = this.tasks.filter(task => task.dueDate === today);

        const container = document.getElementById('todaySchedule');
        container.innerHTML = todayTasks.map(task => `
            <div class="schedule-item">
                <div class="task-time">${task.dueTime || 'All day'}</div>
                <div class="task-title">${task.title}</div>
            </div>
        `).join('') || '<p>No tasks scheduled for today</p>';
    }

    renderWorkoutProgress() {
        const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
        const todayWorkouts = this.workoutTasks[today] || [];
        const completedWorkouts = todayWorkouts.filter(w => w.completed).length;

        const container = document.getElementById('workoutProgress');
        container.innerHTML = `
            <div class="progress-stat">
                <div class="progress-number">${completedWorkouts}/${todayWorkouts.length}</div>
                <div class="progress-label">Workouts Completed Today</div>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${todayWorkouts.length ? (completedWorkouts / todayWorkouts.length) * 100 : 0}%"></div>
            </div>
        `;
    }

    // Enhanced Calendar with detailed day view
    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        document.getElementById('currentMonth').textContent = 
            new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();

        const calendarGrid = document.getElementById('calendarGrid');
        
        // Add day headers
        const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        let calendarHTML = dayHeaders.map(day => `
            <div class="calendar-header">${day}</div>
        `).join('');

        // Add empty cells for days before the first day of the month
        for (let i = 0; i < firstDay; i++) {
            calendarHTML += '<div class="calendar-day empty"></div>';
        }

        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateString = date.toISOString().split('T')[0];
            const dayTasks = this.tasks.filter(task => task.dueDate === dateString);
            const completedTasks = dayTasks.filter(task => task.completed);
            const pendingTasks = dayTasks.filter(task => !task.completed);
            const isToday = date.toDateString() === today.toDateString();
            const hasActivity = this.getDayActivity(dateString).length > 0;

            calendarHTML += `
                <div class="calendar-day ${isToday ? 'today' : ''} ${hasActivity ? 'has-activity' : ''}" 
                     data-date="${dateString}" 
                     onclick="app.openDayDetailModal('${dateString}')">
                    <div class="day-number">${day}</div>
                    <div class="day-stats">
                        ${completedTasks.length > 0 ? `<span class="completed-count">✅ ${completedTasks.length}</span>` : ''}
                        ${pendingTasks.length > 0 ? `<span class="pending-count">⏳ ${pendingTasks.length}</span>` : ''}
                    </div>
                    <div class="day-tasks">
                        ${dayTasks.slice(0, 2).map(task => `
                            <div class="day-task priority-${task.priority} ${task.completed ? 'completed' : ''}">
                                ${task.completed ? '✅' : '⏳'} ${task.title.substring(0, 15)}${task.title.length > 15 ? '...' : ''}
                            </div>
                        `).join('')}
                        ${dayTasks.length > 2 ? `<div class="day-task-more">+${dayTasks.length - 2} more</div>` : ''}
                    </div>
                </div>
            `;
        }

        calendarGrid.innerHTML = calendarHTML;
    }

    getDayActivity(dateString) {
        return this.taskHistory.filter(activity => {
            const activityDate = new Date(activity.timestamp).toISOString().split('T')[0];
            return activityDate === dateString;
        });
    }

    openDayDetailModal(dateString) {
        this.selectedCalendarDate = dateString;
        const date = new Date(dateString);
        const dayTasks = this.tasks.filter(task => task.dueDate === dateString);
        const dayActivity = this.getDayActivity(dateString);
        
        const modal = document.getElementById('dayDetailModal');
        const modalTitle = document.getElementById('dayDetailTitle');
        const modalContent = document.getElementById('dayDetailContent');
        
        modalTitle.textContent = date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        modalContent.innerHTML = this.renderDayDetailContent(dayTasks, dayActivity);
        modal.classList.add('active');
    }

    renderDayDetailContent(dayTasks, dayActivity) {
        const completedTasks = dayTasks.filter(task => task.completed);
        const pendingTasks = dayTasks.filter(task => !task.completed);
        const overdueTasks = dayTasks.filter(task => {
            if (task.completed) return false;
            const dueDateTime = new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : ''));
            return dueDateTime < new Date();
        });

        return `
            <div class="day-detail-summary">
                <div class="summary-stats">
                    <div class="stat-item completed">
                        <span class="stat-icon">✅</span>
                        <span class="stat-text">${completedTasks.length} Completed</span>
                    </div>
                    <div class="stat-item pending">
                        <span class="stat-icon">⏳</span>
                        <span class="stat-text">${pendingTasks.length} Pending</span>
                    </div>
                    <div class="stat-item overdue">
                        <span class="stat-icon">⚠️</span>
                        <span class="stat-text">${overdueTasks.length} Overdue</span>
                    </div>
                </div>
            </div>
            
            <div class="day-detail-sections">
                ${completedTasks.length > 0 ? `
                    <div class="task-section completed-section">
                        <h4>✅ Completed Tasks</h4>
                        <div class="task-list">
                            ${completedTasks.map(task => `
                                <div class="task-detail-item completed">
                                    <div class="task-header">
                                        <span class="task-title">${task.title}</span>
                                        <span class="completion-time">${task.completionTime || 'Time not recorded'}</span>
                                    </div>
                                    ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                                    <div class="task-meta">
                                        <span class="priority priority-${task.priority}">${task.priority.toUpperCase()}</span>
                                        <span class="category">${task.category}</span>
                                        ${task.dueTime ? `<span class="due-time">Due: ${task.dueTime}</span>` : ''}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${pendingTasks.length > 0 ? `
                    <div class="task-section pending-section">
                        <h4>⏳ Pending Tasks</h4>
                        <div class="task-list">
                            ${pendingTasks.map(task => `
                                <div class="task-detail-item pending ${overdueTasks.includes(task) ? 'overdue' : ''}">
                                    <div class="task-header">
                                        <span class="task-title">${task.title}</span>
                                        ${task.dueTime ? `<span class="due-time ${overdueTasks.includes(task) ? 'overdue' : ''}">${task.dueTime}</span>` : ''}
                                    </div>
                                    ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
                                    <div class="task-meta">
                                        <span class="priority priority-${task.priority}">${task.priority.toUpperCase()}</span>
                                        <span class="category">${task.category}</span>
                                        ${overdueTasks.includes(task) ? '<span class="overdue-badge">OVERDUE</span>' : ''}
                                    </div>
                                    <div class="task-actions">
                                        <button onclick="app.toggleTask('${task.id}'); app.refreshDayDetail();" class="btn-complete">
                                            ✅ Mark Complete
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${dayActivity.length > 0 ? `
                    <div class="activity-section">
                        <h4>📊 Activity Timeline</h4>
                        <div class="activity-timeline">
                            ${dayActivity.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).map(activity => {
                                const task = this.tasks.find(t => t.id === activity.taskId);
                                const time = new Date(activity.timestamp).toLocaleTimeString('en-US', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                });
                                return `
                                    <div class="activity-item ${activity.action}">
                                        <div class="activity-time">${time}</div>
                                        <div class="activity-content">
                                            <span class="activity-icon">${this.getActivityIcon(activity.action)}</span>
                                            <span class="activity-text">
                                                ${this.getActivityText(activity, task)}
                                            </span>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
            
            ${dayTasks.length === 0 ? '<div class="no-tasks">📅 No tasks scheduled for this day</div>' : ''}
        `;
    }

    getActivityIcon(action) {
        const icons = {
            'created': '➕',
            'completed': '✅',
            'uncompleted': '🔄',
            'modified': '✏️',
            'deleted': '🗑️'
        };
        return icons[action] || '📝';
    }

    getActivityText(activity, task) {
        const taskTitle = task ? task.title : 'Unknown Task';
        const actions = {
            'created': `Created task "${taskTitle}"`,
            'completed': `Completed task "${taskTitle}"`,
            'uncompleted': `Marked task "${taskTitle}" as pending`,
            'modified': `Modified task "${taskTitle}"`,
            'deleted': `Deleted task "${taskTitle}"`
        };
        return actions[activity.action] || `Action on "${taskTitle}"`;
    }

    refreshDayDetail() {
        if (this.selectedCalendarDate) {
            const dayTasks = this.tasks.filter(task => task.dueDate === this.selectedCalendarDate);
            const dayActivity = this.getDayActivity(this.selectedCalendarDate);
            const modalContent = document.getElementById('dayDetailContent');
            modalContent.innerHTML = this.renderDayDetailContent(dayTasks, dayActivity);
            this.renderCalendar();
        }
    }

    closeDayDetailModal() {
        document.getElementById('dayDetailModal').classList.remove('active');
        this.selectedCalendarDate = null;
    }

    // Workout Timer
    startTimer() {
        if (!this.timerRunning) {
            this.timerRunning = true;
            this.timerInterval = setInterval(() => {
                this.timerSeconds++;
                this.updateTimerDisplay();
            }, 1000);
            
            document.getElementById('startTimer').style.display = 'none';
            document.getElementById('pauseTimer').style.display = 'inline-flex';
        }
    }

    pauseTimer() {
        if (this.timerRunning) {
            this.timerRunning = false;
            clearInterval(this.timerInterval);
            
            document.getElementById('startTimer').style.display = 'inline-flex';
            document.getElementById('pauseTimer').style.display = 'none';
        }
    }

    resetTimer() {
        this.timerRunning = false;
        this.timerSeconds = 0;
        clearInterval(this.timerInterval);
        this.updateTimerDisplay();
        
        document.getElementById('startTimer').style.display = 'inline-flex';
        document.getElementById('pauseTimer').style.display = 'none';
    }

    updateTimerDisplay() {
        const hours = Math.floor(this.timerSeconds / 3600);
        const minutes = Math.floor((this.timerSeconds % 3600) / 60);
        const seconds = this.timerSeconds % 60;
        
        const display = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        document.getElementById('timerDisplay').textContent = display;
    }

    // Enhanced Workout Management
    openWorkoutModal(workout = null) {
        const modal = document.getElementById('workoutModal');
        const form = document.getElementById('workoutForm');
        const title = document.getElementById('workoutModalTitle');
        
        // Reset form and selected exercises
        this.selectedWorkoutExercises = [];
        this.updateSelectedExercisesDisplay();
        
        if (workout) {
            title.textContent = 'Edit Workout';
            this.populateWorkoutForm(workout);
            form.dataset.editId = workout.id;
        } else {
            title.textContent = 'Add New Workout';
            form.reset();
            // Set default date to today
            document.getElementById('workoutDate').value = new Date().toISOString().split('T')[0];
            delete form.dataset.editId;
        }
        
        this.updateWorkoutPreview();
        modal.classList.add('active');
    }

    closeWorkoutModal() {
        document.getElementById('workoutModal').classList.remove('active');
        document.getElementById('workoutForm').reset();
        this.selectedWorkoutExercises = [];
    }

    populateWorkoutForm(workout) {
        document.getElementById('workoutTitle').value = workout.title || '';
        document.getElementById('workoutDescription').value = workout.description || '';
        document.getElementById('workoutCategory').value = workout.category || 'strength';
        document.getElementById('workoutPriority').value = workout.priority || 'medium';
        document.getElementById('workoutDate').value = workout.scheduledDate || '';
        document.getElementById('workoutTime').value = workout.scheduledTime || '';
        document.getElementById('workoutType').value = workout.type || 'strength';
        document.getElementById('intensityLevel').value = workout.intensity || 'intermediate';
        document.getElementById('estimatedDuration').value = workout.duration || 30;
        
        // Handle recurring options
        if (workout.recurring) {
            document.getElementById('isRecurring').checked = true;
            document.getElementById('recurringOptions').style.display = 'block';
            document.getElementById('recurringType').value = workout.recurring.type || 'weekly';
            document.getElementById('recurringInterval').value = workout.recurring.interval || 1;
            
            if (workout.recurring.type === 'weekly' && workout.recurring.days) {
                document.getElementById('weeklyDaysGroup').style.display = 'block';
                workout.recurring.days.forEach(day => {
                    const checkbox = document.querySelector(`input[value="${day}"]`);
                    if (checkbox) checkbox.checked = true;
                });
            }
        }
        
        // Load exercises
        this.selectedWorkoutExercises = workout.exercises || [];
        this.updateSelectedExercisesDisplay();
    }

    saveWorkout() {
        const form = document.getElementById('workoutForm');
        const formData = this.getWorkoutFormData();
        
        if (!formData.title.trim()) {
            this.showNotification('Please enter a workout title', 'error');
            return;
        }
        
        const workout = {
            id: form.dataset.editId || Date.now().toString(),
            title: formData.title,
            description: formData.description,
            category: formData.category,
            priority: formData.priority,
            scheduledDate: formData.scheduledDate,
            scheduledTime: formData.scheduledTime,
            type: formData.type,
            intensity: formData.intensity,
            duration: formData.duration,
            exercises: this.selectedWorkoutExercises,
            recurring: formData.recurring,
            completed: false,
            createdAt: form.dataset.editId ? undefined : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        if (form.dataset.editId) {
            // Update existing workout
            this.updateWorkoutTask(workout);
            this.showNotification('Workout updated successfully!', 'success');
        } else {
            // Add new workout
            this.addWorkoutTask(workout);
            this.showNotification('Workout created successfully!', 'success');
        }
        
        this.closeWorkoutModal();
    }

    getWorkoutFormData() {
        const isRecurring = document.getElementById('isRecurring').checked;
        let recurring = null;
        
        if (isRecurring) {
            const recurringType = document.getElementById('recurringType').value;
            recurring = {
                type: recurringType,
                interval: parseInt(document.getElementById('recurringInterval').value)
            };
            
            if (recurringType === 'weekly') {
                const selectedDays = [];
                document.querySelectorAll('.day-checkbox input:checked').forEach(checkbox => {
                    selectedDays.push(checkbox.value);
                });
                recurring.days = selectedDays;
            }
        }
        
        return {
            title: document.getElementById('workoutTitle').value,
            description: document.getElementById('workoutDescription').value,
            category: document.getElementById('workoutCategory').value,
            priority: document.getElementById('workoutPriority').value,
            scheduledDate: document.getElementById('workoutDate').value,
            scheduledTime: document.getElementById('workoutTime').value,
            type: document.getElementById('workoutType').value,
            intensity: document.getElementById('intensityLevel').value,
            duration: parseInt(document.getElementById('estimatedDuration').value),
            recurring: recurring
        };
    }

    updateWorkoutPreview() {
        const title = document.getElementById('workoutTitle').value || 'Workout Title';
        const category = document.getElementById('workoutCategory').value;
        const type = document.getElementById('workoutType').value;
        const duration = document.getElementById('estimatedDuration').value;
        const priority = document.getElementById('workoutPriority').value;
        
        const preview = document.getElementById('workoutPreview');
        const categoryEmojis = {
            strength: '💪',
            cardio: '❤️',
            hiit: '🔥',
            yoga: '🧘',
            flexibility: '🤸',
            sports: '⚽',
            mixed: '🎯'
        };
        
        const typeLabels = {
            strength: 'Strength Training',
            cardio: 'Cardio',
            hiit: 'HIIT',
            yoga: 'Yoga/Flexibility'
        };
        
        preview.innerHTML = `
            <div class="preview-card">
                <div class="preview-header">
                    <span class="preview-priority ${priority}">${priority.charAt(0).toUpperCase() + priority.slice(1)}</span>
                    <span class="preview-title">${title}</span>
                </div>
                <div class="preview-category">Category: ${categoryEmojis[category]} ${category}</div>
                <div class="preview-details">
                    <div class="preview-detail">
                        <i class="fas fa-clock"></i>
                        <span>Duration: ${duration} min</span>
                    </div>
                    <div class="preview-detail">
                        <i class="fas fa-dumbbell"></i>
                        <span>Type: ${typeLabels[type]}</span>
                    </div>
                    <div class="preview-detail">
                        <i class="fas fa-list"></i>
                        <span>Exercises: ${this.selectedWorkoutExercises.length}</span>
                    </div>
                </div>
            </div>
        `;
    }

    toggleWorkoutTask(day, workoutId) {
        const workout = this.workoutTasks[day]?.find(w => w.id === workoutId);
        if (workout) {
            workout.completed = !workout.completed;
            this.saveWorkoutTasks();
            this.renderWorkoutTasks();
            this.updateDashboard();
            this.showNotification(
                workout.completed ? 'Workout completed!' : 'Workout marked as pending',
                'success'
            );
        }
    }

    // Exercise Selection Modal Methods
    openExerciseSelectionModal() {
        const modal = document.getElementById('exerciseSelectionModal');
        this.renderExerciseLibrary();
        modal.classList.add('active');
    }

    closeExerciseSelectionModal() {
        document.getElementById('exerciseSelectionModal').classList.remove('active');
    }

    renderExerciseLibrary(category = 'all') {
        const container = document.getElementById('exerciseLibraryList');
        const exercises = category === 'all' ? this.exerciseLibrary : 
            this.exerciseLibrary.filter(ex => ex.category === category);
        
        container.innerHTML = exercises.map(exercise => `
            <div class="exercise-item" data-exercise-id="${exercise.id}">
                <div class="exercise-info">
                    <h4>${exercise.name}</h4>
                    <p>${exercise.description}</p>
                    <span class="exercise-category">${exercise.category}</span>
                </div>
                <button class="btn btn-primary btn-sm" onclick="app.addExerciseToWorkout(${exercise.id})">
                    <i class="fas fa-plus"></i> Add
                </button>
            </div>
        `).join('');
        
        // Update filter buttons
        document.querySelectorAll('.exercise-filters .filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.category === category);
        });
    }

    addExerciseToWorkout(exerciseId) {
        const exercise = this.exerciseLibrary.find(ex => ex.id === exerciseId);
        if (exercise && !this.selectedWorkoutExercises.find(ex => ex.id === exerciseId)) {
            const workoutExercise = {
                ...exercise,
                sets: 3,
                reps: '12',
                notes: ''
            };
            this.selectedWorkoutExercises.push(workoutExercise);
            this.updateSelectedExercisesDisplay();
            this.updateWorkoutPreview();
            this.showNotification(`${exercise.name} added to workout`, 'success');
        }
    }

    updateSelectedExercisesDisplay() {
        const container = document.getElementById('selectedExercises');
        
        if (!container) {
            console.warn('selectedExercises container not found');
            return;
        }
        
        if (this.selectedWorkoutExercises.length === 0) {
            container.innerHTML = '<p class="no-exercises">No exercises selected. Click "Browse" to add exercises.</p>';
            return;
        }
        
        container.innerHTML = this.selectedWorkoutExercises.map((exercise, index) => `
            <div class="selected-exercise-item">
                <div class="exercise-header">
                    <h5>${exercise.name}</h5>
                    <button class="btn-remove" onclick="app.removeExerciseFromWorkout(${index})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="exercise-details">
                    <div class="exercise-input-group">
                        <label>Sets:</label>
                        <input type="number" value="${exercise.sets}" min="1" max="10" 
                               onchange="app.updateExerciseDetail(${index}, 'sets', this.value)">
                    </div>
                    <div class="exercise-input-group">
                        <label>Reps/Duration:</label>
                        <input type="text" value="${exercise.reps}" 
                               onchange="app.updateExerciseDetail(${index}, 'reps', this.value)">
                    </div>
                </div>
                ${exercise.notes ? `<div class="exercise-notes">${exercise.notes}</div>` : ''}
            </div>
        `).join('');
    }

    removeExerciseFromWorkout(index) {
        this.selectedWorkoutExercises.splice(index, 1);
        this.updateSelectedExercisesDisplay();
        this.updateWorkoutPreview();
    }

    updateExerciseDetail(index, field, value) {
        if (this.selectedWorkoutExercises[index]) {
            this.selectedWorkoutExercises[index][field] = field === 'sets' ? parseInt(value) : value;
        }
    }

    filterExercises(searchTerm) {
        const exercises = this.exerciseLibrary.filter(exercise => 
            exercise.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            exercise.description.toLowerCase().includes(searchTerm.toLowerCase())
        );
        
        const container = document.getElementById('exerciseLibraryList');
        if (container) {
            container.innerHTML = exercises.map(exercise => `
                <div class="exercise-item" data-exercise-id="${exercise.id}">
                    <div class="exercise-info">
                        <h4>${exercise.name}</h4>
                        <p>${exercise.description}</p>
                        <span class="exercise-category">${exercise.category}</span>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="app.addExerciseToWorkout(${exercise.id})">
                        <i class="fas fa-plus"></i> Add
                    </button>
                </div>
            `).join('');
        }
    }

    // Custom Exercise Modal Methods
    openCustomExerciseModal() {
        const modal = document.getElementById('customExerciseModal');
        document.getElementById('customExerciseForm').reset();
        modal.classList.add('active');
    }

    closeCustomExerciseModal() {
        document.getElementById('customExerciseModal').classList.remove('active');
    }

    addCustomExerciseToWorkout() {
        const name = document.getElementById('customExerciseName').value;
        const category = document.getElementById('customExerciseCategory').value;
        const sets = parseInt(document.getElementById('customExerciseSets').value);
        const reps = document.getElementById('customExerciseReps').value;
        const notes = document.getElementById('customExerciseNotes').value;
        
        if (!name.trim()) {
            this.showNotification('Please enter an exercise name', 'error');
            return;
        }
        
        const customExercise = {
            id: Date.now(),
            name: name,
            category: category,
            description: 'Custom exercise',
            sets: sets,
            reps: reps,
            notes: notes,
            isCustom: true
        };
        
        this.selectedWorkoutExercises.push(customExercise);
        this.updateSelectedExercisesDisplay();
        this.updateWorkoutPreview();
        this.closeCustomExerciseModal();
        this.showNotification(`${name} added to workout`, 'success');
    }

    deleteWorkoutTask(day, workoutId) {
        if (confirm('Are you sure you want to delete this workout?')) {
            this.workoutTasks[day] = this.workoutTasks[day].filter(w => w.id !== workoutId);
            this.saveWorkoutTasks();
            this.renderWorkoutTasks();
            this.updateDashboard();
            this.showNotification('Workout deleted successfully!', 'success');
        }
    }

    renderWorkoutTasks() {
        const workouts = this.workoutTasks[this.currentWorkoutDay] || [];
        const container = document.getElementById('workoutTasks');
        
        container.innerHTML = `
            <h3>${this.currentWorkoutDay.charAt(0).toUpperCase() + this.currentWorkoutDay.slice(1)} Workouts</h3>
            <div class="workout-list">
                ${workouts.map(workout => `
                    <div class="workout-item ${workout.completed ? 'completed' : ''}">
                        <div class="workout-content">
                            <div class="workout-header">
                                <div class="workout-title ${workout.completed ? 'line-through' : ''}">${workout.title || workout.name || 'Untitled Workout'}</div>
                                <span class="workout-priority ${workout.priority || 'medium'}">${(workout.priority || 'medium').toUpperCase()}</span>
                            </div>
                            ${workout.description ? `<div class="workout-description">${workout.description}</div>` : ''}
                            <div class="workout-details">
                                <span class="workout-category">${this.getCategoryEmoji(workout.category)} ${workout.category || 'General'}</span>
                                <span class="workout-duration"><i class="fas fa-clock"></i> ${workout.duration || 30} min</span>
                                ${workout.exercises ? `<span class="workout-exercises"><i class="fas fa-list"></i> ${workout.exercises.length} exercises</span>` : ''}
                            </div>
                            ${workout.scheduledTime ? `<div class="workout-time"><i class="fas fa-clock"></i> ${workout.scheduledTime}</div>` : ''}
                        </div>
                        <div class="workout-actions">
                            <button onclick="app.openWorkoutModal(app.workoutTasks['${this.currentWorkoutDay}'].find(w => w.id === '${workout.id}'))" 
                                    title="Edit workout" class="btn-edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button onclick="app.toggleWorkoutTask('${this.currentWorkoutDay}', '${workout.id}')" 
                                    title="${workout.completed ? 'Mark as pending' : 'Mark as completed'}" class="btn-toggle">
                                <i class="fas ${workout.completed ? 'fa-undo' : 'fa-check'}"></i>
                            </button>
                            <button onclick="app.deleteWorkoutTask('${this.currentWorkoutDay}', '${workout.id}')" 
                                    title="Delete workout" class="btn-delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `).join('')}
                ${workouts.length === 0 ? '<div class="no-workouts"><p>No workouts scheduled for this day</p><p>Click "Add Workout" to create your first workout!</p></div>' : ''}
            </div>
        `;
    }

    getCategoryEmoji(category) {
        const emojis = {
            strength: '💪',
            cardio: '❤️',
            hiit: '🔥',
            yoga: '🧘',
            flexibility: '🤸',
            sports: '⚽',
            mixed: '🎯'
        };
        return emojis[category] || '🏃';
    }

    // Workout Tab Management
    switchWorkoutTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tabName}Tab`).classList.add('active');

        // Load content based on tab
        switch(tabName) {
            case 'weekly':
                this.renderWorkoutTasks();
                break;
            case 'templates':
                this.renderWorkoutTemplates();
                break;
            case 'history':
                this.renderWorkoutHistory();
                break;
            case 'analytics':
                this.renderWorkoutAnalytics();
                break;
        }
    }

    // Workout Templates Management
    renderWorkoutTemplates() {
        const container = document.getElementById('workoutTemplatesGrid');
        const templates = this.getWorkoutTemplates();
        
        container.innerHTML = `
            <div class="templates-header">
                <h3>Workout Templates</h3>
                <button class="btn btn-primary" onclick="app.createWorkoutTemplate()">
                    <i class="fas fa-plus"></i> Create Template
                </button>
            </div>
            <div class="templates-grid">
                ${templates.map(template => `
                    <div class="template-card">
                        <div class="template-header">
                            <h4>${template.name}</h4>
                            <span class="template-category">${this.getCategoryEmoji(template.category)} ${template.category}</span>
                        </div>
                        <div class="template-details">
                            <p>${template.description}</p>
                            <div class="template-stats">
                                <span><i class="fas fa-clock"></i> ${template.duration} min</span>
                                <span><i class="fas fa-list"></i> ${template.exercises.length} exercises</span>
                            </div>
                        </div>
                        <div class="template-actions">
                            <button class="btn btn-secondary" onclick="app.useTemplate('${template.id}')">
                                <i class="fas fa-play"></i> Use Template
                            </button>
                            <button class="btn btn-outline" onclick="app.editTemplate('${template.id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-danger" onclick="app.deleteTemplate('${template.id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                `).join('')}
                ${templates.length === 0 ? `
                    <div class="no-templates">
                        <i class="fas fa-clipboard-list"></i>
                        <h4>No Templates Yet</h4>
                        <p>Create your first workout template to save time on future workouts!</p>
                        <button class="btn btn-primary" onclick="app.createWorkoutTemplate()">
                            Create Your First Template
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }

    getWorkoutTemplates() {
        return this.workoutTemplates || [
            {
                id: 'template1',
                name: 'Morning Strength',
                category: 'strength',
                description: 'A comprehensive strength training routine for morning workouts',
                duration: 45,
                exercises: [
                    { name: 'Push-ups', sets: 3, reps: '12-15' },
                    { name: 'Squats', sets: 3, reps: '15-20' },
                    { name: 'Plank', sets: 3, reps: '30-60 sec' }
                ]
            },
            {
                id: 'template2',
                name: 'HIIT Cardio',
                category: 'hiit',
                description: 'High-intensity interval training for maximum calorie burn',
                duration: 30,
                exercises: [
                    { name: 'Burpees', sets: 4, reps: '30 sec' },
                    { name: 'Mountain Climbers', sets: 4, reps: '30 sec' },
                    { name: 'Jump Squats', sets: 4, reps: '30 sec' }
                ]
            }
        ];
    }

    // Workout History Management
    renderWorkoutHistory() {
        const container = document.getElementById('workoutHistoryList');
        const history = this.getWorkoutHistory();
        
        container.innerHTML = `
            <div class="history-header">
                <h3>Workout History</h3>
                <div class="history-filters">
                    <select id="historyFilter" onchange="app.filterWorkoutHistory(this.value)">
                        <option value="all">All Workouts</option>
                        <option value="completed">Completed</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                    </select>
                </div>
            </div>
            <div class="history-list">
                ${history.map(workout => `
                    <div class="history-item ${workout.completed ? 'completed' : 'missed'}">
                        <div class="history-date">
                            <div class="date-day">${new Date(workout.scheduledDate).getDate()}</div>
                            <div class="date-month">${new Date(workout.scheduledDate).toLocaleDateString('en', {month: 'short'})}</div>
                        </div>
                        <div class="history-content">
                            <h4>${workout.title}</h4>
                            <div class="history-details">
                                <span class="history-category">${this.getCategoryEmoji(workout.category)} ${workout.category}</span>
                                <span class="history-duration"><i class="fas fa-clock"></i> ${workout.duration} min</span>
                                ${workout.exercises ? `<span class="history-exercises"><i class="fas fa-list"></i> ${workout.exercises.length} exercises</span>` : ''}
                            </div>
                            <div class="history-status">
                                <span class="status-badge ${workout.completed ? 'completed' : 'missed'}">
                                    <i class="fas ${workout.completed ? 'fa-check' : 'fa-times'}"></i>
                                    ${workout.completed ? 'Completed' : 'Missed'}
                                </span>
                            </div>
                        </div>
                        <div class="history-actions">
                            <button class="btn btn-secondary" onclick="app.repeatWorkout('${workout.id}')" title="Repeat Workout">
                                <i class="fas fa-redo"></i>
                            </button>
                        </div>
                    </div>
                `).join('')}
                ${history.length === 0 ? `
                    <div class="no-history">
                        <i class="fas fa-history"></i>
                        <h4>No Workout History</h4>
                        <p>Complete some workouts to see your history here!</p>
                    </div>
                ` : ''}
            </div>
        `;
    }

    getWorkoutHistory() {
        const allWorkouts = [];
        Object.values(this.workoutTasks).forEach(dayWorkouts => {
            allWorkouts.push(...dayWorkouts);
        });
        return allWorkouts.sort((a, b) => new Date(b.scheduledDate) - new Date(a.scheduledDate));
    }

    // Workout Analytics Management
    renderWorkoutAnalytics() {
        const container = document.getElementById('analyticsTab');
        const analytics = this.calculateWorkoutAnalytics();
        
        container.innerHTML = `
            <div class="analytics-header">
                <h3>Workout Analytics</h3>
                <div class="analytics-period">
                    <select id="analyticsPeriod" onchange="app.updateAnalyticsPeriod(this.value)">
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="year">This Year</option>
                    </select>
                </div>
            </div>
            <div class="analytics-grid">
                <div class="analytics-card">
                    <div class="card-icon"><i class="fas fa-fire"></i></div>
                    <div class="card-content">
                        <h4>Total Workouts</h4>
                        <div class="card-value">${analytics.totalWorkouts}</div>
                        <div class="card-change ${analytics.workoutChange >= 0 ? 'positive' : 'negative'}">
                            <i class="fas fa-arrow-${analytics.workoutChange >= 0 ? 'up' : 'down'}"></i>
                            ${Math.abs(analytics.workoutChange)}% from last period
                        </div>
                    </div>
                </div>
                <div class="analytics-card">
                    <div class="card-icon"><i class="fas fa-percentage"></i></div>
                    <div class="card-content">
                        <h4>Completion Rate</h4>
                        <div class="card-value">${analytics.completionRate}%</div>
                        <div class="card-change ${analytics.completionChange >= 0 ? 'positive' : 'negative'}">
                            <i class="fas fa-arrow-${analytics.completionChange >= 0 ? 'up' : 'down'}"></i>
                            ${Math.abs(analytics.completionChange)}% from last period
                        </div>
                    </div>
                </div>
                <div class="analytics-card">
                    <div class="card-icon"><i class="fas fa-clock"></i></div>
                    <div class="card-content">
                        <h4>Total Time</h4>
                        <div class="card-value">${analytics.totalTime}h</div>
                        <div class="card-change ${analytics.timeChange >= 0 ? 'positive' : 'negative'}">
                            <i class="fas fa-arrow-${analytics.timeChange >= 0 ? 'up' : 'down'}"></i>
                            ${Math.abs(analytics.timeChange)}h from last period
                        </div>
                    </div>
                </div>
                <div class="analytics-card">
                    <div class="card-icon"><i class="fas fa-trophy"></i></div>
                    <div class="card-content">
                        <h4>Streak</h4>
                        <div class="card-value">${analytics.currentStreak}</div>
                        <div class="card-subtitle">days in a row</div>
                    </div>
                </div>
            </div>
            <div class="analytics-charts">
                <div class="chart-container">
                    <h4>Weekly Progress</h4>
                    <div class="progress-chart">
                        ${analytics.weeklyProgress.map((day, index) => `
                            <div class="progress-bar">
                                <div class="progress-fill" style="height: ${day.percentage}%"></div>
                                <div class="progress-label">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index]}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="chart-container">
                    <h4>Category Breakdown</h4>
                    <div class="category-chart">
                        ${analytics.categoryBreakdown.map(category => `
                            <div class="category-item">
                                <span class="category-name">${this.getCategoryEmoji(category.name)} ${category.name}</span>
                                <div class="category-bar">
                                    <div class="category-fill" style="width: ${category.percentage}%"></div>
                                </div>
                                <span class="category-percentage">${category.percentage}%</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    calculateWorkoutAnalytics() {
        const history = this.getWorkoutHistory();
        const completed = history.filter(w => w.completed);
        
        return {
            totalWorkouts: history.length,
            completionRate: history.length > 0 ? Math.round((completed.length / history.length) * 100) : 0,
            totalTime: Math.round(completed.reduce((sum, w) => sum + (w.duration || 30), 0) / 60),
            currentStreak: this.calculateWorkoutStreak(),
            workoutChange: 15, // Mock data
            completionChange: 8, // Mock data
            timeChange: 2, // Mock data
            weeklyProgress: this.getWeeklyProgress(),
            categoryBreakdown: this.getCategoryBreakdown(completed)
        };
    }

    calculateWorkoutStreak() {
        const history = this.getWorkoutHistory();
        let streak = 0;
        const today = new Date();
        
        for (let i = 0; i < 30; i++) {
            const checkDate = new Date(today);
            checkDate.setDate(today.getDate() - i);
            const dateStr = checkDate.toISOString().split('T')[0];
            
            const dayWorkout = history.find(w => w.scheduledDate === dateStr && w.completed);
            if (dayWorkout) {
                streak++;
            } else if (i > 0) {
                break;
            }
        }
        
        return streak;
    }

    getWeeklyProgress() {
        const progress = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            
            const dayWorkouts = this.getWorkoutHistory().filter(w => w.scheduledDate === dateStr);
            const completed = dayWorkouts.filter(w => w.completed).length;
            const total = dayWorkouts.length;
            
            progress.push({
                date: dateStr,
                percentage: total > 0 ? (completed / total) * 100 : 0
            });
        }
        
        return progress;
    }

    getCategoryBreakdown(workouts) {
        const categories = {};
        workouts.forEach(workout => {
            const category = workout.category || 'general';
            categories[category] = (categories[category] || 0) + 1;
        });
        
        const total = workouts.length;
        return Object.entries(categories).map(([name, count]) => ({
            name,
            count,
            percentage: total > 0 ? Math.round((count / total) * 100) : 0
        })).sort((a, b) => b.count - a.count);
    }

    // Timetable Management
    openTimetableModal() {
        const time = prompt('Enter time (e.g., 09:00):');
        const activity = prompt('Enter activity:');
        
        if (time && activity) {
            this.addTimetableEvent(time, activity);
        }
    }

    addTimetableEvent(time, activity) {
        if (!this.timetable[time]) {
            this.timetable[time] = [];
        }
        
        this.timetable[time].push({
            id: Date.now().toString(),
            activity: activity,
            time: time
        });
        
        this.saveTimetable();
        this.renderTimetable();
        this.showNotification('Timetable event added successfully!', 'success');
    }

    renderTimetable() {
        const container = document.getElementById('timetableContent');
        const timeSlots = [
            '06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
            '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00',
            '20:00', '21:00', '22:00'
        ];

        container.innerHTML = timeSlots.map(time => {
            const events = this.timetable[time] || [];
            return `
                <div class="timetable-slot" data-time="${time}">
                    ${events.map(event => `
                        <div class="timetable-event">
                            ${event.activity}
                            <button onclick="app.deleteTimetableEvent('${time}', '${event.id}')" class="delete-event">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `).join('')}
                </div>
            `;
        }).join('');
    }

    deleteTimetableEvent(time, eventId) {
        if (confirm('Are you sure you want to delete this event?')) {
            this.timetable[time] = this.timetable[time].filter(e => e.id !== eventId);
            if (this.timetable[time].length === 0) {
                delete this.timetable[time];
            }
            this.saveTimetable();
            this.renderTimetable();
            this.showNotification('Timetable event deleted successfully!', 'success');
        }
    }

    // Notifications
    showNotification(message, type = 'info') {
        const container = document.getElementById('notificationContainer');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        container.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                container.removeChild(notification);
            }, 300);
        }, 3000);
    }

    checkNotifications() {
        const now = new Date();
        const upcomingTasks = this.tasks.filter(task => {
            if (!task.dueDate || task.completed) return false;
            
            const dueDate = new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : ''));
            const timeDiff = dueDate.getTime() - now.getTime();
            const hoursDiff = timeDiff / (1000 * 60 * 60);
            
            return hoursDiff > 0 && hoursDiff <= 1; // Tasks due within 1 hour
        });

        upcomingTasks.forEach(task => {
            this.showNotification(`Task "${task.title}" is due soon!`, 'warning');
        });

        // Check overdue tasks
        const overdueTasks = this.tasks.filter(task => {
            if (!task.dueDate || task.completed) return false;
            const dueDate = new Date(task.dueDate + (task.dueTime ? `T${task.dueTime}` : ''));
            return dueDate < now;
        });

        if (overdueTasks.length > 0) {
            this.showNotification(`You have ${overdueTasks.length} overdue task(s)!`, 'error');
        }
    }

    startNotificationCheck() {
        // Check for notifications every 5 minutes
        setInterval(() => {
            this.checkNotifications();
        }, 5 * 60 * 1000);
    }

    // Utility functions
    formatDate(date) {
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Enhanced data persistence
    saveTasks() {
        this.saveData('tasks', this.tasks);
    }

    saveWorkoutTasks() {
        this.saveData('workoutTasks', this.workoutTasks);
    }

    saveTimetable() {
        this.saveData('timetable', this.timetable);
    }

    // Export/Import functionality
    exportData() {
        const exportData = {
            tasks: this.tasks,
            workoutTasks: this.workoutTasks,
            timetable: this.timetable,
            taskHistory: this.taskHistory,
            appSettings: this.appSettings,
            exportDate: new Date().toISOString(),
            version: '2.0'
        };
        
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `taskmaster-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.showNotification('📥 Data exported successfully!', 'success');
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importData = JSON.parse(e.target.result);
                
                if (importData.version && importData.tasks) {
                    if (confirm('This will replace all current data. Are you sure?')) {
                        this.tasks = importData.tasks || [];
                        this.workoutTasks = importData.workoutTasks || {};
                        this.timetable = importData.timetable || {};
                        this.taskHistory = importData.taskHistory || [];
                        this.appSettings = { ...this.appSettings, ...importData.appSettings };
                        
                        this.saveTasks();
                        this.saveWorkoutTasks();
                        this.saveTimetable();
                        this.saveData('taskHistory', this.taskHistory);
                        this.saveData('appSettings', this.appSettings);
                        
                        this.refreshAllViews();
                        this.showNotification('📤 Data imported successfully!', 'success');
                    }
                } else {
                    this.showNotification('Invalid backup file format', 'error');
                }
            } catch (error) {
                console.error('Import error:', error);
                this.showNotification('Error importing data', 'error');
            }
        };
        reader.readAsText(file);
    }

    // Enhanced Workout Features
    openExerciseLibraryModal() {
        const modal = document.getElementById('exerciseLibraryModal');
        this.renderExerciseLibrary();
        modal.classList.add('active');
    }

    closeExerciseLibraryModal() {
        document.getElementById('exerciseLibraryModal').classList.remove('active');
    }

    renderExerciseLibrary(category = 'all') {
        const exerciseList = document.getElementById('exerciseList');
        if (!exerciseList) return;
        
        const filteredExercises = category === 'all' 
            ? this.exerciseLibrary 
            : this.exerciseLibrary.filter(ex => ex.category === category);

        exerciseList.innerHTML = filteredExercises.map(exercise => `
            <div class="exercise-item" data-exercise-id="${exercise.id}">
                <div class="exercise-item-name">${exercise.name}</div>
                <div class="exercise-item-category">${exercise.category.toUpperCase()}</div>
                <div class="exercise-item-description">${exercise.description}</div>
            </div>
        `).join('');
    }

    openWorkoutTemplateModal() {
        const modal = document.getElementById('workoutTemplateModal');
        modal.classList.add('active');
    }

    closeWorkoutTemplateModal() {
        document.getElementById('workoutTemplateModal').classList.remove('active');
    }

    openIntervalSetupModal() {
        document.getElementById('intervalSetupModal').classList.add('active');
    }

    closeIntervalSetupModal() {
        document.getElementById('intervalSetupModal').classList.remove('active');
    }

    startTimer() {
        if (this.workoutTimer.isRunning) {
            this.pauseTimer();
            return;
        }

        this.workoutTimer.isRunning = true;
        this.workoutTimer.intervalId = setInterval(() => {
            if (this.workoutTimer.currentTime > 0) {
                this.workoutTimer.currentTime--;
                this.updateTimerDisplay();
            } else {
                this.timerComplete();
            }
        }, 1000);

        const timerBtn = document.querySelector('.timer-btn');
        if (timerBtn) timerBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
    }

    pauseTimer() {
        this.workoutTimer.isRunning = false;
        clearInterval(this.workoutTimer.intervalId);
        const timerBtn = document.querySelector('.timer-btn');
        if (timerBtn) timerBtn.innerHTML = '<i class="fas fa-play"></i> Start';
    }

    resetTimer() {
        this.pauseTimer();
        this.workoutTimer.currentTime = this.workoutTimer.totalTime;
        this.updateTimerDisplay();
    }

    timerComplete() {
        this.pauseTimer();
        this.showNotification('Timer completed!', 'success');
    }

    updateTimerDisplay() {
        const display = document.getElementById('timerDisplay');
        if (!display) return;
        
        const minutes = Math.floor(this.workoutTimer.currentTime / 60);
        const seconds = this.workoutTimer.currentTime % 60;
        display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    setTimerDuration(seconds) {
        this.workoutTimer.totalTime = seconds;
        this.workoutTimer.currentTime = seconds;
        this.updateTimerDisplay();
    }
}

// Initialize the app when the page loads
try {
    document.addEventListener('DOMContentLoaded', () => {
        window.app = new TaskMasterApp();
    });
    
    // Add unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
        console.error('Unhandled promise rejection:', event.reason);
        if (window.app && window.app.showNotification) {
            window.app.showNotification('An unexpected error occurred', 'error');
        }
    });
    
} catch (error) {
    console.error('Failed to initialize app:', error);
    document.body.innerHTML = `
        <div style="display: flex; justify-content: center; align-items: center; height: 100vh; background: #0f172a; color: #f8fafc; font-family: Inter, sans-serif;">
            <div style="text-align: center; padding: 2rem; background: #1e293b; border-radius: 12px; border: 1px solid #334155;">
                <h2>⚠️ Application Error</h2>
                <p>Failed to initialize TaskMaster Pro. Please refresh the page.</p>
                <button onclick="location.reload()" style="padding: 0.75rem 1.5rem; background: #6366f1; color: white; border: none; border-radius: 6px; cursor: pointer; margin-top: 1rem;">Refresh Page</button>
            </div>
        </div>
    `;
}

// Service Worker registration (only for HTTP/HTTPS protocols)
if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
    navigator.serviceWorker.register('sw.js').catch(err => {
        console.log('Service Worker registration failed:', err);
    });
}

// Request notification permission
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}
