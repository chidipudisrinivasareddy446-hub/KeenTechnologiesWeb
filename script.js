function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function loadQuoteRequests() {
  try {
    const saved = localStorage.getItem('keenQuoteRequests');
    if (saved) {
      appData.quoteRequests = JSON.parse(saved);
    }
  } catch (error) {
    console.warn('Could not load saved quote requests.', error);
  }
}

function saveQuoteRequests() {
  try {
    localStorage.setItem('keenQuoteRequests', JSON.stringify(appData.quoteRequests));
  } catch (error) {
    console.warn('Could not save quote requests.', error);
  }
}

function updateContactForm() {
  const form = document.querySelector('.contact-form');
  if (!form) return;

  const errorMessage = document.getElementById('contact-form-error');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (errorMessage) errorMessage.textContent = '';

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const phone = form.phone.value.trim();
    const details = form.details.value.trim();
    const fileInput = form.projectFile;

    if (!name || !email || !details) {
      if (errorMessage) errorMessage.textContent = 'Please complete all quote request fields.';
      return;
    }

    let fileName = '';
    let fileUrl = null;
    if (fileInput && fileInput.files.length > 0) {
      const file = fileInput.files[0];
      fileName = file.name;
      fileUrl = URL.createObjectURL(file);
    }

    appData.quoteRequests.push({
      date: new Date().toISOString().slice(0, 10),
      name,
      email,
      phone,
      details,
      fileName,
      fileUrl,
      status: 'New',
    });

    saveQuoteRequests();    renderClientQuoteStatus();    alert('Quote request submitted. The Head team can accept or decline it in the dashboard.');
    form.reset();
  });
}

function handleLoginPage() {
  const form = document.querySelector('.login-form');
  if (!form) return;

  const errorMessage = document.getElementById('login-error');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const username = form.username.value.trim().toLowerCase();
    const password = form.password.value.trim();
    const role = form.role.value;
    const user = appData.users.find(
      (item) => item.username === username && item.password === password && item.role === role
    );

    if (!user) {
      errorMessage.textContent = 'Invalid credentials for the selected role. Please try again.';
      return;
    }

    if (user.role === 'head') {
      window.location.href = 'head-dashboard.html';
      return;
    }

    if (user.role === 'accountant') {
      window.location.href = 'accountant-dashboard.html';
    }
  });
}

function handleHeadOrderForm() {
  const form = document.getElementById('new-order-form');
  if (!form) return;

  const errorMessage = document.getElementById('order-form-error');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    errorMessage.textContent = '';

    const orderId = form.orderId.value.trim();
    const toolName = form.toolName.value.trim();
    const quantity = Number(form.quantity.value);
    const dueDate = form.dueDate.value;
    const cost = Number(form.cost.value);
    const fileInput = form.toolFile;
    const existingOrder = appData.orders.find((order) => order.id === orderId);

    if (!orderId || !toolName || !quantity || !dueDate || !cost) {
      errorMessage.textContent = 'Please complete all order fields.';
      return;
    }

    if (existingOrder) {
      errorMessage.textContent = 'This order ID already exists. Use a unique order ID.';
      return;
    }

    let fileName = '';
    let fileUrl = null;

    if (fileInput.files.length > 0) {
      const file = fileInput.files[0];
      fileName = file.name;
      fileUrl = URL.createObjectURL(file);
    }

    appData.orders.push({
      id: orderId,
      tool: toolName,
      quantity,
      due: dueDate,
      status: 'Pending',
      cost,
      fileName,
      fileUrl,
    });

    form.reset();
    renderHeadDashboard();
    alert('Order added successfully. You can update status from the order tracker.');
  });
}

function getOrderProgress(status) {
  switch (status) {
    case 'Pending':
      return 10;
    case 'In Production':
      return 55;
    case 'Ready for Delivery':
      return 85;
    case 'Completed':
      return 100;
    default:
      return 0;
  }
}

function getCompletedQuantity() {
  return appData.orders.reduce((total, order) => {
    return order.status === 'Completed' ? total + order.quantity : total;
  }, 0);
}

function getPendingQuantity() {
  return appData.orders.reduce((total, order) => {
    return order.status !== 'Completed' ? total + order.quantity : total;
  }, 0);
}

function renderProgressList() {
  const progressList = document.getElementById('progress-list');
  if (!progressList) return;

  progressList.innerHTML = appData.orders
    .map((order) => {
      const progressValue = getOrderProgress(order.status);
      return `
        <div class="progress-item">
          <div class="progress-meta">
            <div>
              <p class="progress-title">${order.id} — ${order.tool}</p>
              <p class="progress-amount">Status: ${order.status}</p>
            </div>
            <p class="progress-amount">${progressValue}% complete</p>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${progressValue}%"></div>
          </div>
        </div>`;
    })
    .join('');
}

