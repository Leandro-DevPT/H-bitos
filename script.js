const modalBackdrop = document.getElementById('modal-backdrop');
const habitModal = document.getElementById('habit-modal');
const openHabitFormButton = document.getElementById('open-habit-form');
const addHabitButton = document.getElementById('add-habit');
const closeModalButton = document.getElementById('close-modal');
const cancelHabitButton = document.getElementById('cancel-habit');
const habitForm = document.getElementById('habit-form');
const habitNameInput = document.getElementById('habit-name');
const habitGoalInput = document.getElementById('habit-goal');
const habitNotesInput = document.getElementById('habit-notes');
const habitList = document.getElementById('habit-list');
const toggleThemeButton = document.getElementById('toggle-theme');
const clearAllButton = document.getElementById('clear-all');
const prevMonthButton = document.getElementById('prev-month');
const nextMonthButton = document.getElementById('next-month');
const jumpTodayButton = document.getElementById('jump-today');
const monthTitle = document.getElementById('month-title');
const calendarGrid = document.getElementById('calendar-grid');
const currentHabitTitle = document.getElementById('current-habit-title');
const currentHabitNote = document.getElementById('current-habit-note');
const monthlyCompleted = document.getElementById('monthly-completed');
const monthlyStreak = document.getElementById('monthly-streak');
const habitCount = document.getElementById('habit-count');
const summaryTotal = document.getElementById('summary-total');
const summaryDone = document.getElementById('summary-done');
const summaryPercent = document.getElementById('summary-percent');
const summaryBestStreak = document.getElementById('summary-best-streak');
const goalTarget = document.getElementById('goal-target');
const daysRemaining = document.getElementById('days-remaining');
const progressFill = document.getElementById('progress-fill');
const progressRingLabel = document.getElementById('progress-ring-label');

const monthNames = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const weekdayShort = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const storageKey = 'habitTrackerPremium:v1';

const today = new Date();

const defaultState = {
  habits: [],
  selectedHabitId: null,
  marks: {},
  settings: {
    theme: 'dark'
  },
  view: {
    year: today.getFullYear(),
    month: today.getMonth()
  }
};

const loadState = () => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { ...defaultState };
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      ...parsed,
      settings: { ...defaultState.settings, ...(parsed.settings || {}) },
      view: { ...defaultState.view, ...(parsed.view || {}) }
    };
  } catch (error) {
    console.warn('Falha ao carregar estado do localStorage:', error);
    return { ...defaultState };
  }
};

const state = loadState();

const saveState = () => {
  localStorage.setItem(storageKey, JSON.stringify(state));
};

const pad2 = value => String(value).padStart(2, '0');
const getMonthKey = (year, month) => `${year}-${pad2(month + 1)}`;
const getDayKey = (year, month, day) => `${year}-${pad2(month + 1)}-${pad2(day)}`;
const getDateKey = date => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();

const getActiveHabit = () => state.habits.find(habit => habit.id === state.selectedHabitId) || null;
const getMonthMarks = (habitId, monthKey) => (state.marks[habitId] && state.marks[habitId][monthKey]) || {};

const createId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

const setTheme = theme => {
  document.body.classList.toggle('light-mode', theme === 'light');
  toggleThemeButton.textContent = theme === 'light' ? 'Modo escuro' : 'Modo claro';
  toggleThemeButton.setAttribute('aria-pressed', theme === 'light');
};

const openModal = () => {
  habitNameInput.value = '';
  habitGoalInput.value = 20;
  habitNotesInput.value = '';
  habitModal.classList.remove('hidden');
  modalBackdrop.classList.remove('hidden');
  document.body.classList.add('no-scroll');
  habitNameInput.focus();
};

const closeModal = () => {
  habitModal.classList.add('hidden');
  modalBackdrop.classList.add('hidden');
  document.body.classList.remove('no-scroll');
};

const normalizeDate = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const createHabitCard = habit => {
  const active = habit.id === state.selectedHabitId;
  const card = document.createElement('article');
  card.className = `habit-card ${active ? 'active' : ''}`;
  card.dataset.habitId = habit.id;

  card.innerHTML = `
    <div class="habit-card-top">
      <div>
        <h4>${habit.name}</h4>
        <p>${habit.notes || 'Sem descrição adicionada.'}</p>
      </div>
      <button class="icon-button habit-delete" type="button" aria-label="Excluir hábito ${habit.name}" data-action="delete" data-habit-id="${habit.id}">×</button>
    </div>
    <div class="habit-card-meta">
      <span>Meta: ${habit.goal} dias</span>
      <span>Criado em ${new Date(habit.createdAt).toLocaleDateString('pt-BR')}</span>
    </div>
  `;

  card.addEventListener('click', event => {
    if (event.target.closest('.habit-delete')) return;
    selectHabit(habit.id);
  });

  return card;
};

