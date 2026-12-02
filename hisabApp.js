// ========================================
// HISAB - Personal Accounting App
// ========================================

// 1. انتخاب عناصر HTML

const addBtn = document.querySelector(".add-btn");
const customerList = document.querySelector(".customer-list");
const sectionHeader = document.querySelector(".section-header");
const statCards = document.querySelectorAll(".stat-card");

const mainContent = document.querySelector(".main-content");
const pageHeader = document.querySelector(".header");
const pageTitle = pageHeader?.querySelector("h1");
const pageSubtitle = pageHeader?.querySelector("p");

const statsSection = document.querySelector(".stats");
const customersSection = document.querySelector(".customers");
const navLinks = document.querySelectorAll(".sidebar nav a");

let currentView = "dashboard";

// 2. دریافت اطلاعات ذخیره شده

function loadData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

let customers = loadData("hisab_customers");
let transactions = loadData("hisab_transactions");

// 3. ذخیره اطلاعات

function saveData() {
  localStorage.setItem("hisab_customers", JSON.stringify(customers));
  localStorage.setItem("hisab_transactions", JSON.stringify(transactions));
}

// 4. ابزارهای تبدیل اعداد

function formatMoney(amount) {
  return Math.abs(Number(amount)).toLocaleString("fa-IR") + " تومان";
}

function toPersianDigits(value) {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

function normalizeDigits(value) {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}

// ========================================
// 5. توابع تاریخ شمسی
// ========================================

function getTodayJalali() {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());

  return {
    year: Number(parts.find((p) => p.type === "year").value),
    month: Number(parts.find((p) => p.type === "month").value),
    day: Number(parts.find((p) => p.type === "day").value),
  };
}

function parseJalaliDate(date) {
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(date)) {
    const [year, month, day] = date.split("/").map(Number);
    return { year, month, day };
  }

  const d = new Date(date);

  if (Number.isNaN(d.getTime())) {
    return getTodayJalali();
  }

  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(d);

  return {
    year: Number(parts.find((p) => p.type === "year").value),
    month: Number(parts.find((p) => p.type === "month").value),
    day: Number(parts.find((p) => p.type === "day").value),
  };
}

function getJalaliMonthLength(year, month) {
  const startYear = year + 621;
  let maxDay = 0;

  for (let gy = startYear; gy <= startYear + 1; gy++) {
    for (let gm = 0; gm < 12; gm++) {
      const days = new Date(gy, gm + 1, 0).getDate();

      for (let gd = 1; gd <= days; gd++) {
        const date = new Date(gy, gm, gd);

        const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
          year: "numeric",
          month: "numeric",
          day: "numeric",
        }).formatToParts(date);

        const jy = Number(parts.find((p) => p.type === "year").value);
        const jm = Number(parts.find((p) => p.type === "month").value);
        const jd = Number(parts.find((p) => p.type === "day").value);

        if (jy === year && jm === month) {
          maxDay = Math.max(maxDay, jd);
        }
      }
    }
  }

  return maxDay || (month <= 6 ? 31 : month <= 11 ? 30 : 29);
}

function isValidJalaliDate(year, month, day) {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1200 ||
    year > 1600 ||
    month < 1 ||
    month > 12
  ) {
    return false;
  }

  return day >= 1 && day <= getJalaliMonthLength(year, month);
}

function formatTransactionDate(date) {
  const d = parseJalaliDate(date);

  const year = toPersianDigits(d.year);
  const month = toPersianDigits(String(d.month).padStart(2, "0"));
  const day = toPersianDigits(String(d.day).padStart(2, "0"));

  return `${year}/${month}/${day}`;
}

// ========================================
// 6. ساخت انتخاب‌گر تاریخ شمسی
// ========================================