function sendQuoteResponseMail(request) {
  if (!request || !request.email) return;

  const subject = encodeURIComponent(`Keen Technologies quote request ${request.status}`);
  const body = encodeURIComponent(
    `Hello ${request.name},\n\n` +
    `Your quote inquiry from ${request.date} has been ${request.status.toLowerCase()}.\n\n` +
    `Project details:\n${request.details}\n\n` +
    `If you have questions, we will contact you at ${request.phone || 'your provided number'}.\n\n` +
    `Thank you,\nKeen Technologies`
  );

  window.location.href = `mailto:${request.email}?subject=${subject}&body=${body}`;
}

function renderQuoteRequests() {
  const quoteTable = document.getElementById('quote-requests-table');
  if (!quoteTable) return;

  quoteTable.innerHTML = appData.quoteRequests
    .map((request, index) => {
      const fileCell = request.fileUrl
        ? `<a class="table-action" href="${request.fileUrl}" target="_blank">${request.fileName}</a>`
        : request.fileName
        ? `<span>${request.fileName}</span>`
        : '<span>No file</span>';

      const actionCell = request.status === 'New'
        ? `<button class="button button-secondary button-small quote-action" data-action="accept" data-index="${index}">Accept</button>
           <button class="button button-secondary button-small quote-action" data-action="decline" data-index="${index}">Decline</button>`
        : `<span>${request.status}</span>`;

      return `
        <tr>
          <td>${request.date}</td>
          <td>${request.name}</td>
          <td>${request.email}</td>
          <td>${request.phone || 'N/A'}</td>
          <td>${request.details}</td>
          <td>${fileCell}</td>
          <td>${request.status}</td>
          <td>${actionCell}</td>
        </tr>`;
    })
    .join('');

  quoteTable.querySelectorAll('.quote-action').forEach((button) => {
    button.addEventListener('click', function () {
      const action = button.dataset.action;
      const index = Number(button.dataset.index);
      const request = appData.quoteRequests[index];
      if (!request) return;

      if (action === 'accept') {
        request.status = 'Accepted';
      } else if (action === 'decline') {
        request.status = 'Declined';
      }

      saveQuoteRequests();
      renderQuoteRequests();
      renderClientQuoteStatus();
      sendQuoteResponseMail(request);
    });
  });
}

