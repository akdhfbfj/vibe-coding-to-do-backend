import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  set,
  onValue,
  update,
  remove,
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBYQDnPTFUjZQTVUN0pm8DW4mnqzO_DAhU",
  authDomain: "vibe-coding-to-do-backend.firebaseapp.com",
  projectId: "vibe-coding-to-do-backend",
  storageBucket: "vibe-coding-to-do-backend.firebasestorage.app",
  messagingSenderId: "563175517483",
  appId: "1:563175517483:web:c25e93bdff45e2ae79e96e",
  databaseURL: "https://vibe-coding-to-do-backend-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app, firebaseConfig.databaseURL);
const todosRef = ref(db, "todos");

const addForm = document.getElementById("addForm");
const statusMessage = document.getElementById("statusMessage");
const todoInput = document.getElementById("todoInput");
const todoList = document.getElementById("todoList");
const emptyState = document.getElementById("emptyState");
const totalCount = document.getElementById("totalCount");
const doneCount = document.getElementById("doneCount");
const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editInput = document.getElementById("editInput");
const cancelEdit = document.getElementById("cancelEdit");

let todos = [];
let editingId = null;

function showStatus(message, type = "error") {
  if (!statusMessage) return;
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  statusMessage.hidden = false;
}

function hideStatus() {
  if (statusMessage) statusMessage.hidden = true;
}

function getErrorMessage(error) {
  const code = error?.code || "";

  if (code === "PERMISSION_DENIED") {
    return "Firebase 권한이 없습니다. 콘솔 > Realtime Database > 규칙 탭에서 읽기/쓰기를 허용해 주세요.";
  }

  if (location.protocol === "file:") {
    return "file:// 로 열면 Firebase가 동작하지 않을 수 있습니다. Live Server로 http://localhost 에서 실행해 주세요.";
  }

  return error?.message || "알 수 없는 오류가 발생했습니다.";
}

if (location.protocol === "file:") {
  showStatus(
    "⚠️ 파일을 직접 열면 Firebase 연결이 안 될 수 있습니다. VS Code Live Server로 실행해 주세요."
  );
}

onValue(
  todosRef,
  (snapshot) => {
    hideStatus();
    const data = snapshot.val();

    if (!data) {
      todos = [];
    } else {
      todos = Object.entries(data)
        .map(([id, todo]) => ({ id, ...todo }))
        .sort((a, b) => b.createdAt - a.createdAt);
    }

    renderTodos();
  },
  (error) => {
    console.error("할 일 목록을 불러오지 못했습니다:", error);
    showStatus(getErrorMessage(error));
  }
);

function updateStats() {
  const total = todos.length;
  const done = todos.filter((t) => t.done).length;
  totalCount.textContent = `${total}개`;
  doneCount.textContent = `완료 ${done}개`;
  emptyState.hidden = total > 0;
}

function renderTodos() {
  todoList.innerHTML = "";

  todos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = `todo-item${todo.done ? " done" : ""}`;
    li.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.done;
    checkbox.setAttribute("aria-label", "완료 표시");

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-icon";
    editBtn.setAttribute("aria-label", "수정");
    editBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-icon delete";
    deleteBtn.setAttribute("aria-label", "삭제");
    deleteBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

    checkbox.addEventListener("change", () => toggleTodo(todo.id));
    editBtn.addEventListener("click", () => openEditModal(todo.id));
    deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

    actions.append(editBtn, deleteBtn);
    li.append(checkbox, text, actions);
    todoList.appendChild(li);
  });

  updateStats();
}

async function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  try {
    const newTodoRef = push(todosRef);
    await set(newTodoRef, {
      text: trimmed,
      done: false,
      createdAt: Date.now(),
    });
    hideStatus();
  } catch (error) {
    console.error("할 일 추가에 실패했습니다:", error);
    showStatus(`할 일 추가 실패: ${getErrorMessage(error)}`);
  }
}

async function toggleTodo(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  try {
    await update(ref(db, `todos/${id}`), { done: !todo.done });
  } catch (error) {
    console.error("완료 상태 변경에 실패했습니다:", error);
    showStatus(getErrorMessage(error));
  }
}

async function deleteTodo(id) {
  try {
    await remove(ref(db, `todos/${id}`));
  } catch (error) {
    console.error("할 일 삭제에 실패했습니다:", error);
    showStatus(getErrorMessage(error));
  }
}

function openEditModal(id) {
  const todo = todos.find((t) => t.id === id);
  if (!todo) return;

  editingId = id;
  editInput.value = todo.text;
  editModal.hidden = false;
  editInput.focus();
  editInput.select();
}

function closeEditModal() {
  editingId = null;
  editModal.hidden = true;
  editInput.value = "";
}

async function saveEdit(text) {
  const trimmed = text.trim();
  if (!trimmed || !editingId) return;

  try {
    await update(ref(db, `todos/${editingId}`), { text: trimmed });
    closeEditModal();
  } catch (error) {
    console.error("할 일 수정에 실패했습니다:", error);
    showStatus(getErrorMessage(error));
  }
}

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addTodo(todoInput.value);
  todoInput.value = "";
  todoInput.focus();
});

editForm.addEventListener("submit", (e) => {
  e.preventDefault();
  saveEdit(editInput.value);
});

cancelEdit.addEventListener("click", closeEditModal);

editModal.addEventListener("click", (e) => {
  if (e.target === editModal) closeEditModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !editModal.hidden) {
    closeEditModal();
  }
});