function setupJalaliDatePicker(form, initialDate = null) {
  const today = initialDate ? parseJalaliDate(initialDate) : getTodayJalali();

  const yearSelect = form.querySelector("#transaction-year");
  const monthSelect = form.querySelector("#transaction-month");
  const daySelect = form.querySelector("#transaction-day");

  const months = [
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند",
  ];

  for (let year = today.year - 10; year <= today.year + 2; year++) {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = toPersianDigits(year);
    yearSelect.append(option);
  }

  months.forEach((month, index) => {
    const option = document.createElement("option");
    option.value = index + 1;
    option.textContent = month;
    monthSelect.append(option);
  });

  yearSelect.value = today.year;
  monthSelect.value = today.month;

  function updateDays(selectedDay = 1) {
    const year = Number(yearSelect.value);
    const month = Number(monthSelect.value);
    const maxDay = getJalaliMonthLength(year, month);

    daySelect.innerHTML = "";

    for (let day = 1; day <= maxDay; day++) {
      const option = document.createElement("option");
      option.value = day;
      option.textContent = toPersianDigits(day);
      daySelect.append(option);
    }

    daySelect.value = Math.min(selectedDay, maxDay);
  }

  updateDays(today.day);

  yearSelect.addEventListener("change", () => updateDays(1));
  monthSelect.addEventListener("change", () => updateDays(1));
}

// ========================================
// 7. محاسبه مانده حساب و مرتب‌سازی تاریخ
// ========================================

function getBalance(customerId) {
  return transactions
    .filter((item) => item.customerId === customerId)
    .reduce((total, item) => total + Number(item.amount), 0);
}

// مقایسه تاریخ‌های شمسی
function compareJalaliDates(dateA, dateB) {
  const a = parseJalaliDate(dateA);
  const b = parseJalaliDate(dateB);

  return a.year - b.year || a.month - b.month || a.day - b.day;
}

// محاسبه مانده هر مشتری بر اساس ترتیب زمانی تراکنش‌ها
function getTransactionsWithBalances(customerId) {
  const customerTransactions = transactions
    .map((item, originalIndex) => ({
      ...item,
      originalIndex,
    }))
    .filter((item) => item.customerId === customerId)
    .sort((a, b) => {
      return (
        compareJalaliDates(a.date, b.date) || a.originalIndex - b.originalIndex
      );
    });

  let runningBalance = 0;

  return customerTransactions.map((item) => {
    runningBalance += Number(item.amount);

    return {
      ...item,
      runningBalance,
    };
  });
}

// نمایش واضح مانده بعد از هر تراکنش
function getRunningBalanceText(balance) {
  if (balance > 0) {
    return `مانده پس از این تراکنش: ${formatMoney(balance)} (مشتری به شما بدهکار است)`;
  }

  if (balance < 0) {
    return `مانده پس از این تراکنش: ${formatMoney(balance)} (شما به مشتری بدهکار هستید)`;
  }

  return "مانده پس از این تراکنش: ۰ تومان (حساب تسویه است)";
}

// ========================================
// 8. بروزرسانی داشبورد
// ========================================

function updateDashboard() {
  let totalReceivable = 0;
  let totalPayable = 0;

  customers.forEach((customer) => {
    const balance = getBalance(customer.id);

    if (balance > 0) {
      totalReceivable += balance;
    } else if (balance < 0) {
      totalPayable += Math.abs(balance);
    }
  });

  if (statCards.length >= 4) {
    statCards[0].querySelector("h2").textContent =
      totalReceivable.toLocaleString("fa-IR");

    statCards[1].querySelector("h2").textContent =
      totalPayable.toLocaleString("fa-IR");

    statCards[2].querySelector("h2").textContent = toPersianDigits(
      customers.length,
    );

    statCards[3].querySelector("h2").textContent = toPersianDigits(
      transactions.length,
    );
  }
}

// ========================================
// 9. نمایش مشتریان
// ========================================

