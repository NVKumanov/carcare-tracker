const STORAGE_KEY = "carcare-tracker-v1";

let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || {
  cars: [],
  selectedCarId: null
};

const $ = (id) => document.getElementById(id);
const money = (amount) => new Intl.NumberFormat("en-IE", {
  style: "currency", currency: "EUR"
}).format(Number(amount) || 0);

const today = () => new Date().toISOString().slice(0, 10);
const currentCar = () => state.cars.find(c => c.id === state.selectedCarId);

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

function openDialog(id) {
  $(id).showModal();
}

function closeDialog(id) {
  $(id).close();
}

function render() {
  const carSelect = $("carSelect");
  carSelect.innerHTML = "";

  state.cars.forEach(car => {
    const option = document.createElement("option");
    option.value = car.id;
    option.textContent = car.name;
    option.selected = car.id === state.selectedCarId;
    carSelect.append(option);
  });

  const car = currentCar();
  $("carTitle").textContent = car ? car.name : "My garage";
  $("carMeta").textContent = car
    ? [car.make, car.model, car.year, car.mileage ? `${Number(car.mileage).toLocaleString()} km` : ""]
        .filter(Boolean).join(" · ") || "Vehicle details not added"
    : "Add your first car to get started.";

  const expenses = car ? car.expenses : [];
  const services = car ? car.services : [];

  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const month = today().slice(0, 7);
  const monthly = expenses
    .filter(item => item.date && item.date.slice(0, 7) === month)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  $("totalSpent").textContent = money(total);
  $("monthSpent").textContent = money(monthly);

  const expenseList = $("expenseList");
  expenseList.innerHTML = "";

  if (!expenses.length) {
    expenseList.innerHTML = '<p class="empty-state">No expenses yet. Add your first expense.</p>';
  } else {
    [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30)
      .forEach(item => {
        const row = document.createElement("div");
        row.className = "entry";
        const main = document.createElement("div");
        main.className = "entry-main";
        const title = document.createElement("div");
        title.className = "entry-title";
        title.textContent = item.description;
        const sub = document.createElement("div");
        sub.className = "entry-sub";
        sub.textContent = `${item.category} · ${item.date}${item.mileage ? " · " + Number(item.mileage).toLocaleString() + " km" : ""}`;
        main.append(title, sub);
        const right = document.createElement("div");
        right.className = "entry-right";
        const amount = document.createElement("div");
        amount.className = "entry-amount";
        amount.textContent = money(item.amount);
        const del = document.createElement("button");
        del.className = "delete-button";
        del.textContent = "Delete";
        del.addEventListener("click", () => deleteExpense(item.id));
        right.append(amount, del);
        row.append(main, right);
        expenseList.append(row);
      });
  }

  const serviceList = $("serviceList");
  serviceList.innerHTML = "";

  if (!services.length) {
    serviceList.innerHTML = '<p class="empty-state">No maintenance reminders yet.</p>';
  } else {
    [...services].sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
      .forEach(item => {
        const row = document.createElement("div");
        row.className = "entry";
        const main = document.createElement("div");
        main.className = "entry-main";
        const title = document.createElement("div");
        title.className = "entry-title";
        title.textContent = item.task;
        const sub = document.createElement("div");
        sub.className = "entry-sub";
        sub.textContent = [
          item.dueDate ? `Due ${item.dueDate}` : "",
          item.dueMileage ? `At ${Number(item.dueMileage).toLocaleString()} km` : "",
          item.notes || ""
        ].filter(Boolean).join(" · ") || "No due date or mileage set";
        main.append(title, sub);

        const right = document.createElement("div");
        right.className = "entry-right";
        if (item.dueDate) {
          const status = document.createElement("span");
          status.className = "status" + (item.dueDate < today() ? " overdue" : "");
          status.textContent = item.dueDate < today() ? "OVERDUE" : "SCHEDULED";
          right.append(status);
        }
        const del = document.createElement("button");
        del.className = "delete-button";
        del.textContent = "Delete";
        del.addEventListener("click", () => deleteService(item.id));
        right.append(del);
        row.append(main, right);
        serviceList.append(row);
      });
  }

  ["addExpenseBtn", "addServiceBtn"].forEach(id => {
    $(id).disabled = !car;
    $(id).style.opacity = car ? "1" : ".45";
  });
}

function deleteExpense(id) {
  const car = currentCar();
  if (!car || !confirm("Delete this expense?")) return;
  car.expenses = car.expenses.filter(item => item.id !== id);
  save();
}

function deleteService(id) {
  const car = currentCar();
  if (!car || !confirm("Delete this maintenance reminder?")) return;
  car.services = car.services.filter(item => item.id !== id);
  save();
}

$("addCarBtn").addEventListener("click", () => openDialog("carDialog"));
$("addExpenseBtn").addEventListener("click", () => openDialog("expenseDialog"));
$("addServiceBtn").addEventListener("click", () => openDialog("serviceDialog"));

$("carSelect").addEventListener("change", event => {
  state.selectedCarId = event.target.value;
  save();
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeDialog(button.dataset.close));
});

$("carForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const car = {
    id: crypto.randomUUID(),
    name: data.get("name").trim(),
    make: data.get("make").trim(),
    model: data.get("model").trim(),
    year: data.get("year"),
    mileage: data.get("mileage"),
    expenses: [],
    services: []
  };
  state.cars.push(car);
  state.selectedCarId = car.id;
  event.currentTarget.reset();
  closeDialog("carDialog");
  save();
});

$("expenseForm").addEventListener("submit", event => {
  event.preventDefault();
  const car = currentCar();
  if (!car) return;
  const data = new FormData(event.currentTarget);
  car.expenses.push({
    id: crypto.randomUUID(),
    description: data.get("description").trim(),
    amount: Number(data.get("amount")),
    category: data.get("category"),
    date: data.get("date"),
    mileage: data.get("mileage"),
    notes: data.get("notes").trim()
  });
  event.currentTarget.reset();
  $("expenseForm").elements.date.value = today();
  closeDialog("expenseDialog");
  save();
});

$("serviceForm").addEventListener("submit", event => {
  event.preventDefault();
  const car = currentCar();
  if (!car) return;
  const data = new FormData(event.currentTarget);
  car.services.push({
    id: crypto.randomUUID(),
    task: data.get("task").trim(),
    dueDate: data.get("dueDate"),
    dueMileage: data.get("dueMileage"),
    notes: data.get("notes").trim()
  });
  event.currentTarget.reset();
  closeDialog("serviceDialog");
  save();
});

$("backupBtn").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `carcare-backup-${today()}.json`;
  link.click();
  URL.revokeObjectURL(url);
});

$("expenseForm").elements.date.value = today();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(console.error);
  });
}

render();
