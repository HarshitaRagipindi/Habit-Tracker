class HabitTracker {
    constructor() {
        this.habits = JSON.parse(localStorage.getItem('habits')) || [];
        this.completions = JSON.parse(localStorage.getItem('completions')) || {};
        this.currentHabit = localStorage.getItem('currentHabit') || null;
        this.currentDate = new Date();
        this.selectedMonth = new Date();
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.renderHabits();
        this.renderCalendar();
        this.updateStats();
        this.loadTheme();
        
        if (this.currentHabit && this.habits.find(h => h.id === this.currentHabit)) {
            this.selectHabit(this.currentHabit);
        }
    }

    bindEvents() {
        document.getElementById('addHabitBtn').addEventListener('click', () => this.addHabit());
        document.getElementById('habitName').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addHabit();
        });
        document.getElementById('prevMonth').addEventListener('click', () => this.navigateMonth(-1));
        document.getElementById('nextMonth').addEventListener('click', () => this.navigateMonth(1));
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
    }

    addHabit() {
        const nameInput = document.getElementById('habitName');
        const colorInput = document.getElementById('habitColor');
        const name = nameInput.value.trim();
        
        if (!name) return;
        
        const habit = {
            id: Date.now().toString(),
            name,
            color: colorInput.value,
            created: new Date().toISOString()
        };
        
        this.habits.push(habit);
        this.saveData();
        this.renderHabits();
        
        nameInput.value = '';
        colorInput.value = '#4CAF50';
        
        if (!this.currentHabit) {
            this.selectHabit(habit.id);
        }
    }

    deleteHabit(habitId) {
        this.habits = this.habits.filter(h => h.id !== habitId);
        delete this.completions[habitId];
        
        if (this.currentHabit === habitId) {
            this.currentHabit = this.habits.length > 0 ? this.habits[0].id : null;
        }
        
        this.saveData();
        this.renderHabits();
        this.renderCalendar();
        this.updateStats();
    }

    selectHabit(habitId) {
        this.currentHabit = habitId;
        localStorage.setItem('currentHabit', habitId);
        this.renderHabits();
        this.renderCalendar();
        this.updateStats();
    }

    renderHabits() {
        const container = document.getElementById('habitsList');
        container.innerHTML = '';
        
        this.habits.forEach(habit => {
            const habitEl = document.createElement('div');
            habitEl.className = `habit-item ${this.currentHabit === habit.id ? 'active' : ''}`;
            habitEl.innerHTML = `
                <div style="display: flex; align-items: center;">
                    <div class="habit-color" style="background-color: ${habit.color}"></div>
                    <span class="habit-name">${habit.name}</span>
                </div>
                <button class="habit-delete" onclick="habitTracker.deleteHabit('${habit.id}')" aria-label="Delete habit">×</button>
            `;
            
            habitEl.addEventListener('click', (e) => {
                if (!e.target.classList.contains('habit-delete')) {
                    this.selectHabit(habit.id);
                }
            });
            
            container.appendChild(habitEl);
        });
    }

    renderCalendar() {
        const grid = document.getElementById('calendarGrid');
        const monthHeader = document.getElementById('currentMonth');
        
        const year = this.selectedMonth.getFullYear();
        const month = this.selectedMonth.getMonth();
        
        monthHeader.textContent = new Intl.DateTimeFormat('en-US', { 
            month: 'long', 
            year: 'numeric' 
        }).format(this.selectedMonth);
        
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());
        
        grid.innerHTML = '';
        
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dayEl = document.createElement('div');
            dayEl.className = 'calendar-day';
            dayEl.textContent = date.getDate();
            
            const dateStr = this.formatDate(date);
            const isCurrentMonth = date.getMonth() === month;
            const isToday = this.formatDate(new Date()) === dateStr;
            
            if (!isCurrentMonth) {
                dayEl.classList.add('other-month');
            }
            
            if (isToday) {
                dayEl.classList.add('today');
            }
            
            if (this.currentHabit) {
                const completions = this.getCompletions(this.currentHabit, dateStr);
                const habit = this.habits.find(h => h.id === this.currentHabit);
                
                if (completions > 0) {
                    dayEl.style.backgroundColor = habit.color;
                    dayEl.classList.add(`completed-${Math.min(completions, 3)}`);
                } else {
                    dayEl.classList.add('completed-0');
                }
            }
            
            dayEl.addEventListener('click', () => {
                if (this.currentHabit && isCurrentMonth) {
                    this.toggleCompletion(dateStr);
                }
            });
            
            grid.appendChild(dayEl);
        }
    }

    toggleCompletion(dateStr) {
        if (!this.currentHabit) return;
        
        if (!this.completions[this.currentHabit]) {
            this.completions[this.currentHabit] = {};
        }
        
        const current = this.completions[this.currentHabit][dateStr] || 0;
        this.completions[this.currentHabit][dateStr] = current > 0 ? 0 : 1;
        
        this.saveData();
        this.renderCalendar();
        this.updateStats();
    }

    getCompletions(habitId, dateStr) {
        return this.completions[habitId]?.[dateStr] || 0;
    }

    navigateMonth(direction) {
        this.selectedMonth.setMonth(this.selectedMonth.getMonth() + direction);
        this.renderCalendar();
    }

    updateStats() {
        if (!this.currentHabit) {
            document.getElementById('currentStreak').textContent = '0';
            document.getElementById('longestStreak').textContent = '0';
            document.getElementById('totalCompletions').textContent = '0';
            return;
        }
        
        const habitCompletions = this.completions[this.currentHabit] || {};
        const dates = Object.keys(habitCompletions)
            .filter(date => habitCompletions[date] > 0)
            .sort();
        
        const totalCompletions = dates.length;
        const currentStreak = this.calculateCurrentStreak(dates);
        const longestStreak = this.calculateLongestStreak(dates);
        
        document.getElementById('currentStreak').textContent = currentStreak;
        document.getElementById('longestStreak').textContent = longestStreak;
        document.getElementById('totalCompletions').textContent = totalCompletions;
    }

    calculateCurrentStreak(dates) {
        if (dates.length === 0) return 0;
        
        const today = this.formatDate(new Date());
        const yesterday = this.formatDate(new Date(Date.now() - 86400000));
        
        let streak = 0;
        let checkDate = dates.includes(today) ? today : yesterday;
        
        while (dates.includes(checkDate)) {
            streak++;
            const date = new Date(checkDate);
            date.setDate(date.getDate() - 1);
            checkDate = this.formatDate(date);
        }
        
        return streak;
    }

    calculateLongestStreak(dates) {
        if (dates.length === 0) return 0;
        
        let maxStreak = 1;
        let currentStreak = 1;
        
        for (let i = 1; i < dates.length; i++) {
            const prevDate = new Date(dates[i - 1]);
            const currDate = new Date(dates[i]);
            const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24);
            
            if (diffDays === 1) {
                currentStreak++;
                maxStreak = Math.max(maxStreak, currentStreak);
            } else {
                currentStreak = 1;
            }
        }
        
        return maxStreak;
    }

    formatDate(date) {
        return date.toISOString().split('T')[0];
    }

    saveData() {
        localStorage.setItem('habits', JSON.stringify(this.habits));
        localStorage.setItem('completions', JSON.stringify(this.completions));
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const toggle = document.getElementById('themeToggle');
        toggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const toggle = document.getElementById('themeToggle');
        toggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }
}

// Initialize the app
const habitTracker = new HabitTracker();