function displayCustomers() {
  if (!customerList) return;

  customerList.innerHTML = "";

  if (customers.length === 0) {
    customerList.textContent = "هنوز مشتری‌ای اضافه نشده است.";
    updateDashboard();
    return;
  }

  const list =
    currentView === "dashboard"
      ? [...customers].reverse().slice(0, 6)
      : customers;

  list.forEach((customer) => {
    const balance = getBalance(customer.id);

    const card = document.createElement("div");
    card.className = "customer-item";

    const name = document.createElement("h3");
    name.textContent = customer.name;

    const phone = document.createElement("p");
    phone.textContent = customer.phone || "شماره تلفن ثبت نشده";

    const balanceText = document.createElement("p");

    if (balance > 0) {
      balanceText.textContent =
        "این شخص به شما بدهکار است: " + formatMoney(balance);
      balanceText.style.color = "#16a34a";
    } else if (balance < 0) {
      balanceText.textContent =
        "شما به این شخص بدهکار هستید: " + formatMoney(balance);
      balanceText.style.color = "#dc2626";
    } else {
      balanceText.textContent = "حساب تسویه است";
    }

    const detailsBtn = document.createElement("button");
    detailsBtn.textContent = "مشاهده حساب";
    detailsBtn.addEventListener("click", () => {
      showCustomerDetails(customer.id);
    });

    const editBtn = document.createElement("button");
    editBtn.textContent = "ویرایش";
    editBtn.addEventListener("click", () => {
      editCustomer(customer.id);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "حذف مشتری";
    deleteBtn.addEventListener("click", () => {
      deleteCustomer(customer.id);
    });

    card.append(name, phone, balanceText, detailsBtn, editBtn, deleteBtn);

    customerList.append(card);
  });

  updateDashboard();
}

// ========================================
// 10. افزودن مشتری
// ========================================

function createCustomerForm() {
  if (!sectionHeader) return;
  if (document.querySelector("#customer-add-form")) return;

  const form = document.createElement("form");
  form.className = "customer-form";
  form.id = "customer-add-form";

  form.innerHTML = `
    <h3>افزودن مشتری جدید</h3>

    <input
      id="customer-name"
      type="text"
      placeholder="نام و نام خانوادگی"
      required
    >

    <input
      id="customer-phone"
      type="tel"
      placeholder="شماره تلفن"
    >

    <textarea
      id="customer-description"
      placeholder="توضیحات"
    ></textarea>

    <div class="form-buttons">
      <button type="submit">ثبت مشتری</button>
      <button type="button" id="cancel-btn">انصراف</button>
    </div>
  `;

  sectionHeader.after(form);

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = form.querySelector("#customer-name").value.trim();
    const phone = form.querySelector("#customer-phone").value.trim();

    const description = form
      .querySelector("#customer-description")
      .value.trim();

    if (!name) {
      alert("نام مشتری را وارد کنید.");
      return;
    }

    customers.push({
      id: Date.now(),
      name,
      phone,
      description,
      createdAt: new Date().toISOString(),
    });

    saveData();
    displayCustomers();
    form.remove();
  });

  form.querySelector("#cancel-btn").addEventListener("click", () => {
    form.remove();
  });
}

// ========================================
// 11. ویرایش مشتری
// ========================================

function editCustomer(id) {
  const customer = customers.find((item) => item.id === id);
  if (!customer) return;

  const name = prompt("نام جدید مشتری:", customer.name);
  if (name === null) return;

  if (!name.trim()) {
    alert("نام مشتری نمی‌تواند خالی باشد.");
    return;
  }

  const phone = prompt("شماره تلفن:", customer.phone || "");
  if (phone === null) return;

  customer.name = name.trim();
  customer.phone = phone.trim();

  saveData();

  if (currentView === "transactions") {
    renderTransactionsView();
  } else if (currentView === "reports") {
    renderReportsView();
  } else {
    displayCustomers();
  }
}

// ========================================
// 12. حذف مشتری
// ========================================

function deleteCustomer(id) {
  if (!confirm("آیا از حذف این مشتری و تمام تراکنش‌های او مطمئن هستید؟")) {
    return;
  }

  customers = customers.filter((item) => item.id !== id);
  transactions = transactions.filter((item) => item.customerId !== id);

  saveData();
  document.querySelector("#customer-details")?.remove();

  if (currentView === "transactions") {
    renderTransactionsView();
  } else if (currentView === "reports") {
    renderReportsView();
  } else {
    displayCustomers();
  }
}

