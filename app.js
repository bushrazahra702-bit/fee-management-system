
const PROJECT_URL ="https://kmpnwvzxvvhyyryogpad.supabase.co/rest/v1/";
const API_KEY = "https://kmpnwvzxvvhyyryogpad.supabase.co/rest/v1/qO";

// Data state initialized from localStorage or defaults
let students = JSON.parse(localStorage.getItem('edufee_students')) || [];
let payments = JSON.parse(localStorage.getItem('edufee_payments')) || [];

// Utility: Save to local storage
function saveData() {
    localStorage.setItem('edufee_students', JSON.stringify(students));
    localStorage.setItem('edufee_payments', JSON.stringify(payments));
    updateDashboard();
}

// Generate unique ID
function generateId(prefix) {
    return prefix + Math.random().toString(36).substr(2, 5).toUpperCase();
}

// DOM Elements
const loginView = document.getElementById('login-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-btn');

const navLinks = document.querySelectorAll('.nav-links a');
const pages = document.querySelectorAll('.page');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const sidebar = document.getElementById('sidebar');

const toast = document.getElementById('toast');

// Modal Elements
const studentModal = document.getElementById('student-modal');
const addStudentBtn = document.getElementById('add-student-btn');
const closeModalBtns = document.querySelectorAll('.close-modal');
const studentForm = document.getElementById('student-form');
const modalTitle = document.getElementById('modal-title');

// Initialize App
function initApp() {
    if (localStorage.getItem('edufee_logged_in') === 'true') {
        showApp();
    }
    renderStudentsTable();
    updateDashboard();
    populateReceiptDropdown();
    renderDefaultersTable();
    renderReceiptHistoryTable();
}

// --- Navigation & View Logic ---
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    localStorage.setItem('edufee_logged_in', 'true');
    showApp();
    showToast('Logged in successfully', 'success');
});

logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('edufee_logged_in');
    appView.classList.remove('active');
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
    loginView.classList.add('active');
});

function showApp() {
    loginView.classList.remove('active');
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    appView.classList.add('active');
    updateDashboard();
}

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetPage = link.getAttribute('data-page');

        navLinks.forEach(nav => nav.classList.remove('active'));
        link.classList.add('active');

        pages.forEach(page => {
            page.classList.remove('active');
            page.classList.add('hidden');
        });
        document.getElementById(`${targetPage}-page`).classList.remove('hidden');
        document.getElementById(`${targetPage}-page`).classList.add('active');

        sidebar.classList.remove('open');

        if (targetPage === 'students') renderStudentsTable();
        if (targetPage === 'receipt') {
            populateReceiptDropdown();
            renderReceiptHistoryTable();
        }
        if (targetPage === 'reports') renderDefaultersTable();
    });
});

mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
});

function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
        toast.className = 'toast hidden';
    }, 3000);
}

// --- Dashboard Logic ---
function updateDashboard() {
    const totalStudents = students.length;
    // Calculate totals across system
    const collectedFees = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const pendingFees = students.reduce((sum, s) => sum + Number(s.remainingBalance || 0), 0);

    const currentMonth = new Date().toLocaleString('default', { month: 'long' });
    const monthlyIncome = payments.filter(p => p.month === currentMonth || p.month === 'May') // Fallback logic usually mapped appropriately
        .reduce((sum, p) => sum + Number(p.amount), 0);

    document.getElementById('stat-total-students').textContent = totalStudents;
    document.getElementById('stat-collected-fees').textContent = `₨${collectedFees}`;
    document.getElementById('stat-pending-fees').textContent = `₨${pendingFees}`;
    document.getElementById('stat-monthly-income').textContent = `₨${monthlyIncome}`;

    // Reports Stats
    document.getElementById('report-total').textContent = `₨${collectedFees}`;
    const defaulterCount = students.filter(s => (s.remainingBalance || 0) > 0).length;
    document.getElementById('report-defaulters').textContent = `${defaulterCount} Students`;

    let recentPaymentsHTML = '';
    const sortedPayments = [...payments].reverse().slice(0, 5);
    if (sortedPayments.length === 0) {
        recentPaymentsHTML = '<tr><td colspan="5" style="text-align:center;">No recent payments</td></tr>';
    } else {
        sortedPayments.forEach(p => {
            recentPaymentsHTML += `
                <tr>
                    <td>${p.studentName}</td>
                    <td>${p.class}</td>
                    <td>₨${p.amount}</td>
                    <td>${p.date}</td>
                    <td><span class="badge badge-paid">Success</span></td>
                </tr>
            `;
        });
    }
    document.getElementById('recent-payments-tbody').innerHTML = recentPaymentsHTML;
}

