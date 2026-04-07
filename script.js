// ===========================
// RunFlow - Running Planner
// ===========================

(function () {
  'use strict';

  // ---- DOM Elements ----
  const addTaskForm = document.getElementById('addTaskForm');
  const taskInput = document.getElementById('taskInput');
  const taskPriority = document.getElementById('taskPriority');
  const taskCategory = document.getElementById('taskCategory');
  const taskList = document.getElementById('taskList');
  const emptyState = document.getElementById('emptyState');
  const filterTabs = document.getElementById('filterTabs');
  const searchInput = document.getElementById('searchInput');
  const btnClearCompleted = document.getElementById('btnClearCompleted');
  const themeToggle = document.getElementById('themeToggle');
  const editModal = document.getElementById('editModal');
  const editTaskForm = document.getElementById('editTaskForm');
  const editTaskInput = document.getElementById('editTaskInput');
  const editTaskPriority = document.getElementById('editTaskPriority');
  const editTaskCategory = document.getElementById('editTaskCategory');
  const modalClose = document.getElementById('modalClose');
  const btnCancelEdit = document.getElementById('btnCancelEdit');

  // Stats
  const statTotal = document.getElementById('statTotal');
  const statActive = document.getElementById('statActive');
  const statDone = document.getElementById('statDone');
  const countAll = document.getElementById('countAll');
  const countActive = document.getElementById('countActive');
  const countCompleted = document.getElementById('countCompleted');
  const progressPercentage = document.getElementById('progressPercentage');
  const progressFill = document.getElementById('progressFill');
  const progressSection = document.getElementById('progressSection');
  const currentDateEl = document.getElementById('currentDate');

  // View Switcher
  const viewSwitcher = document.getElementById('viewSwitcher');
  const taskView = document.getElementById('taskView');
  const historyView = document.getElementById('historyView');
  const historyBadge = document.getElementById('historyBadge');

  // History
  const historyDateNav = document.getElementById('historyDateNav');
  const historyList = document.getElementById('historyList');
  const historyEmpty = document.getElementById('historyEmpty');
  const btnClearHistory = document.getElementById('btnClearHistory');
  const historyTotalCompleted = document.getElementById('historyTotalCompleted');
  const historyTotalDays = document.getElementById('historyTotalDays');
  const historyStreak = document.getElementById('historyStreak');

  // ---- State ----
  let tasks = [];
  let history = []; // { id, text, priority, category, createdAt, completedAt, completedDate }
  let currentFilter = 'all';
  let currentView = 'tasks';
  let editingTaskId = null;
  let selectedHistoryDate = 'all'; // 'all' or 'YYYY-MM-DD'

  // ---- Category Labels ----
  const categoryLabels = {
    easy_run: '🏃 Easy Run',
    tempo: '⚡ Tempo Run',
    interval: '🔥 Interval',
    long_run: '🛣️ Long Run',
    recovery: '💚 Recovery'
  };

  // ---- Initialize ----
  function init() {
    loadTasks();
    loadHistory();
    loadTheme();
    setCurrentDate();
    renderTasks();
    bindEvents();
  }

  // ---- Date Helpers ----
  function setCurrentDate() {
    const now = new Date();
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    currentDateEl.textContent = now.toLocaleDateString('id-ID', options);
  }

  function getDateKey(timestamp) {
    const d = new Date(timestamp);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDateLabel(dateKey) {
    const today = getDateKey(Date.now());
    const yesterday = getDateKey(Date.now() - 86400000);

    if (dateKey === today) return 'Hari Ini';
    if (dateKey === yesterday) return 'Kemarin';

    const [y, m, d] = dateKey.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formatShortDate(dateKey) {
    const today = getDateKey(Date.now());
    const yesterday = getDateKey(Date.now() - 86400000);

    if (dateKey === today) return 'Hari Ini';
    if (dateKey === yesterday) return 'Kemarin';

    const [y, m, d] = dateKey.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  // ---- Theme ----
  function loadTheme() {
    const theme = localStorage.getItem('runflow-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('runflow-theme', next);
  }

  // ---- Local Storage ----
  function loadTasks() {
    try {
      const stored = localStorage.getItem('runflow-tasks');
      tasks = stored ? JSON.parse(stored) : [];
    } catch {
      tasks = [];
    }
  }

  function saveTasks() {
    localStorage.setItem('runflow-tasks', JSON.stringify(tasks));
  }

  function loadHistory() {
    try {
      const stored = localStorage.getItem('runflow-history');
      history = stored ? JSON.parse(stored) : [];
    } catch {
      history = [];
    }
  }

  function saveHistory() {
    localStorage.setItem('runflow-history', JSON.stringify(history));
  }

  // ---- History Management ----
  function addToHistory(task) {
    const now = Date.now();
    history.unshift({
      id: task.id + '_' + now,
      text: task.text,
      priority: task.priority,
      category: task.category,
      createdAt: task.createdAt,
      completedAt: now,
      completedDate: getDateKey(now)
    });
    saveHistory();
    updateHistoryBadge();
  }

  function removeFromHistory(task) {
    // Remove the most recent history entry for this task text (in case of uncomplete)
    const idx = history.findIndex(h => h.text === task.text && h.completedDate === getDateKey(Date.now()));
    if (idx !== -1) {
      history.splice(idx, 1);
      saveHistory();
      updateHistoryBadge();
    }
  }

  function clearHistory() {
    if (history.length === 0) return;
    if (!confirm('Hapus semua riwayat? Tindakan ini tidak bisa dibatalkan.')) return;
    history = [];
    saveHistory();
    updateHistoryBadge();
    renderHistory();
  }

  function updateHistoryBadge() {
    const count = history.length;
    if (count > 0) {
      historyBadge.textContent = count > 99 ? '99+' : count;
      historyBadge.style.display = 'flex';
    } else {
      historyBadge.style.display = 'none';
    }
  }

  function getHistoryDates() {
    const datesSet = new Set();
    history.forEach(h => datesSet.add(h.completedDate));
    return Array.from(datesSet).sort((a, b) => b.localeCompare(a)); // newest first
  }

  function getHistoryByDate(dateKey) {
    if (dateKey === 'all') return history;
    return history.filter(h => h.completedDate === dateKey);
  }

  function calculateStreak() {
    const dates = getHistoryDates();
    if (dates.length === 0) return 0;

    let streak = 0;
    let checkDate = new Date();
    checkDate.setHours(0, 0, 0, 0);

    // If today has no completions, start from yesterday
    const todayKey = getDateKey(Date.now());
    if (!dates.includes(todayKey)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const key = getDateKey(checkDate.getTime());
      if (dates.includes(key)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }

  // ---- View Switching ----
  function switchView(view) {
    currentView = view;

    viewSwitcher.querySelectorAll('.view-tab').forEach(t => t.classList.remove('active'));
    viewSwitcher.querySelector(`[data-view="${view}"]`).classList.add('active');

    if (view === 'tasks') {
      taskView.classList.add('active');
      historyView.classList.remove('active');
    } else {
      taskView.classList.remove('active');
      historyView.classList.add('active');
      renderHistory();
    }
  }

  // ---- Generate ID ----
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  // ---- Format Time ----
  function formatTime(timestamp) {
    const now = new Date();
    const date = new Date(timestamp);
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} menit lalu`;
    if (diffHour < 24) return `${diffHour} jam lalu`;
    if (diffDay < 7) return `${diffDay} hari lalu`;

    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  }

  function formatFullTime(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  // ---- Add Task ----
  function addTask(text, priority, category) {
    const task = {
      id: generateId(),
      text: text.trim(),
      priority,
      category,
      completed: false,
      createdAt: Date.now()
    };
    tasks.unshift(task);
    saveTasks();
    renderTasks();
  }

  // ---- Toggle Task ----
  function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      if (task.completed) {
        addToHistory(task);
      } else {
        removeFromHistory(task);
      }
      saveTasks();
      renderTasks();
    }
  }

  // ---- Delete Task ----
  function deleteTask(id) {
    const el = document.querySelector(`[data-task-id="${id}"]`);
    if (el) {
      el.classList.add('removing');
      setTimeout(() => {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
      }, 300);
    } else {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      renderTasks();
    }
  }

  // ---- Edit Task ----
  function openEditModal(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;
    editTaskInput.value = task.text;
    editTaskPriority.value = task.priority;
    editTaskCategory.value = task.category;
    editModal.classList.add('active');
    setTimeout(() => editTaskInput.focus(), 200);
  }

  function closeEditModal() {
    editModal.classList.remove('active');
    editingTaskId = null;
  }

  function saveEdit(e) {
    e.preventDefault();
    if (!editingTaskId) return;

    const task = tasks.find(t => t.id === editingTaskId);
    if (task) {
      task.text = editTaskInput.value.trim();
      task.priority = editTaskPriority.value;
      task.category = editTaskCategory.value;
      saveTasks();
      renderTasks();
    }
    closeEditModal();
  }

  // ---- Clear Completed ----
  function clearCompleted() {
    const completedEls = document.querySelectorAll('.task-item.completed');
    if (completedEls.length === 0) return;

    completedEls.forEach(el => el.classList.add('removing'));
    setTimeout(() => {
      tasks = tasks.filter(t => !t.completed);
      saveTasks();
      renderTasks();
    }, 300);
  }

  // ---- Filter & Search ----
  function getFilteredTasks() {
    const search = searchInput.value.toLowerCase().trim();
    return tasks.filter(task => {
      const matchFilter =
        currentFilter === 'all' ||
        (currentFilter === 'active' && !task.completed) ||
        (currentFilter === 'completed' && task.completed);

      const matchSearch = !search || task.text.toLowerCase().includes(search);

      return matchFilter && matchSearch;
    });
  }

  // ---- Update Stats ----
  function updateStats() {
    const total = tasks.length;
    const active = tasks.filter(t => !t.completed).length;
    const done = tasks.filter(t => t.completed).length;

    animateNumber(statTotal, total);
    animateNumber(statActive, active);
    animateNumber(statDone, done);

    countAll.textContent = total;
    countActive.textContent = active;
    countCompleted.textContent = done;

    // Progress
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    progressPercentage.textContent = percent + '%';
    progressFill.style.width = percent + '%';

    // Toggle progress visibility
    progressSection.style.display = total > 0 ? 'block' : 'none';

    // Update history badge
    updateHistoryBadge();
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const duration = 300;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(current + (target - current) * eased);

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  // ---- Render Tasks ----
  function renderTasks() {
    const filtered = getFilteredTasks();
    taskList.innerHTML = '';

    if (filtered.length === 0) {
      emptyState.classList.add('visible');
      if (tasks.length === 0) {
        emptyState.querySelector('h3').textContent = 'Belum ada latihan';
        emptyState.querySelector('p').textContent = 'Tambahkan jadwal lari dan mulai berlari hari ini! 🏃‍♂️';
      } else {
        emptyState.querySelector('h3').textContent = 'Tidak ada hasil';
        emptyState.querySelector('p').textContent = 'Coba ubah filter atau kata pencarian.';
      }
    } else {
      emptyState.classList.remove('visible');

      filtered.forEach((task, index) => {
        const el = createTaskElement(task, index);
        taskList.appendChild(el);
      });
    }

    updateStats();
  }

  function createTaskElement(task, index) {
    const div = document.createElement('div');
    div.className = `task-item${task.completed ? ' completed' : ''}`;
    div.dataset.taskId = task.id;
    div.style.animationDelay = `${index * 0.04}s`;

    div.innerHTML = `
      <label class="task-checkbox">
        <input type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Toggle task completion">
        <span class="checkmark">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20,6 9,17 4,12"/>
          </svg>
        </span>
      </label>
      <div class="priority-strip ${task.priority}"></div>
      <div class="task-content">
        <span class="task-text">${escapeHtml(task.text)}</span>
        <div class="task-meta">
          <span class="task-category">${categoryLabels[task.category] || task.category}</span>
          <span class="task-time">${formatTime(task.createdAt)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-edit" title="Edit" aria-label="Edit task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button class="btn-delete" title="Hapus" aria-label="Delete task">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="3,6 5,6 21,6"/>
            <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6M8,6V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6"/>
          </svg>
        </button>
      </div>
    `;

    // Event: Toggle
    const checkbox = div.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleTask(task.id));

    // Event: Edit
    div.querySelector('.btn-edit').addEventListener('click', () => openEditModal(task.id));

    // Event: Delete
    div.querySelector('.btn-delete').addEventListener('click', () => deleteTask(task.id));

    return div;
  }

  // ---- Render History ----
  function renderHistory() {
    const dates = getHistoryDates();

    // Update history stats
    historyTotalCompleted.textContent = history.length;
    historyTotalDays.textContent = dates.length;
    historyStreak.textContent = calculateStreak();

    // Render date navigation chips
    renderHistoryDateNav(dates);

    // Get items for selected date
    const items = getHistoryByDate(selectedHistoryDate);

    historyList.innerHTML = '';

    if (items.length === 0) {
      historyEmpty.style.display = 'flex';
      historyList.style.display = 'none';
      return;
    }

    historyEmpty.style.display = 'none';
    historyList.style.display = 'flex';

    if (selectedHistoryDate === 'all') {
      // Group by date
      const grouped = {};
      items.forEach(item => {
        if (!grouped[item.completedDate]) grouped[item.completedDate] = [];
        grouped[item.completedDate].push(item);
      });

      const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
      sortedDates.forEach(dateKey => {
        const dateGroup = createHistoryDateGroup(dateKey, grouped[dateKey]);
        historyList.appendChild(dateGroup);
      });
    } else {
      // Single date - show items directly under a single header
      const dateGroup = createHistoryDateGroup(selectedHistoryDate, items);
      historyList.appendChild(dateGroup);
    }
  }

  function renderHistoryDateNav(dates) {
    historyDateNav.innerHTML = '';

    // "Semua" chip
    const allChip = document.createElement('button');
    allChip.className = `date-chip${selectedHistoryDate === 'all' ? ' active' : ''}`;
    allChip.textContent = 'Semua';
    allChip.addEventListener('click', () => {
      selectedHistoryDate = 'all';
      renderHistory();
    });
    historyDateNav.appendChild(allChip);

    // Date chips
    dates.forEach(dateKey => {
      const chip = document.createElement('button');
      chip.className = `date-chip${selectedHistoryDate === dateKey ? ' active' : ''}`;
      chip.textContent = formatShortDate(dateKey);
      chip.addEventListener('click', () => {
        selectedHistoryDate = dateKey;
        renderHistory();
      });
      historyDateNav.appendChild(chip);
    });
  }

  function createHistoryDateGroup(dateKey, items) {
    const group = document.createElement('div');
    group.className = 'history-date-group';

    const header = document.createElement('div');
    header.className = 'history-date-header';
    header.innerHTML = `
      <div class="history-date-label">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <span>${formatDateLabel(dateKey)}</span>
      </div>
      <span class="history-date-count">${items.length} latihan</span>
    `;
    group.appendChild(header);

    const list = document.createElement('div');
    list.className = 'history-items';
    items.forEach((item, idx) => {
      const el = createHistoryItem(item, idx);
      list.appendChild(el);
    });
    group.appendChild(list);

    return group;
  }

  function createHistoryItem(item, index) {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.style.animationDelay = `${index * 0.04}s`;

    div.innerHTML = `
      <div class="history-check">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20,6 9,17 4,12"/>
        </svg>
      </div>
      <div class="priority-strip ${item.priority}"></div>
      <div class="history-item-content">
        <span class="history-item-text">${escapeHtml(item.text)}</span>
        <div class="history-item-meta">
          <span class="task-category">${categoryLabels[item.category] || item.category}</span>
          <span class="history-item-time">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
            Selesai ${formatFullTime(item.completedAt)}
          </span>
        </div>
      </div>
      <button class="btn-delete-history" title="Hapus dari riwayat" aria-label="Delete history item">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    `;

    div.querySelector('.btn-delete-history').addEventListener('click', () => {
      div.classList.add('removing');
      setTimeout(() => {
        history = history.filter(h => h.id !== item.id);
        saveHistory();
        updateHistoryBadge();
        renderHistory();
      }, 300);
    });

    return div;
  }

  // ---- Escape HTML ----
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // ---- Bind Events ----
  function bindEvents() {
    // Add task
    addTaskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = taskInput.value.trim();
      if (!text) return;
      addTask(text, taskPriority.value, taskCategory.value);
      taskInput.value = '';
      taskPriority.value = 'medium';
      taskInput.focus();
    });

    // Filter tabs
    filterTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.filter-tab');
      if (!tab) return;
      filterTabs.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderTasks();
    });

    // Search
    searchInput.addEventListener('input', () => renderTasks());

    // Clear completed
    btnClearCompleted.addEventListener('click', clearCompleted);

    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);

    // View switcher
    viewSwitcher.addEventListener('click', (e) => {
      const tab = e.target.closest('.view-tab');
      if (!tab) return;
      switchView(tab.dataset.view);
    });

    // Clear history
    btnClearHistory.addEventListener('click', clearHistory);

    // Modal
    editTaskForm.addEventListener('submit', saveEdit);
    modalClose.addEventListener('click', closeEditModal);
    btnCancelEdit.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
      if (e.target === editModal) closeEditModal();
    });

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && editModal.classList.contains('active')) {
        closeEditModal();
      }
    });
  }

  // ---- Start ----
  init();
})();