// ========================================
// 13. فرم ثبت تراکنش
// ========================================

function createTransactionForm() {
  const form = document.createElement("form");

  form.innerHTML = `
    <h3>ثبت تراکنش جدید</h3>

    <select id="transaction-type" required>
      <option value="payment">پرداخت</option>
      <option value="receive">دریافت</option>
    </select>

    <input
      id="transaction-amount"
      type="number"
      min="1"
      step="1"
      placeholder="مبلغ به تومان"
      required
    >

    <h4>تاریخ تراکنش شمسی</h4>

    <div class="jalali-date">
      <select id="transaction-year" required></select>
      <select id="transaction-month" required></select>
      <select id="transaction-day" required></select>
    </div>

    <textarea
      id="transaction-note"
      placeholder="توضیحات: بابت چه چیزی و چگونه؟"
    ></textarea>

    <button type="submit">ثبت تراکنش</button>
  `;

  setupJalaliDatePicker(form);
  return form;
}

// ========================================
// 14. نمایش حساب مشتری
// ========================================

function showCustomerDetails(id) {
  const customer = customers.find((item) => item.id === id);
  if (!customer) return;

  // حذف حساب قبلی
  document.querySelector("#customer-details")?.remove();

  const details = document.createElement("div");
  details.id = "customer-details";
  details.className = "customer-form";

  // محاسبه مانده کل حساب
  const balance = getBalance(id);

  const title = document.createElement("h2");
  title.textContent = "حساب " + customer.name;

  const balanceElement = document.createElement("h3");

  if (balance > 0) {
    balanceElement.textContent =
      "این شخص به شما بدهکار است: " + formatMoney(balance);
  } else if (balance < 0) {
    balanceElement.textContent =
      "شما به این شخص بدهکار هستید: " + formatMoney(balance);
  } else {
    balanceElement.textContent = "حساب تسویه است";
  }

  // توضیحات مشتری
  const description = document.createElement("p");
  description.textContent = customer.description || "";

  // فرم ثبت تراکنش
  const transactionForm = createTransactionForm();

  details.append(title, balanceElement, description, transactionForm);

  // عنوان تاریخچه
  const historyTitle = document.createElement("h3");
  historyTitle.textContent = "تاریخچه تراکنش‌ها";
  details.append(historyTitle);

  // دریافت تراکنش‌ها همراه با مانده محاسبه‌شده
  const customerTransactions = getTransactionsWithBalances(id).reverse();

  // ساخت جدول
  const tableWrapper = document.createElement("div");
  tableWrapper.className = "transaction-table-wrapper";

  const table = document.createElement("table");
  table.className = "transaction-table";

  table.innerHTML = `
    <thead>
      <tr>
        <th>تاریخ</th>
        <th>نوع تراکنش</th>
        <th>مبلغ</th>
        <th>توضیحات</th>
        <th>مانده حساب</th>
        <th>عملیات</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;

  const tbody = table.querySelector("tbody");

  // اگر تراکنشی وجود نداشت
  if (customerTransactions.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.textContent = "هنوز تراکنشی ثبت نشده است.";
    cell.className = "empty-transaction";

    row.append(cell);
    tbody.append(row);
  }

  // نمایش تراکنش‌ها
  customerTransactions.forEach((item) => {
    const row = document.createElement("tr");

    // تاریخ
    const dateCell = document.createElement("td");
    dateCell.textContent = formatTransactionDate(item.date);

    // نوع تراکنش
    const typeCell = document.createElement("td");
    typeCell.textContent = item.label;

    // مبلغ تراکنش
    const amountCell = document.createElement("td");

    amountCell.textContent =
      (item.amount > 0 ? "+" : "-") + formatMoney(item.amount);

    amountCell.className =
      item.amount > 0 ? "payment-amount" : "receive-amount";

    // توضیحات
    const noteCell = document.createElement("td");
    noteCell.textContent = item.note || "بدون توضیحات";

    // مانده حساب همراه با مبلغ
    const balanceCell = document.createElement("td");

    if (item.runningBalance > 0) {
      balanceCell.textContent = `بدهکار: ${formatMoney(item.runningBalance)}`;

      balanceCell.className = "payment-amount";
    } else if (item.runningBalance < 0) {
      balanceCell.textContent = `طلبکار: ${formatMoney(item.runningBalance)}`;

      balanceCell.className = "receive-amount";
    } else {
      balanceCell.textContent = "تسویه: ۰ تومان";
      balanceCell.className = "neutral-amount";
    }

    // عملیات
    const actionsCell = document.createElement("td");
    actionsCell.className = "transaction-actions";

    // دکمه ویرایش
    const editBtn = document.createElement("button");

    editBtn.type = "button";
    editBtn.textContent = "ویرایش";
    editBtn.className = "edit-transaction-btn";

    editBtn.addEventListener("click", () => {
      editTransaction(item.id, id);
    });

    // دکمه حذف
    const deleteBtn = document.createElement("button");

    deleteBtn.type = "button";
    deleteBtn.textContent = "حذف";
    deleteBtn.className = "delete-transaction-btn";

    deleteBtn.addEventListener("click", () => {
      deleteTransaction(item.id, id);
    });

    actionsCell.append(editBtn, deleteBtn);

    // اضافه کردن ستون‌ها به ردیف
    row.append(
      dateCell,
      typeCell,
      amountCell,
      noteCell,
      balanceCell,
      actionsCell,
    );

    tbody.append(row);
  });

  // قرار دادن جدول در صفحه
  tableWrapper.append(table);
  details.append(tableWrapper);

  // دکمه بستن حساب
  const closeBtn = document.createElement("button");

  closeBtn.type = "button";
  closeBtn.textContent = "بستن حساب";

  closeBtn.addEventListener("click", () => {
    details.remove();
  });

  details.append(closeBtn);

  // محل نمایش حساب مشتری
  const insertionPoint =
    currentView === "customers" ? customersSection : customerList;

  if (insertionPoint) {
    insertionPoint.after(details);
  } else {
    mainContent.append(details);
  }

  // اسکرول نرم به حساب مشتری
  requestAnimationFrame(() => {
    details.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });

  // ثبت تراکنش جدید
  transactionForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const type = transactionForm.querySelector("#transaction-type").value;

    const amount = Number(
      transactionForm.querySelector("#transaction-amount").value,
    );

    const note = transactionForm
      .querySelector("#transaction-note")
      .value.trim();

    const year = Number(
      transactionForm.querySelector("#transaction-year").value,
    );

    const month = Number(
      transactionForm.querySelector("#transaction-month").value,
    );

    const day = Number(transactionForm.querySelector("#transaction-day").value);

    // بررسی مبلغ
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      alert("مبلغ معتبر وارد کنید.");
      return;
    }

    // بررسی تاریخ
    if (!isValidJalaliDate(year, month, day)) {
      alert("تاریخ انتخاب شده معتبر نیست.");
      return;
    }

    const selectedDate = `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;

    // ایجاد تراکنش
    transactions.push({
      id: Date.now() + Math.random(),
      customerId: id,
      label: type === "payment" ? "پرداخت" : "دریافت",
      amount: type === "payment" ? amount : -amount,
      note,
      date: selectedDate,
    });

    // ذخیره اطلاعات
    saveData();

    // بروزرسانی صفحه
    if (currentView === "transactions") {
      renderTransactionsView();
    } else {
      displayCustomers();
      showCustomerDetails(id);
    }
  });
}

