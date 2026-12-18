const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");

const tabLogin = document.getElementById("tab-login");
const tabSignup = document.getElementById("tab-signup");
const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");

const currentUserEmail = document.getElementById("current-user-email");
const logoutBtn = document.getElementById("logout-btn");

const newListForm = document.getElementById("new-list-form");
const newListInput = document.getElementById("new-list-input");
const listsContainer = document.getElementById("lists-container");

const emptyState = document.getElementById("empty-state");
const listDetail = document.getElementById("list-detail");
const activeListTitle = document.getElementById("active-list-title");
const activeListOpenCount = document.getElementById("active-list-open-count");
const renameListBtn = document.getElementById("rename-list-btn");
const deleteListBtn = document.getElementById("delete-list-btn");

const newItemForm = document.getElementById("new-item-form");
const newItemInput = document.getElementById("new-item-input");
const appError = document.getElementById("app-error");
const itemsContainer = document.getElementById("items-container");

const confirmDialog = document.getElementById("confirm-dialog");
const confirmMessage = document.getElementById("confirm-message");

let authMode = "login";
let currentUser = "";
let lists = [];
let activeListId = null;

function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove("hidden");
}

function clearError(el) {
  el.textContent = "";
  el.classList.add("hidden");
}

function setAuthMode(mode) {
  authMode = mode;
  clearError(authError);
  const isLogin = mode === "login";
  tabLogin.classList.toggle("active", isLogin);
  tabSignup.classList.toggle("active", !isLogin);
  tabLogin.setAttribute("aria-selected", String(isLogin));
  tabSignup.setAttribute("aria-selected", String(!isLogin));
  authSubmit.textContent = isLogin ? "Log In" : "Sign Up";
  authPassword.autocomplete = isLogin ? "current-password" : "new-password";
}

function setView(authenticated, email = "") {
  currentUser = authenticated ? email : "";
  currentUserEmail.textContent = currentUser;
  authView.classList.toggle("hidden", authenticated);
  appView.classList.toggle("hidden", !authenticated);
  if (!authenticated) {
    lists = [];
    activeListId = null;
    authForm.reset();
    clearError(authError);
    setAuthMode("login");
  }
}

function getActiveList() {
  return lists.find((list) => list.id === activeListId) || null;
}

function confirmDelete(message) {
  return new Promise((resolve) => {
    confirmMessage.textContent = message;
    confirmDialog.showModal();
    confirmDialog.addEventListener(
      "close",
      () => resolve(confirmDialog.returnValue === "confirm"),
      { once: true }
    );
  });
}

function renderLists() {
  listsContainer.innerHTML = "";
  for (const list of lists) {
    const li = document.createElement("li");
    li.className = "list-nav-item";
    if (list.id === activeListId) li.classList.add("active");

    const nameSpan = document.createElement("span");
    nameSpan.className = "list-nav-name";
    nameSpan.textContent = list.name;

    const openCount = list.items.filter((item) => !item.done).length;
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = String(openCount);

    li.append(nameSpan, pill);
    li.addEventListener("click", () => {
      activeListId = list.id;
      clearError(appError);
      render();
    });
    listsContainer.appendChild(li);
  }
}

function renderActiveList() {
  const activeList = getActiveList();
  if (!activeList) {
    listDetail.classList.add("hidden");
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  listDetail.classList.remove("hidden");

  activeListTitle.textContent = activeList.name;
  const openCount = activeList.items.filter((item) => !item.done).length;
  activeListOpenCount.textContent = `${openCount} open`;

  itemsContainer.innerHTML = "";
  for (const item of activeList.items) {
    const li = document.createElement("li");
    li.className = "todo-item";
    if (item.done) li.classList.add("done");

    const left = document.createElement("div");
    left.className = "todo-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => {
      item.done = checkbox.checked;
      render();
    });

    const textSpan = document.createElement("span");
    textSpan.className = "todo-text";
    textSpan.textContent = item.text;

    left.append(checkbox, textSpan);

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-secondary icon-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      const updated = prompt("Edit item:", item.text);
      if (updated === null) return;
      const trimmed = updated.trim();
      if (!trimmed) {
        showError(appError, "Item text cannot be empty.");
        return;
      }
      clearError(appError);
      item.text = trimmed;
      renderActiveList();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger icon-btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
      activeList.items = activeList.items.filter((i) => i.id !== item.id);
      render();
    });

    actions.append(editBtn, deleteBtn);
    li.append(left, actions);
    itemsContainer.appendChild(li);
  }
}

function render() {
  renderLists();
  renderActiveList();
}

tabLogin.addEventListener("click", () => setAuthMode("login"));
tabSignup.addEventListener("click", () => setAuthMode("signup"));

authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError(authError);
  const email = authEmail.value.trim();
  const password = authPassword.value;
  if (!email || !password) {
    showError(authError, "Please enter both email/username and password.");
    return;
  }
  setView(true, email);
  render();
});

logoutBtn.addEventListener("click", () => setView(false));

newListForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError(appError);
  const name = newListInput.value.trim();
  if (!name) {
    showError(appError, "Please enter a list name.");
    return;
  }
  const newList = { id: crypto.randomUUID(), name, items: [] };
  lists.push(newList);
  activeListId = newList.id;
  newListInput.value = "";
  render();
});

renameListBtn.addEventListener("click", () => {
  const activeList = getActiveList();
  if (!activeList) return;
  const updated = prompt("Rename list:", activeList.name);
  if (updated === null) return;
  const trimmed = updated.trim();
  if (!trimmed) {
    showError(appError, "List name cannot be empty.");
    return;
  }
  clearError(appError);
  activeList.name = trimmed;
  render();
});

deleteListBtn.addEventListener("click", async () => {
  const activeList = getActiveList();
  if (!activeList) return;
  const confirmed = await confirmDelete(
    `Are you sure you want to delete "${activeList.name}" and all its items?`
  );
  if (!confirmed) return;
  lists = lists.filter((list) => list.id !== activeList.id);
  activeListId = lists[0]?.id ?? null;
  clearError(appError);
  render();
});

newItemForm.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError(appError);
  const activeList = getActiveList();
  if (!activeList) return;
  const text = newItemInput.value.trim();
  if (!text) {
    showError(appError, "Please enter an item.");
    return;
  }
  activeList.items.push({ id: crypto.randomUUID(), text, done: false });
  newItemInput.value = "";
  render();
});

setView(false);


