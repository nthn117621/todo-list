/**
 * Assignment deadline manager
 * State is stored in localStorage and rendered from the current assignment list.
 */
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const deadlineInput = document.getElementById('todo-deadline');
const todoList = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const totalCountEl = document.getElementById('total-count');
const completedCountEl = document.getElementById('completed-count');

const STORAGE_KEY = 'assignment_deadline_items';
const LEGACY_STORAGE_KEY = 'simple_todolist_items';

let assignments = loadAssignmentsFromStorage();

function normalizeAssignment(item, index) {
  if (!item || typeof item !== 'object') return null;

  const title = typeof item.title === 'string'
    ? item.title
    : typeof item.text === 'string'
      ? item.text
      : '';

  if (!title.trim()) return null;

  const dueDate = typeof item.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
    ? item.dueDate
    : '';

  return {
    id: String(item.id ?? `legacy-${index}-${Date.now()}`),
    title: title.trim(),
    dueDate,
    completed: Boolean(item.completed)
  };
}

function loadAssignmentsFromStorage() {
  try {
    const savedAssignments = localStorage.getItem(STORAGE_KEY);
    if (savedAssignments !== null) {
      const parsedAssignments = JSON.parse(savedAssignments);
      return Array.isArray(parsedAssignments)
        ? parsedAssignments.map(normalizeAssignment).filter(Boolean)
        : [];
    }

    const legacyTodos = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyTodos) return [];

    const parsedTodos = JSON.parse(legacyTodos);
    if (!Array.isArray(parsedTodos)) return [];

    const migratedAssignments = parsedTodos.map(normalizeAssignment).filter(Boolean);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migratedAssignments));
    } catch (error) {
      console.error('과제 데이터를 저장하는 중 오류가 발생했습니다:', error);
    }
    return migratedAssignments;
  } catch (error) {
    console.error('저장된 과제 데이터를 불러오는 중 오류가 발생했습니다:', error);
    return [];
  }
}

function saveAssignmentsToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
  } catch (error) {
    console.error('과제 데이터를 저장하는 중 오류가 발생했습니다:', error);
  }
}

function createAssignmentId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function getTodayDateString() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function formatDeadline(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(new Date(year, month - 1, day));
}

function addAssignment(title, dueDate) {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    todoInput.classList.add('input-error');
    setTimeout(() => todoInput.classList.remove('input-error'), 400);
    todoInput.focus();
    return;
  }

  if (!dueDate) {
    deadlineInput.focus();
    deadlineInput.reportValidity();
    return;
  }

  assignments.push({
    id: createAssignmentId(),
    title: trimmedTitle,
    dueDate,
    completed: false
  });

  saveAssignmentsToStorage();
  render();
  todoInput.value = '';
  deadlineInput.value = '';
  todoInput.focus();
}

function toggleAssignment(id) {
  assignments = assignments.map((assignment) => (
    assignment.id === id
      ? { ...assignment, completed: !assignment.completed }
      : assignment
  ));
  saveAssignmentsToStorage();
  render();
}

function deleteAssignment(id) {
  assignments = assignments.filter((assignment) => assignment.id !== id);
  saveAssignmentsToStorage();
  render();
}

function render() {
  todoList.innerHTML = '';
  emptyState.classList.toggle('visible', assignments.length === 0);

  const today = getTodayDateString();
  const sortedAssignments = [...assignments].sort((first, second) => {
    const firstDate = first.dueDate || '9999-12-31';
    const secondDate = second.dueDate || '9999-12-31';
    return firstDate.localeCompare(secondDate)
      || first.title.localeCompare(second.title, 'ko');
  });

  sortedAssignments.forEach((assignment) => {
    const isOverdue = !assignment.completed && assignment.dueDate && assignment.dueDate < today;
    const isDueToday = !assignment.completed && assignment.dueDate === today;

    const listItem = document.createElement('li');
    listItem.className = `todo-item${assignment.completed ? ' completed' : ''}${isOverdue ? ' overdue' : ''}`;
    listItem.dataset.id = assignment.id;

    const contentGroup = document.createElement('div');
    contentGroup.className = 'todo-content-group';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `assignment-${assignment.id}`;
    checkbox.className = 'todo-checkbox';
    checkbox.checked = assignment.completed;
    checkbox.addEventListener('change', () => toggleAssignment(assignment.id));

    const assignmentCopy = document.createElement('div');
    assignmentCopy.className = 'assignment-copy';

    const title = document.createElement('label');
    title.className = 'todo-text';
    title.htmlFor = checkbox.id;
    title.textContent = assignment.title;

    const deadlineMeta = document.createElement('div');
    deadlineMeta.className = 'deadline-meta';

    const deadline = document.createElement(assignment.dueDate ? 'time' : 'span');
    deadline.className = `assignment-deadline${assignment.dueDate ? '' : ' no-deadline'}`;
    if (assignment.dueDate) deadline.dateTime = assignment.dueDate;
    deadline.textContent = assignment.dueDate
      ? `마감 ${formatDeadline(assignment.dueDate)}`
      : '마감일 미설정 · 기존 할 일';

    assignmentCopy.appendChild(title);
    deadlineMeta.appendChild(deadline);

    if (isOverdue) {
      const status = document.createElement('span');
      status.className = 'deadline-badge overdue-badge';
      status.textContent = '마감 지남';
      deadlineMeta.appendChild(status);
    } else if (isDueToday) {
      const status = document.createElement('span');
      status.className = 'deadline-badge today-badge';
      status.textContent = '오늘 마감';
      deadlineMeta.appendChild(status);
    }

    assignmentCopy.appendChild(deadlineMeta);
    contentGroup.appendChild(checkbox);
    contentGroup.appendChild(assignmentCopy);

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-btn';
    deleteButton.type = 'button';
    deleteButton.setAttribute('aria-label', `${assignment.title} 삭제`);
    deleteButton.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        <line x1="10" y1="11" x2="10" y2="17"></line>
        <line x1="14" y1="11" x2="14" y2="17"></line>
      </svg>
    `;
    deleteButton.addEventListener('click', () => deleteAssignment(assignment.id));

    listItem.appendChild(contentGroup);
    listItem.appendChild(deleteButton);
    todoList.appendChild(listItem);
  });

  const completedCount = assignments.filter((assignment) => assignment.completed).length;
  totalCountEl.textContent = assignments.length;
  completedCountEl.textContent = completedCount;
}

todoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addAssignment(todoInput.value, deadlineInput.value);
});

render();