// ========================================
// 15. ویرایش تراکنش
// ========================================

function editTransaction(transactionId, customerId) {
  const transaction = transactions.find((item) => item.id === transactionId);
  if (!transaction) return;

  const currentType = transaction.amount > 0 ? "1" : "2";

  const type = prompt("نوع تراکنش:\n1 - پرداخت\n2 - دریافت", currentType);

  if (type === null) return;

  if (type !== "1" && type !== "2") {
    alert("نوع تراکنش معتبر نیست.");
    return;
  }

  const amountInput = prompt("مبلغ جدید:", Math.abs(transaction.amount));

  if (amountInput === null) return;

  const amount = Number(normalizeDigits(amountInput));

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    alert("مبلغ معتبر وارد کنید.");
    return;
  }

  const oldDate = formatTransactionDate(transaction.date);

  const dateInput = prompt(
    "تاریخ شمسی جدید را به شکل سال/ماه/روز وارد کنید:",
    oldDate,
  );

  if (dateInput === null) return;

  const normalizedDate = normalizeDigits(dateInput.trim());

  const dateMatch = normalizedDate.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);

  if (!dateMatch) {
    alert("تاریخ را به شکل 1405/09/11 وارد کنید.");
    return;
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  if (!isValidJalaliDate(year, month, day)) {
    alert("تاریخ شمسی معتبر نیست.");
    return;
  }

  const note = prompt("توضیحات جدید:", transaction.note || "");

  if (note === null) return;

  transaction.label = type === "1" ? "پرداخت" : "دریافت";
  transaction.amount = type === "1" ? amount : -amount;
  transaction.note = note.trim();

  transaction.date = `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;

  saveData();

  if (currentView === "transactions") {
    renderTransactionsView();
  } else if (currentView === "reports") {
    renderReportsView();
  } else {
    displayCustomers();
    showCustomerDetails(customerId);
  }

  alert("تراکنش با موفقیت ویرایش شد.");
}

// ========================================
// 16. حذف تراکنش
// ========================================

function deleteTransaction(transactionId, customerId) {
  if (!confirm("آیا از حذف این تراکنش مطمئن هستید؟")) {
    return;
  }

  transactions = transactions.filter((item) => item.id !== transactionId);

  saveData();

  if (currentView === "transactions") {
    renderTransactionsView();
  } else if (currentView === "reports") {
    renderReportsView();
  } else {
    displayCustomers();
    showCustomerDetails(customerId);
  }
}

// ========================================
// 17. مدیریت منوی سمت راست
// ========================================

let dynamicView = document.querySelector("#dynamic-view");

if (!dynamicView && mainContent) {
  dynamicView = document.createElement("section");
  dynamicView.id = "dynamic-view";
  dynamicView.className = "customers";
  dynamicView.hidden = true;
  mainContent.append(dynamicView);
}

function setPageHeader(title, subtitle) {
  if (pageTitle) pageTitle.textContent = title;
  if (pageSubtitle) pageSubtitle.textContent = subtitle;
}

function setActiveNav(link) {
  navLinks.forEach((item) => item.classList.remove("active"));
  link?.classList.add("active");
}

function hideCustomerDetails() {
  document.querySelector("#customer-details")?.remove();
  document.querySelector("#customer-add-form")?.remove();
}

// ========================================
// 18. صفحه داشبورد
// ========================================

function showDashboard() {
  currentView = "dashboard";
  hideCustomerDetails();

  if (statsSection) statsSection.hidden = false;
  if (customersSection) customersSection.hidden = false;
  if (dynamicView) dynamicView.hidden = true;
  if (addBtn) addBtn.hidden = false;

  setPageHeader("داشبورد", "خلاصه وضعیت حساب‌های شما");

  const title = customersSection?.querySelector(".section-header h2");

  if (title) title.textContent = "آخرین مشتریان";

  displayCustomers();
}

// ========================================
// 19. صفحه مشتریان
// ========================================

function showCustomersPage() {
  currentView = "customers";
  hideCustomerDetails();

  if (statsSection) statsSection.hidden = true;
  if (customersSection) customersSection.hidden = false;
  if (dynamicView) dynamicView.hidden = true;
  if (addBtn) addBtn.hidden = false;

  setPageHeader("مشتریان", "مدیریت فهرست مشتریان و حساب‌های آن‌ها");

  const title = customersSection?.querySelector(".section-header h2");

  if (title) title.textContent = "فهرست همه مشتریان";

  displayCustomers();
}

// ========================================
// 20. صفحه تمام تراکنش‌ها
// ========================================

function renderTransactionsView() {
  currentView = "transactions";
  hideCustomerDetails();

  if (statsSection) statsSection.hidden = true;
  if (customersSection) customersSection.hidden = true;
  if (dynamicView) dynamicView.hidden = false;
  if (addBtn) addBtn.hidden = true;

  setPageHeader("تراکنش‌ها", "فهرست تمام پرداخت‌ها و دریافت‌های ثبت‌شده");

  if (!dynamicView) return;

  dynamicView.innerHTML = `
    <div class="section-header">
      <h2>همه تراکنش‌ها</h2>
      <span>${toPersianDigits(transactions.length)} تراکنش</span>
    </div>
    <div id="all-transactions-list" class="customer-list"></div>
  `;

  const list = dynamicView.querySelector("#all-transactions-list");

  if (transactions.length === 0) {
    list.textContent = "هنوز هیچ تراکنشی ثبت نشده است.";
    return;
  }

  // محاسبه مانده جداگانه برای هر مشتری
  const transactionsWithBalances = customers.flatMap((customer) =>
    getTransactionsWithBalances(customer.id),
  );

  // نمایش جدیدترین تاریخ در بالای فهرست
  transactionsWithBalances.sort((a, b) => {
    return (
      compareJalaliDates(b.date, a.date) || a.originalIndex - b.originalIndex
    );
  });

  transactionsWithBalances.forEach((item) => {
    const customer = customers.find((person) => person.id === item.customerId);

    const row = document.createElement("article");
    row.className = "customer-item";

    const customerName = document.createElement("h3");
    customerName.textContent = customer ? customer.name : "مشتری حذف‌شده";

    const type = document.createElement("p");
    type.textContent = `نوع تراکنش: ${item.label || (item.amount > 0 ? "پرداخت" : "دریافت")}`;

    const amount = document.createElement("p");
    amount.textContent = `${item.amount > 0 ? "+" : "-"}${formatMoney(item.amount)}`;

    amount.style.color = item.amount > 0 ? "#16a34a" : "#dc2626";

    const date = document.createElement("p");
    date.textContent = `تاریخ: ${formatTransactionDate(item.date)}`;

    const note = document.createElement("p");
    note.textContent = item.note || "بدون توضیحات";

    const runningBalance = document.createElement("p");
    runningBalance.textContent = getRunningBalanceText(item.runningBalance);
    runningBalance.style.fontWeight = "bold";
    runningBalance.style.color =
      item.runningBalance > 0
        ? "#16a34a"
        : item.runningBalance < 0
          ? "#dc2626"
          : "#64748b";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "ویرایش";
    editBtn.addEventListener("click", () => {
      editTransaction(item.id, item.customerId);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "حذف تراکنش";
    deleteBtn.addEventListener("click", () => {
      deleteTransaction(item.id, item.customerId);
    });

    const detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.textContent = "مشاهده حساب مشتری";
    detailsBtn.disabled = !customer;

    detailsBtn.addEventListener("click", () => {
      if (!customer) return;

      showCustomersPage();
      showCustomerDetails(customer.id);
    });

    row.append(
      customerName,
      type,
      amount,
      date,
      note,
      runningBalance,
      editBtn,
      deleteBtn,
      detailsBtn,
    );

    list.append(row);
  });
}

// ========================================
// 21. صفحه گزارش‌ها
// ========================================

function renderReportsView() {
  currentView = "reports";
  hideCustomerDetails();

  if (statsSection) statsSection.hidden = true;
  if (customersSection) customersSection.hidden = true;
  if (dynamicView) dynamicView.hidden = false;
  if (addBtn) addBtn.hidden = true;

  setPageHeader("گزارش‌ها", "گزارش خلاصه وضعیت مالی و حساب مشتریان");

  if (!dynamicView) return;

  let totalReceivable = 0;
  let totalPayable = 0;

  customers.forEach((customer) => {
    const balance = getBalance(customer.id);

    if (balance > 0) totalReceivable += balance;
    if (balance < 0) totalPayable += Math.abs(balance);
  });

  const totalPayments = transactions
    .filter((item) => Number(item.amount) > 0)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalReceived = transactions
    .filter((item) => Number(item.amount) < 0)
    .reduce((sum, item) => sum + Math.abs(Number(item.amount)), 0);

  dynamicView.innerHTML = `
    <div class="section-header">
      <h2>گزارش کلی</h2>
    </div>

    <div class="stats report-stats">
      <div class="stat-card">
        <p>مجموع طلب من</p>
        <h2>${formatMoney(totalReceivable)}</h2>
      </div>

      <div class="stat-card">
        <p>مجموع بدهی من</p>
        <h2>${formatMoney(totalPayable)}</h2>
      </div>

      <div class="stat-card">
        <p>مجموع پرداخت‌ها</p>
        <h2>${formatMoney(totalPayments)}</h2>
      </div>

      <div class="stat-card">
        <p>مجموع دریافت‌ها</p>
        <h2>${formatMoney(totalReceived)}</h2>
      </div>

      <div class="stat-card">
        <p>تعداد مشتریان</p>
        <h2>${toPersianDigits(customers.length)}</h2>
      </div>

      <div class="stat-card">
        <p>تعداد تراکنش‌ها</p>
        <h2>${toPersianDigits(transactions.length)}</h2>
      </div>
    </div>

    <div class="section-header">
      <h2>وضعیت حساب مشتریان</h2>
    </div>

    <div id="report-customer-list" class="customer-list"></div>
  `;

  const reportList = dynamicView.querySelector("#report-customer-list");

  if (customers.length === 0) {
    reportList.textContent = "برای تهیه گزارش، ابتدا مشتری اضافه کنید.";
    return;
  }

  customers.forEach((customer) => {
    const balance = getBalance(customer.id);

    const card = document.createElement("article");
    card.className = "customer-item";

    const name = document.createElement("h3");
    name.textContent = customer.name;

    const status = document.createElement("p");

    if (balance > 0) {
      status.textContent = `طلب شما: ${formatMoney(balance)}`;
      status.style.color = "#16a34a";
    } else if (balance < 0) {
      status.textContent = `بدهی شما: ${formatMoney(balance)}`;
      status.style.color = "#dc2626";
    } else {
      status.textContent = "حساب تسویه است";
    }

    const count = transactions.filter(
      (item) => item.customerId === customer.id,
    ).length;

    const countText = document.createElement("p");
    countText.textContent = `تعداد تراکنش‌ها: ${toPersianDigits(count)}`;

    card.append(name, status, countText);
    reportList.append(card);
  });
}

// ========================================
// 22. جابه‌جایی بین صفحات
// ========================================

function navigateTo(view, link) {
  setActiveNav(link);

  if (view === "dashboard") showDashboard();
  if (view === "customers") showCustomersPage();
  if (view === "transactions") renderTransactionsView();
  if (view === "reports") renderReportsView();
}

const viewNames = ["dashboard", "customers", "transactions", "reports"];

navLinks.forEach((link, index) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();

    if (!viewNames[index]) return;

    navigateTo(viewNames[index], link);
  });
});

// ========================================
// 23. دکمه افزودن مشتری
// ========================================

if (addBtn) {
  addBtn.addEventListener("click", createCustomerForm);
}

// ========================================
// 24. لینک مشاهده همه مشتریان
// ========================================

const showAllLink = document.querySelector(".customers .section-header a");

if (showAllLink) {
  showAllLink.addEventListener("click", (event) => {
    event.preventDefault();

    navigateTo("customers", navLinks[1]);
  });
}

// ========================================
// 25. اجرای اولیه برنامه
// ========================================

showDashboard();
