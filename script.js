const STORAGE_KEY = "blood-pressure-records";
const form = document.querySelector("#record-form");
const errorMessage = document.querySelector("#form-error");
const recordsList = document.querySelector("#records-list");
const recordCount = document.querySelector("#record-count");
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

renderRecords();