const renderHabitList = () => {
  habitList.innerHTML = '';

  if (state.habits.length === 0) {
    habitList.innerHTML = '<p class="empty-state">Nenhum hábito salvo ainda. Comece criando um agora mesmo.</p>';
    habitCount.textContent = '0';
    return;
  }

  state.habits.forEach(habit => habitList.appendChild(createHabitCard(habit)));
  habitCount.textContent = String(state.habits.length);
};

const renderMonthTitle = () => {
  monthTitle.textContent = `${monthNames[state.view.month]} ${state.view.year}`;
};

const computeStreaks = monthMarks => {
  const totalDays = getDaysInMonth(state.view.year, state.view.month);
  const currentDay = state.view.year === today.getFullYear() && state.view.month === today.getMonth()
    ? today.getDate()
    : totalDays;

  let currentStreak = 0;
  for (let day = currentDay; day >= 1; day -= 1) {
    const key = getDayKey(state.view.year, state.view.month, day);
    if (!monthMarks[key]) break;
    currentStreak += 1;
  }

  let bestStreak = 0;
  let running = 0;
  for (let day = 1; day <= totalDays; day += 1) {
    const key = getDayKey(state.view.year, state.view.month, day);
    if (monthMarks[key]) {
      running += 1;
      bestStreak = Math.max(bestStreak, running);
    } else {
      running = 0;
    }
  }

  return { currentStreak, bestStreak };
};

const renderCalendarGrid = () => {
  const activeHabit = getActiveHabit();
  calendarGrid.innerHTML = '';

  if (!activeHabit) {
    calendarGrid.innerHTML = '<div class="empty-calendar">Selecione um hábito para ver o calendário mensal.</div>';
    return;
  }

  const totalDays = getDaysInMonth(state.view.year, state.view.month);
  const monthKey = getMonthKey(state.view.year, state.view.month);
  const monthMarks = getMonthMarks(activeHabit.id, monthKey);

  const headings = weekdayShort.map(label => `<div class="calendar-heading">${label}</div>`).join('');
  calendarGrid.insertAdjacentHTML('beforeend', headings);

  const firstWeekday = new Date(state.view.year, state.view.month, 1).getDay();
  for (let placeholder = 0; placeholder < firstWeekday; placeholder += 1) {
    calendarGrid.insertAdjacentHTML('beforeend', '<div class="calendar-day empty"></div>');
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const dateKey = getDayKey(state.view.year, state.view.month, day);
    const completed = Boolean(monthMarks[dateKey]);
    const date = new Date(state.view.year, state.view.month, day);
    const label = weekdayShort[date.getDay()];

    const dayElement = document.createElement('button');
    dayElement.type = 'button';
    dayElement.className = `calendar-day ${completed ? 'completed' : ''}`;
    dayElement.dataset.day = String(day);
    dayElement.innerHTML = `
      <span class="day-number">${day}</span>
      <span class="day-label">${label}</span>
      <span class="day-status">${completed ? 'Concluído' : 'Pendente'}</span>
    `;

    calendarGrid.appendChild(dayElement);
  }
};

const renderSummary = () => {
  const activeHabit = getActiveHabit();
  if (!activeHabit) {
    summaryTotal.textContent = '0';
    summaryDone.textContent = '0';
    summaryPercent.textContent = '0%';
    summaryBestStreak.textContent = '0';
    goalTarget.textContent = '0';
    daysRemaining.textContent = '0';
    progressFill.style.width = '0%';
    progressRingLabel.textContent = '0%';
    return;
  }

  const totalDays = getDaysInMonth(state.view.year, state.view.month);
  const monthKey = getMonthKey(state.view.year, state.view.month);
  const monthMarks = getMonthMarks(activeHabit.id, monthKey);
  const completedDays = Object.keys(monthMarks).length;
  const percent = totalDays ? Math.round((completedDays / totalDays) * 100) : 0;
  const streaks = computeStreaks(monthMarks);
  const remaining = Math.max(0, activeHabit.goal - completedDays);

  summaryTotal.textContent = String(totalDays);
  summaryDone.textContent = String(completedDays);
  summaryPercent.textContent = `${percent}%`;
  summaryBestStreak.textContent = String(streaks.bestStreak);
  goalTarget.textContent = String(activeHabit.goal);
  daysRemaining.textContent = String(remaining);

  progressFill.style.width = `${percent}%`;
  progressRingLabel.textContent = `${percent}%`;
  monthlyCompleted.textContent = String(completedDays);
  monthlyStreak.textContent = String(streaks.currentStreak);
};

