import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://gozfuymnaxbcqmmpqiwc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_eVdM2m-dIjMkLFUkaWSJeg_dgCjBf_n";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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
let currentUser = null;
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

function setView(user) {
  currentUser = user;
  currentUserEmail.textContent = user?.email ?? "";
  const authenticated = Boolean(user);
  authView.classList.toggle("hidden", authenticated);
  appView.classList.toggle("hidden", !authenticated);
  if (!authenticated) {
    lists = [];
    activeListId = null;
    clearError(appError);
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

async function loadListsAndItems() {
  clearError(appError);

  const { data: listRows, error: listError } = await supabase
    .from("List")
    .select("id, Name, User_ID")
    .order("id", { ascending: true });

  if (listError) {
    showError(appError, listError.message);
    return;
  }

  const listIds = (listRows ?? []).map((row) => row.id);
  let itemRows = [];

  if (listIds.length > 0) {
    const { data, error: itemError } = await supabase
      .from("Items")
      .select("id, text, is_done, List_Id")
      .in("List_Id", listIds)
      .order("id", { ascending: true });

    if (itemError) {
      showError(appError, itemError.message);
      return;
    }
    itemRows = data ?? [];
  }

  const itemsByList = new Map();
  for (const row of itemRows) {
    const bucket = itemsByList.get(row.List_Id) ?? [];
    bucket.push({
      id: row.id,
      text: row.text,
      done: Boolean(row.is_done),
    });
    itemsByList.set(row.List_Id, bucket);
  }

  lists = (listRows ?? []).map((row) => ({
    id: row.id,
    name: row.Name,
    items: itemsByList.get(row.id) ?? [],
  }));

  if (!lists.some((l) => l.id === activeListId)) {
    activeListId = lists[0]?.id ?? null;
  }

  render();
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
    checkbox.addEventListener("change", async () => {
      const nextDone = checkbox.checked;
      const { error } = await supabase
        .from("Items")
        .update({ Is_done: nextDone })
        .eq("id", item.id);

      if (error) {
        showError(appError, error.message);
        checkbox.checked = item.done;
        return;
      }

      clearError(appError);
      item.done = nextDone;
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
    editBtn.addEventListener("click", async () => {
      const updated = prompt("Edit item:", item.text);
      if (updated === null) return;
      const trimmed = updated.trim();
      if (!trimmed) {
        showError(appError, "Item text cannot be empty.");
        return;
      }

      const { error } = await supabase
        .from("Items")
        .update({ text: trimmed })
        .eq("id", item.id);

      if (error) {
        showError(appError, error.message);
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
    deleteBtn.addEventListener("click", async () => {
      const { error } = await supabase.from("Items").delete().eq("id", item.id);
      if (error) {
        showError(appError, error.message);
        return;
      }

      clearError(appError);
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

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError(authError);

  const email = authEmail.value.trim();
  const password = authPassword.value;
  if (!email || !password) {
    showError(authError, "Please enter both email and password.");
    return;
  }

  authSubmit.disabled = true;
  try {
    if (authMode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) showError(authError, error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        showError(authError, error.message);
      } else if (!data.session) {
        showError(authError, "Check your email to confirm your account, then log in.");
      }
    }
  } finally {
    authSubmit.disabled = false;
  }
});

logoutBtn.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showError(appError, error.message);
});

newListForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError(appError);
  if (!currentUser) return;

  const name = newListInput.value.trim();
  if (!name) {
    showError(appError, "Please enter a list name.");
    return;
  }

  const { data, error } = await supabase
    .from("List")
    .insert({ Name: name, User_ID: currentUser.id })
    .select("id, Name, User_ID")
    .single();

  if (error) {
    showError(appError, error.message);
    return;
  }

  lists.push({ id: data.id, Name: data.Name, items: [] });
  activeListId = data.id;
  newListInput.value = "";
  render();
});

renameListBtn.addEventListener("click", async () => {
  const activeList = getActiveList();
  if (!activeList) return;
  const updated = prompt("Rename list:", activeList.Name);
  if (updated === null) return;
  const trimmed = updated.trim();
  if (!trimmed) {
    showError(appError, "List name cannot be empty.");
    return;
  }

  const { error } = await supabase
    .from("List")
    .update({ Name: trimmed })
    .eq("id", activeList.id);

  if (error) {
    showError(appError, error.message);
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

  const { error } = await supabase.from("List").delete().eq("id", activeList.id);
  if (error) {
    showError(appError, error.message);
    return;
  }

  lists = lists.filter((list) => list.id !== activeList.id);
  activeListId = lists[0]?.id ?? null;
  clearError(appError);
  render();
});

newItemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError(appError);
  const activeList = getActiveList();
  if (!activeList) return;

  const text = newItemInput.value.trim();
  if (!text) {
    showError(appError, "Please enter an item.");
    return;
  }

  const { data, error } = await supabase
    .from("Items")
    .insert({ Text: text, Is_done: false, List_Id: activeList.id })
    .select("id, Text, Is_done, List_Id")
    .single();

  if (error) {
    showError(appError, error.message);
    return;
  }

  activeList.items.push({
    id: data.id,
    text: data.Text,
    done: Boolean(data.Is_done),
  });
  newItemInput.value = "";
  render();
});

supabase.auth.onAuthStateChange(async (_event, session) => {
  const user = session?.user ?? null;
  setView(user);
  if (user) {
    await loadListsAndItems();
  } else {
    render();
  }
});

const {
  data: { session },
} = await supabase.auth.getSession();
setView(session?.user ?? null);
if (session?.user) {
  await loadListsAndItems();
} else {
  render();
}