// --- Student Management Logic ---
const studentsTbody = document.getElementById('students-tbody');
const searchStudent = document.getElementById('search-student');
const filterStatus = document.getElementById('filter-status');

function renderStudentsTable() {
    const searchTerm = searchStudent.value.toLowerCase();
    const statusFilter = filterStatus.value;

    const filteredStudents = students.filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(searchTerm) || s.id.toLowerCase().includes(searchTerm) || s.class.toLowerCase().includes(searchTerm);

        let matchStatus = true;
        if (statusFilter === 'paid') matchStatus = s.remainingBalance <= 0;
        else if (statusFilter === 'unpaid') matchStatus = s.remainingBalance > 0;

        return matchesSearch && matchStatus;
    });

    let html = '';
    if (filteredStudents.length === 0) {
        html = '<tr><td colspan="8" style="text-align:center;">No students found</td></tr>';
    } else {
        filteredStudents.forEach(s => {
            html += `
                <tr>
                    <td><b>${s.name}</b><br><small class="text-muted">${s.id}</small></td>
                    <td>${s.phone || '-'}</td>
                    <td>${s.class}</td>
                    <td>₨${s.totalFee || 0}</td>
                    <td>₨${s.concession || 0}</td>
                    <td><b>₨${s.payableFee || 0}</b></td>
                    <td class="text-green">₨${s.paidAmount || 0}</td>
                    <td class="text-red"><b>₨${s.remainingBalance || 0}</b></td>
                    <td>
                        <button class="btn btn-secondary btn-sm" style="padding:0.25rem 0.5rem" onclick="editStudent('${s.id}')"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-danger btn-sm" style="padding:0.25rem 0.5rem" onclick="deleteStudent('${s.id}')"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });
    }
    studentsTbody.innerHTML = html;
}

searchStudent.addEventListener('input', renderStudentsTable);
filterStatus.addEventListener('change', renderStudentsTable);

addStudentBtn.addEventListener('click', () => {
    modalTitle.textContent = 'Add New Student';
    studentForm.reset();
    document.getElementById('student-id').value = '';
    studentModal.classList.add('active');
});

closeModalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        studentModal.classList.remove('active');
    });
});

studentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sId = document.getElementById('student-id').value;
    const name = document.getElementById('student-name').value;
    const phone = document.getElementById('student-phone').value;
    const sClass = document.getElementById('student-class').value;
    const totalFee = Number(document.getElementById('monthly-fee').value);
    const concession = Number(document.getElementById('concession-fee').value);

    // Auto Calculation Logic
    const payableFee = totalFee - concession;

    if (sId) {
        // Edit logic
        const studentIndex = students.findIndex(s => s.id === sId);
        if (studentIndex > -1) {
            let student = students[studentIndex];
            const oldPayable = student.payableFee;
            student.name = name;
            student.phone = phone;
            student.class = sClass;
            student.totalFee = totalFee;
            student.concession = concession;
            student.payableFee = payableFee;
            // Update balance dynamically if fee structure was edited
            student.remainingBalance = payableFee - (student.paidAmount || 0);

            students[studentIndex] = student;
            showToast('Student updated successfully');
        }
    } else {
        // Add new logic
        const newStudent = {
            id: generateId('STU'),
            name,
            phone,
            class: sClass,
            totalFee,
            concession,
            payableFee,
            paidAmount: 0,
            remainingBalance: payableFee
        };
        students.push(newStudent);
        showToast('Student added successfully');
    }

    saveData();
    renderStudentsTable();
    studentModal.classList.remove('active');
});

window.editStudent = function (id) {
    const student = students.find(s => s.id === id);
    if (student) {
        document.getElementById('student-id').value = student.id;
        document.getElementById('student-name').value = student.name;
        document.getElementById('student-phone').value = student.phone || '';
        document.getElementById('student-class').value = student.class;
        document.getElementById('monthly-fee').value = student.totalFee;
        document.getElementById('concession-fee').value = student.concession;
        modalTitle.textContent = 'Edit Student';
        studentModal.classList.add('active');
    }
}

window.deleteStudent = function (id) {
    if (confirm('Are you sure you want to delete this student?')) {
        students = students.filter(s => s.id !== id);
        showToast('Student deleted', 'error');
        saveData();
        renderStudentsTable();
    }
}

// --- Receipts Logic ---
const receiptStudent = document.getElementById('receipt-student');
const generateReceiptBtn = document.getElementById('generate-receipt-btn');
const receiptPreviewContainer = document.getElementById('receipt-preview');

// Show the payment amount group when generating receipt dynamically
const paymentAmountGroup = document.getElementById('payment-amount-group');
const paymentAmountInput = document.getElementById('payment-amount');

function populateReceiptDropdown() {
    let options = '<option value="">-- Select a student --</option>';
    students.forEach(s => {
        options += `<option value="${s.id}">${s.name} (${s.id}) - Balance: ₨${s.remainingBalance}</option>`;
    });
    receiptStudent.innerHTML = options;
}

receiptStudent.addEventListener('change', () => {
    const sId = receiptStudent.value;
    if (sId) {
        paymentAmountGroup.style.display = 'block';
        const student = students.find(s => s.id === sId);
        // Pre-fill payment with remaining balance
        paymentAmountInput.value = student.remainingBalance;
    } else {
        paymentAmountGroup.style.display = 'none';
        paymentAmountInput.value = '';
    }
});

generateReceiptBtn.addEventListener('click', () => {
    const sId = receiptStudent.value;
    if (!sId) {
        alert("Please select a student");
        return;
    }
    const paymentAmt = Number(paymentAmountInput.value);
    if (paymentAmt <= 0) {
        alert("Payment amount must be greater than 0");
        return;
    }

    const student = students.find(s => s.id === sId);
    if (paymentAmt > student.remainingBalance) {
        alert("Payment cannot be greater than remaining balance");
        return;
    }

    const month = document.getElementById('receipt-month').value;
    const method = document.getElementById('payment-method').value;
    const today = new Date().toISOString().split('T')[0];
    const recNo = generateId('INVOICE-');

    // Update Student Finances
    student.paidAmount += paymentAmt;
    student.remainingBalance = student.payableFee - student.paidAmount;

    // Fill Receipt
    document.getElementById('rec-no').textContent = recNo;
    document.getElementById('rec-date').textContent = today;
    document.getElementById('rec-id').textContent = student.id;
    document.getElementById('rec-name').textContent = student.name;
    document.getElementById('rec-class').textContent = student.class;
    document.getElementById('rec-month').textContent = month;

    document.getElementById('rec-total-fee').textContent = `₨${student.totalFee}`;
    document.getElementById('rec-concession').textContent = `₨${student.concession}`;
    document.getElementById('rec-payable').textContent = `₨${student.payableFee}`;

    document.getElementById('rec-method').textContent = method;
    document.getElementById('rec-paid').textContent = `₨${paymentAmt}`;
    document.getElementById('rec-balance').textContent = `₨${student.remainingBalance}`;

    // Record Payment
    payments.push({
        id: recNo,
        studentId: student.id,
        studentName: student.name,
        class: student.class,
        amount: paymentAmt,
        date: today,
        method,
        month,
        totalFee: student.totalFee,
        concession: student.concession,
        payableFee: student.payableFee,
        balance: student.remainingBalance
    });

    saveData();
    renderReceiptHistoryTable();
    receiptPreviewContainer.classList.remove('hidden');
    showToast('Invoice generated successfully!');

    // Attach WhatsApp Payload generator
    setupWhatsAppShare(student, recNo, month, paymentAmt, student.remainingBalance);
});

document.getElementById('print-receipt-btn').addEventListener('click', () => {
    window.print();
});

function setupWhatsAppShare(student, invoiceNo, month, paidNow, balance) {
    const btn = document.getElementById('whatsapp-receipt-btn');
    const msg = `🏫 *SMILE INT. LEARNING SCHOOL*\n📌 *Padhrar*\n==========================\n🧾 *FEE RECEIPT*\n--------------------------\n🔢 *Receipt No:* ${invoiceNo}\n📅 *Date:* ${new Date().toISOString().split('T')[0]}\n👤 *Student:* ${student.name}\n🎓 *Class:* ${student.class}\n📆 *Fee Month:* ${month}\n==========================\n💵 *FEE BREAKDOWN*\n--------------------------\n📝 *Total Fee:* ₨${student.totalFee}\n📉 *Concession:* ₨${student.concession}\n🎯 *Payable:* ₨${student.payableFee}\n==========================\n💳 *PAYMENT DETAILS*\n--------------------------\n✅ *Paid Amount:* ₨${paidNow}\n⚠️ *Remaining Balance:* ₨${balance}\n==========================\n🙏 Thank you for the payment!`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    btn.onclick = () => window.open(url, '_blank');
}

// --- Receipt History ---
function renderReceiptHistoryTable() {
    const tbody = document.getElementById('receipt-history-tbody');
    if (!tbody) return;
    let html = '';
    const sortedPayments = [...payments].reverse();
    if (sortedPayments.length === 0) {
        html = '<tr><td colspan="6" style="text-align:center;">No saved receipts</td></tr>';
    } else {
        sortedPayments.forEach(p => {
            html += `
                <tr>
                    <td><b>${p.id}</b></td>
                    <td>${p.date}</td>
                    <td>${p.studentName}</td>
                    <td>${p.month}</td>
                    <td class="text-green"><b>₨${p.amount}</b></td>
                    <td><button class="btn btn-secondary btn-sm" style="padding:0.25rem 0.5rem" onclick="viewSavedReceipt('${p.id}')"><i class="fa-solid fa-eye"></i> View</button></td>
                </tr>
            `;
        });
    }
    tbody.innerHTML = html;
}

window.viewSavedReceipt = function (receiptId) {
    const p = payments.find(x => x.id === receiptId);
    if (!p) return;

    document.getElementById('rec-no').textContent = p.id;
    document.getElementById('rec-date').textContent = p.date;
    document.getElementById('rec-id').textContent = p.studentId;
    document.getElementById('rec-name').textContent = p.studentName;
    document.getElementById('rec-class').textContent = p.class;
    document.getElementById('rec-month').textContent = p.month;

    const tFee = p.totalFee !== undefined ? p.totalFee : (students.find(s => s.id === p.studentId)?.totalFee || 0);
    const conc = p.concession !== undefined ? p.concession : (students.find(s => s.id === p.studentId)?.concession || 0);
    const payble = p.payableFee !== undefined ? p.payableFee : (students.find(s => s.id === p.studentId)?.payableFee || 0);
    const bal = p.balance !== undefined ? p.balance : (students.find(s => s.id === p.studentId)?.remainingBalance || 0);

    document.getElementById('rec-total-fee').textContent = `₨${tFee}`;
    document.getElementById('rec-concession').textContent = `₨${conc}`;
    document.getElementById('rec-payable').textContent = `₨${payble}`;
    document.getElementById('rec-method').textContent = p.method;
    document.getElementById('rec-paid').textContent = `₨${p.amount}`;
    document.getElementById('rec-balance').textContent = `₨${bal}`;

    receiptPreviewContainer.classList.remove('hidden');
    receiptPreviewContainer.scrollIntoView({ behavior: 'smooth' });

    const studentSnapshot = { name: p.studentName, class: p.class, totalFee: tFee, concession: conc, payableFee: payble };
    setupWhatsAppShare(studentSnapshot, p.id, p.month, p.amount, bal);
}

// --- Reports Logic ---
function renderDefaultersTable() {
    const defaulters = students.filter(s => (s.remainingBalance || 0) > 0);
    const tbody = document.getElementById('defaulters-tbody');
    let html = '';
    if (defaulters.length === 0) {
        html = '<tr><td colspan="4" style="text-align:center;">No unpaid fees! Excellent!</td></tr>';
    } else {
        defaulters.forEach(d => {
            html += `
                <tr>
                    <td><b>${d.name}</b> (${d.id})</td>
                    <td>${d.class}</td>
                    <td class="text-red"><b>₨${d.remainingBalance}</b></td>
                    <td><button class="btn btn-primary btn-sm" style="padding:0.25rem 0.5rem" onclick="goToReceipt('${d.id}')">Collect Fee</button></td>
                </tr>
            `;
        });
    }
    tbody.innerHTML = html;
}

window.goToReceipt = function (studentId) {
    navLinks.forEach(nav => nav.classList.remove('active'));
    document.querySelector('[data-page="receipt"]').classList.add('active');

    pages.forEach(page => {
        page.classList.remove('active');
        page.classList.add('hidden');
    });
    document.getElementById('receipt-page').classList.remove('hidden');
    document.getElementById('receipt-page').classList.add('active');

    populateReceiptDropdown();
    receiptStudent.value = studentId;

    // Trigger change event to load properties
    const event = new Event('change');
    receiptStudent.dispatchEvent(event);
}

// Run Initialization
initApp();