const renderActiveHabitDetails = () => {
  const habit = getActiveHabit();
  if (!habit) {
    currentHabitTitle.textContent = 'Sem hábito selecionado';
    currentHabitNote.textContent = 'Adicione um hábito para começar a acompanhar seu progresso mensal.';
    return;
  }

  currentHabitTitle.textContent = habit.name;
  currentHabitNote.textContent = habit.notes || 'Use o calendário para acompanhar seus avanços todos os dias.';
};

const refreshUI = () => {
  renderHabitList();
  renderMonthTitle();
  renderActiveHabitDetails();
  renderCalendarGrid();
  renderSummary();
};

const selectHabit = habitId => {
  state.selectedHabitId = habitId;
  saveState();
  refreshUI();
};

const addHabit = event => {
  event.preventDefault();
  const name = habitNameInput.value.trim();
  const goal = Number(habitGoalInput.value);
  const notes = habitNotesInput.value.trim();

  if (!name) return;

  const habit = {
    id: createId(),
    name,
    goal: Number.isNaN(goal) ? 20 : Math.max(1, Math.min(goal, 31)),
    notes,
    createdAt: new Date().toISOString()
  };

  state.habits.unshift(habit);
  state.selectedHabitId = habit.id;
  saveState();
  closeModal();
  refreshUI();
};

const deleteHabit = habitId => {
  const habit = state.habits.find(item => item.id === habitId);
  if (!habit) return;
  const shouldDelete = window.confirm(`Deseja excluir o hábito “${habit.name}” e todo o seu histórico?`);
  if (!shouldDelete) return;

  state.habits = state.habits.filter(item => item.id !== habitId);
  delete state.marks[habitId];

  if (state.selectedHabitId === habitId) {
    state.selectedHabitId = state.habits.length ? state.habits[0].id : null;
  }

  saveState();
  refreshUI();
};

const toggleDay = day => {
  const activeHabit = getActiveHabit();
  if (!activeHabit) return;

  const monthKey = getMonthKey(state.view.year, state.view.month);
  const dayKey = getDayKey(state.view.year, state.view.month, day);
  state.marks[activeHabit.id] = state.marks[activeHabit.id] || {};
  state.marks[activeHabit.id][monthKey] = state.marks[activeHabit.id][monthKey] || {};

  if (state.marks[activeHabit.id][monthKey][dayKey]) {
    delete state.marks[activeHabit.id][monthKey][dayKey];
  } else {
    state.marks[activeHabit.id][monthKey][dayKey] = true;
  }

  if (Object.keys(state.marks[activeHabit.id][monthKey]).length === 0) {
    delete state.marks[activeHabit.id][monthKey];
  }
  if (Object.keys(state.marks[activeHabit.id]).length === 0) {
    delete state.marks[activeHabit.id];
  }

  saveState();
  refreshUI();
};

const moveMonth = offset => {
  state.view.month += offset;
  if (state.view.month < 0) {
    state.view.month = 11;
    state.view.year -= 1;
  }
  if (state.view.month > 11) {
    state.view.month = 0;
    state.view.year += 1;
  }
  saveState();
  refreshUI();
};

const jumpToToday = () => {
  state.view.year = today.getFullYear();
  state.view.month = today.getMonth();
  saveState();
  refreshUI();
};

const clearAllData = () => {
  const confirmation = window.confirm('Deseja mesmo apagar todos os hábitos e todo o histórico?');
  if (!confirmation) return;
  state.habits = [];
  state.marks = {};
  state.selectedHabitId = null;
  saveState();
  refreshUI();
};

const toggleTheme = () => {
  state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
  setTheme(state.settings.theme);
  saveState();
};

habitForm.addEventListener('submit', addHabit);
openHabitFormButton.addEventListener('click', openModal);
addHabitButton.addEventListener('click', openModal);
closeModalButton.addEventListener('click', closeModal);
cancelHabitButton.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', closeModal);
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeModal();
});

toggleThemeButton.addEventListener('click', toggleTheme);
clearAllButton.addEventListener('click', clearAllData);
prevMonthButton.addEventListener('click', () => moveMonth(-1));
nextMonthButton.addEventListener('click', () => moveMonth(1));
jumpTodayButton.addEventListener('click', jumpToToday);

habitList.addEventListener('click', event => {
  const button = event.target.closest('[data-action="delete"]');
  if (!button) return;
  const habitId = button.dataset.habitId;
  deleteHabit(habitId);
});

calendarGrid.addEventListener('click', event => {
  const dayButton = event.target.closest('[data-day]');
  if (!dayButton) return;
  const day = Number(dayButton.dataset.day);
  toggleDay(day);
});

const initialize = () => {
  setTheme(state.settings.theme);
  if (state.habits.length && !state.selectedHabitId) {
    state.selectedHabitId = state.habits[0].id;
  }
  saveState();
  refreshUI();
};

initialize();