function renderClientQuoteStatus() {
  const statusList = document.getElementById('quote-status-list');
  if (!statusList) return;

  if (!appData.quoteRequests || appData.quoteRequests.length === 0) {
    statusList.innerHTML = '<p class="form-help">No quote inquiries found yet. Submit one to track status.</p>';
    return;
  }

  statusList.innerHTML = `
    <div class="table-container">
      <table class="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Name</th>
            <th>Email</th>
            <th>Contact</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${appData.quoteRequests
            .map(
              (request) => `
            <tr>
              <td>${request.date}</td>
              <td>${request.name}</td>
              <td>${request.email}</td>
              <td>${request.phone || 'N/A'}</td>
              <td>${request.status}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`;
}

function renderHeadDashboard() {
  const summaryOrders = document.getElementById('summary-orders');
  const summaryPending = document.getElementById('summary-pending');
  const summaryCompleted = document.getElementById('summary-completed');
  const orderTable = document.getElementById('orders-table');
  const invoiceTable = document.getElementById('invoice-table');

  if (!summaryOrders || !orderTable || !summaryPending || !summaryCompleted) return;

  const totalOrders = appData.orders.length;
  const pendingTools = getPendingQuantity();
  const completedTools = getCompletedQuantity();
  summaryOrders.textContent = totalOrders;
  summaryPending.textContent = pendingTools;
  summaryCompleted.textContent = completedTools;

  orderTable.innerHTML = '';
  appData.orders.forEach((order) => {
    const row = document.createElement('tr');
    const fileCell = order.fileUrl
      ? `<a class="table-action" href="${order.fileUrl}" target="_blank">${order.fileName}</a>`
      : order.fileName
      ? `<span>${order.fileName}</span>`
      : '<span class="form-error">No file</span>';

    const progressValue = getOrderProgress(order.status);
    const progressCell = `
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${progressValue}%"></div>
      </div>
      <span>${progressValue}%</span>`;

    row.innerHTML = `
      <td>${order.id}</td>
      <td>${order.tool}</td>
      <td>${order.quantity}</td>
      <td>${order.due}</td>
      <td>
        <select class="order-status-select" data-id="${order.id}">
          <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="In Production" ${order.status === 'In Production' ? 'selected' : ''}>In Production</option>
          <option value="Ready for Delivery" ${order.status === 'Ready for Delivery' ? 'selected' : ''}>Ready for Delivery</option>
          <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>
      </td>
      <td>${progressCell}</td>
      <td>${fileCell}</td>
      <td>${formatCurrency(order.cost)}</td>
      <td><button class="button button-secondary button-small remove-order" data-id="${order.id}">Remove</button></td>
    `;

    orderTable.appendChild(row);
  });

  const invoiceRows = appData.invoices
    .map(
      (invoice) => `
      <tr>
        <td>${invoice.date}</td>
        <td>${invoice.supplier}</td>
        <td>${invoice.description}</td>
        <td>${formatCurrency(invoice.amount)}</td>
        <td>${invoice.status}</td>
      </tr>`
    )
    .join('');

  if (invoiceTable) {
    invoiceTable.innerHTML = invoiceRows;
  }

  renderProgressList();
  renderQuoteRequests();

  document.querySelectorAll('.order-status-select').forEach((select) => {
    select.addEventListener('change', function (event) {
      const id = event.target.dataset.id;
      const order = appData.orders.find((item) => item.id === id);
      if (order) {
        order.status = event.target.value;
        renderHeadDashboard();
      }
    });
  });

  document.querySelectorAll('.remove-order').forEach((button) => {
    button.addEventListener('click', function () {
      const id = button.dataset.id;
      const index = appData.orders.findIndex((item) => item.id === id);
      if (index !== -1) {
        if (confirm(`Remove order ${id}?`)) {
          appData.orders.splice(index, 1);
          renderHeadDashboard();
        }
      }
    });
  });
}

function getFinanceKey(category) {
  switch (category) {
    case 'Materials':
      return 'materialCost';
    case 'Labor':
      return 'laborCost';
    case 'Overhead':
      return 'overhead';
    default:
      return 'overhead';
  }
}

function adjustFinanceTotals(oldExpense, newExpense) {
  if (oldExpense) {
    const oldKey = getFinanceKey(oldExpense.category);
    appData.finance[oldKey] -= oldExpense.amount;
    appData.finance.cashBalance += oldExpense.amount;
  }

  if (newExpense) {
    const newKey = getFinanceKey(newExpense.category);
    appData.finance[newKey] += newExpense.amount;
    appData.finance.cashBalance -= newExpense.amount;
  }
}

function resetExpenseForm() {
  const form = document.getElementById('expense-form');
  if (!form) return;
  form.reset();
  document.getElementById('edit-index').value = '';
  document.getElementById('expense-submit').textContent = 'Save Expense';
}

function handleAccountantForm() {
  const form = document.getElementById('expense-form');
  if (!form) return;
  const errorMessage = document.getElementById('expense-form-error');
  const resetButton = document.getElementById('expense-reset');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    errorMessage.textContent = '';

    const date = form.date.value;
    const category = form.category.value;
    const description = form.description.value.trim();
    const amount = Number(form.amount.value);
    const status = form.status.value;
    const editIndex = document.getElementById('edit-index').value;

    if (!date || !category || !description || !amount) {
      errorMessage.textContent = 'Please complete all expense fields.';
      return;
    }

    const expenseData = { date, category, description, amount, status };

    if (editIndex !== '') {
      const index = Number(editIndex);
      const previous = appData.expenses[index];
      adjustFinanceTotals(previous, expenseData);
      appData.expenses[index] = expenseData;
      resetExpenseForm();
      renderAccountantDashboard();
      alert('Expense updated successfully.');
      return;
    }

    appData.expenses.push(expenseData);
    adjustFinanceTotals(null, expenseData);
    resetExpenseForm();
    renderAccountantDashboard();
    alert('New expense saved successfully.');
  });

  resetButton.addEventListener('click', function () {
    resetExpenseForm();
  });
}

function fillExpenseForm(index) {
  const expense = appData.expenses[index];
  if (!expense) return;

  const form = document.getElementById('expense-form');
  if (!form) return;

  form.date.value = expense.date;
  form.category.value = expense.category;
  form.description.value = expense.description;
  form.amount.value = expense.amount;
  form.status.value = expense.status;
  document.getElementById('edit-index').value = String(index);
  document.getElementById('expense-submit').textContent = 'Update Expense';
}

function renderAccountantDashboard() {
  const expenseTable = document.getElementById('expense-table');
  if (!expenseTable) return;

  const finance = appData.finance;
  const totalSpent = finance.materialCost + finance.laborCost + finance.overhead;

  expenseTable.innerHTML = appData.expenses
    .map(
      (item, index) => `
      <tr>
        <td>${item.date}</td>
        <td>${item.category}</td>
        <td>${item.description}</td>
        <td>${formatCurrency(item.amount)}</td>
        <td>${item.status}</td>
        <td><button type="button" class="table-action button-small" data-index="${index}">Edit</button></td>
      </tr>`
    )
    .join('');

  expenseTable.querySelectorAll('.table-action').forEach((button) => {
    button.addEventListener('click', function () {
      fillExpenseForm(Number(button.dataset.index));
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadQuoteRequests();
  updateContactForm();
  handleLoginPage();
  handleHeadOrderForm();
  handleAccountantForm();
  renderHeadDashboard();
  renderAccountantDashboard();
  renderClientQuoteStatus();
});
