const STORAGE_KEY = "blood-pressure-records";
const PROFILE_STORAGE_KEY = "blood-pressure-profiles";
const form = document.querySelector("#record-form");
const errorMessage = document.querySelector("#form-error");
const recordsList = document.querySelector("#records-list");
const recordCount = document.querySelector("#record-count");
const profileSelect = document.querySelector("#profile-select");
const addProfileButton = document.querySelector("#add-profile-button");
const themeToggle = document.querySelector("#theme-toggle");
const profileDialog = document.querySelector("#profile-dialog");
const profileForm = document.querySelector("#profile-form");
const profileNameInput = document.querySelector("#profile-name");
const profileError = document.querySelector("#profile-error");
const cancelProfileButton = document.querySelector("#cancel-profile-button");
const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");
const numberFields = [
  { name: "systolic", label: "收縮壓" },
  { name: "diastolic", label: "舒張壓" },
  { name: "pulse", label: "脈搏" },
];

function loadRecords() {
  try {
    const savedRecords = localStorage.getItem(STORAGE_KEY);
    if (!savedRecords) return [];

    const records = JSON.parse(savedRecords);
    if (!Array.isArray(records)) {
      throw new Error("紀錄資料格式不正確。");
    }
    return records;
  } catch (error) {
    errorMessage.textContent = `無法讀取先前紀錄：${error.message}`;
    return [];
  }
}

let records = loadRecords();

function loadProfiles() {
  try {
    const savedProfiles = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!savedProfiles) return { profiles: [], currentProfileId: null };

    const data = JSON.parse(savedProfiles);
    if (
      !data ||
      !Array.isArray(data.profiles) ||
      data.profiles.some(
        (profile) =>
          !profile ||
          typeof profile.id !== "string" ||
          typeof profile.name !== "string" ||
          !["light", "dark", null].includes(profile.theme),
      )
    ) {
      throw new Error("個人檔案資料格式不正確。");
    }
    return data;
  } catch (error) {
    console.warn(error.message);
    return { profiles: [], currentProfileId: null };
  }
}

function saveProfiles() {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileState));
  } catch (error) {
    console.warn(`無法儲存個人檔案：${error.message}`);
  }
}

let profileState = loadProfiles();

function createProfileId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `profile-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getCurrentProfile() {
  return (
    profileState.profiles.find(
      (profile) => profile.id === profileState.currentProfileId,
    ) ?? profileState.profiles[0] ??
    null
  );
}

function effectiveTheme(profile) {
  return profile?.theme ?? (themeMedia.matches ? "dark" : "light");
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  themeColor?.setAttribute("content", theme === "dark" ? "#101916" : "#f5f8f6");
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "切換淺色主題" : "切換深色主題",
  );
  themeToggle.setAttribute(
    "aria-pressed",
    theme === "dark" ? "true" : "false",
  );
}

function syncCurrentTheme() {
  const profile = getCurrentProfile();
  applyTheme(effectiveTheme(profile));
}

function renderProfiles() {
  profileSelect.replaceChildren();
  if (profileState.profiles.length === 0) {
    const option = document.createElement("option");
    option.textContent = "尚未建立檔案";
    option.value = "";
    profileSelect.append(option);
    profileSelect.disabled = true;
    return;
  }

  profileSelect.disabled = false;
  profileState.profiles.forEach((profile) => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name;
    profileSelect.append(option);
  });
  profileSelect.value =
    getCurrentProfile()?.id ?? profileState.profiles[0].id;
  syncCurrentTheme();
}

function openProfileDialog() {
  profileError.textContent = "";
  profileNameInput.value = "";
  cancelProfileButton.hidden = profileState.profiles.length === 0;
  if (typeof profileDialog.showModal === "function") {
    profileDialog.showModal();
  } else {
    profileDialog.setAttribute("open", "");
  }
  window.requestAnimationFrame(() => profileNameInput.focus());
}

profileSelect.addEventListener("change", () => {
  const selectedProfile = profileState.profiles.find(
    (profile) => profile.id === profileSelect.value,
  );
  if (!selectedProfile) return;
  profileState.currentProfileId = selectedProfile.id;
  saveProfiles();
  syncCurrentTheme();
});

addProfileButton.addEventListener("click", openProfileDialog);

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = profileNameInput.value.trim();
  if (!name) {
    profileError.textContent = "請輸入個人檔案名稱。";
    profileNameInput.focus();
    return;
  }
  if (
    profileState.profiles.some(
      (profile) => profile.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    profileError.textContent = "這個名稱已經存在。";
    profileNameInput.focus();
    return;
  }

  const profile = { id: createProfileId(), name, theme: null };
  profileState.profiles.push(profile);
  profileState.currentProfileId = profile.id;
  saveProfiles();
  renderProfiles();
  profileDialog.close();
});

cancelProfileButton.addEventListener("click", () => {
  if (profileState.profiles.length > 0) profileDialog.close();
});

profileDialog.addEventListener("cancel", (event) => {
  if (profileState.profiles.length === 0) event.preventDefault();
});

themeToggle.addEventListener("click", () => {
  const profile = getCurrentProfile();
  if (!profile) {
    openProfileDialog();
    return;
  }
  const nextTheme = effectiveTheme(profile) === "dark" ? "light" : "dark";
  profile.theme = nextTheme;
  saveProfiles();
  applyTheme(nextTheme);
});

themeMedia.addEventListener("change", () => {
  const profile = getCurrentProfile();
  if (profile?.theme == null) syncCurrentTheme();
});

function formatTimestamp(timestamp) {
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(timestamp));
}

function createValue(label, value, unit) {
  const wrapper = document.createElement("div");
  wrapper.className = "record-value";

  const number = document.createElement("strong");
  number.textContent = value;
  const caption = document.createElement("span");
  caption.textContent = `${label} ${unit}`;

  wrapper.append(number, caption);
  return wrapper;
}

function renderRecords() {
  recordsList.replaceChildren();
  recordCount.textContent = `${records.length} 筆`;

  if (records.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";

    const title = document.createElement("strong");
    title.textContent = "還沒有血壓紀錄";
    const message = document.createElement("p");
    message.textContent = "新增一筆測量，紀錄就會顯示在這裡。";
    emptyState.append(title, message);
    recordsList.append(emptyState);
    return;
  }

  records.forEach((record) => {
    const card = document.createElement("article");
    card.className = "record-card";

    const topline = document.createElement("div");
    topline.className = "record-topline";
    const time = document.createElement("time");
    time.className = "record-time";
    time.dateTime = record.createdAt;
    time.textContent = formatTimestamp(record.createdAt);

    const medication = document.createElement("span");
    medication.className = "medication-tag";
    medication.textContent = record.medication;
    if (record.medication === "未服藥") {
      medication.classList.add("not-taken");
    } else if (record.medication === "無") {
      medication.classList.add("none");
    }
    topline.append(time, medication);

    const values = document.createElement("div");
    values.className = "record-values";
    values.append(
      createValue("收縮壓", record.systolic, "mmHg"),
      createValue("舒張壓", record.diastolic, "mmHg"),
      createValue("脈搏", record.pulse, "次／分"),
    );
    card.append(topline, values);

    if (record.note) {
      const note = document.createElement("p");
      note.className = "record-note";
      note.textContent = `備註：${record.note}`;
      card.append(note);
    }

    recordsList.append(card);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  errorMessage.textContent = "";

  const values = new FormData(form);
  for (const field of numberFields) {
    const value = String(values.get(field.name) ?? "").trim();
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
      errorMessage.textContent = `${field.label}請輸入正整數。`;
      form.elements.namedItem(field.name).focus();
      return;
    }
  }

  const record = {
    systolic: Number(values.get("systolic")),
    diastolic: Number(values.get("diastolic")),
    pulse: Number(values.get("pulse")),
    medication: String(values.get("medication")),
    note: String(values.get("note") ?? "").trim(),
    createdAt: new Date().toISOString(),
  };
  const updatedRecords = [record, ...records];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
  } catch (error) {
    errorMessage.textContent = `無法儲存紀錄：${error.message}`;
    return;
  }

  records = updatedRecords;
  renderRecords();
  form.reset();
  form.elements.namedItem("systolic").focus();
});

if (profileState.profiles.length === 0) {
  renderProfiles();
  openProfileDialog();
} else {
  if (
    !profileState.profiles.some(
      (profile) => profile.id === profileState.currentProfileId,
    )
  ) {
    profileState.currentProfileId = profileState.profiles[0].id;
  }
  renderProfiles();
  saveProfiles();
}

renderRecords();
