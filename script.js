
// Room Types Configuration
const roomTypes = [
    {
        id: 'singleAC',
        name: 'Single Room AC',
        type: 'ac',
        badge: 'badge-ac',
        basePrice: 450,
        capacity: 1,
        features: ['Air Conditioned', 'Attached Bathroom', 'TV', 'WiFi'],
        icon: 'bed-single'
    },
    {
        id: 'singleNonAC',
        name: 'Single Room Non-AC',
        type: 'non-ac',
        badge: 'badge-non-ac',
        basePrice: 250,
        capacity: 1,
        features: ['Ceiling Fan', 'Attached Bathroom'],
        icon: 'bed-single'
    },
    {
        id: 'doubleAC',
        name: 'Double Room AC',
        type: 'ac',
        badge: 'badge-ac',
        basePrice: 750,
        capacity: 2,
        features: ['Air Conditioned', 'Attached Bathroom', 'TV', 'WiFi', 'Double Bed'],
        icon: 'bed-double'
    },
    {
        id: 'doubleNonAC',
        name: 'Double Room Non-AC',
        type: 'non-ac',
        badge: 'badge-non-ac',
        basePrice: 400,
        capacity: 2,
        features: ['Ceiling Fan', 'Attached Bathroom', 'Double Bed'],
        icon: 'bed-double'
    },
    {
        id: 'family',
        name: 'Family Room',
        type: 'family',
        badge: 'badge-family',
        basePrice: 1200,
        capacity: 4,
        features: ['Air Conditioned', 'Attached Bathroom', 'TV', 'WiFi', '2 Double Beds'],
        icon: 'home'
    },
    {
        id: 'dormitory',
        name: 'Dormitory Bed',
        type: 'dorm',
        badge: 'badge-dorm',
        basePrice: 150,
        capacity: 1,
        features: ['Shared Bathroom', 'Locker', 'Fan'],
        icon: 'bed'
    }
];

// Duration Multipliers
const durationMultipliers = {
    3: 1,
    6: 1.8,
    12: 3,
    24: 5
};

// Application State
let appState = {
    isLoggedIn: false,
    isAdmin: false,
    user: null,
    selectedRoom: null,
    selectedDuration: 3,
    checkInDate: null,
    checkInTime: null,
    paymentMethod: 'upi',
    roomAvailability: {},
    bookings: [],
    currentBooking: null
};

// Default Room Availability
const defaultAvailability = {
    singleAC: 6,
    singleNonAC: 4,
    doubleAC: 6,
    doubleNonAC: 4,
    family: 5,
    dormitory: 24
};


// INITIALIZATION


function initializeApp() {
    loadState();

    if (Object.keys(appState.roomAvailability).length === 0) {
        appState.roomAvailability = { ...defaultAvailability };
        saveState();
    }

    // check-in
    const dateInput = document.getElementById('checkInDate');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
        dateInput.value = today;
    }

    renderRoomCards();
    updateAvailabilityStats();
    checkLoginStatus();
    initRevenueChart();
    startCountdownTimer();
    updateAdminDashboard();
}

function loadState() {
    try {
        const savedState = localStorage.getItem('railrest_state');
        if (savedState) {
            const parsed = JSON.parse(savedState);
            appState.roomAvailability = parsed.roomAvailability || { ...defaultAvailability };
            appState.bookings = parsed.bookings || [];
            appState.isLoggedIn = parsed.isLoggedIn || false;
            appState.isAdmin = parsed.isAdmin || false;
            appState.user = parsed.user || null;
        }
    } catch (e) {
        console.error('Error loading state:', e);
    }
}

function saveState() {
    try {
        localStorage.setItem('railrest_state', JSON.stringify({
            roomAvailability: appState.roomAvailability,
            bookings: appState.bookings,
            isLoggedIn: appState.isLoggedIn,
            isAdmin: appState.isAdmin,
            user: appState.user
        }));
    } catch (e) {
        console.error('Error saving state:', e);
    }
}

// NAVIGATION

function navigateTo(page) {
    // Security checks
    if (page === 'booking' && !appState.isLoggedIn) {
        showToast('Please login with PNR to access booking', 'warning');
        page = 'login';
    }

    if (page === 'admin' && !appState.isAdmin) {
        showToast('Admin access required', 'error');
        page = 'login';
    }

    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    // Show target page
    const targetPage = document.getElementById(page + 'Page');
    if (targetPage) {
        targetPage.classList.add('active');
    }

    // Update user menu
    const userMenu = document.getElementById('userMenu');
    if (userMenu) {
        if (appState.isLoggedIn) {
            userMenu.classList.remove('hidden');
            const userName = document.getElementById('userName');
            if (userName) {
                userName.textContent = appState.user ? `PNR: ${appState.user.pnr}` : 'User';
            }
        } else {
            userMenu.classList.add('hidden');
        }
    }
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) {
        dropdown.classList.remove('active');
    }
}

function checkLoginStatus() {
    if (appState.isLoggedIn && appState.user) {
        if (appState.isAdmin) {
            navigateTo('admin');
        } else {
            navigateTo('booking');
            updateBookingPageWithUserData();
        }
    } else {
        navigateTo('login');
    }
}
// LOGIN HANDLING
function handleLogin(event) {
    event.preventDefault();

    const pnrInput = document.getElementById('pnrInput');
    const pnr = pnrInput ? pnrInput.value.trim() : '';

    if (!pnr || pnr.length !== 10 || !/^\d+$/.test(pnr)) {
        showToast('Please enter a valid 10-digit PNR number', 'error');
        return;
    }

    //PNR verification
    showLoading(true);

    setTimeout(() => {
        // successful verification
        appState.isLoggedIn = true;
        appState.isAdmin = false;
        appState.user = {
            pnr: pnr,
            train: generateRandomTrain(),
            route: generateRandomRoute()
        };

        saveState();
        showLoading(false);
        showToast('PNR verified successfully!', 'success');

        navigateTo('booking');
        updateBookingPageWithUserData();
    }, 1500);
}

function generateRandomTrain() {
    const trains = [
        'MADURAI Express - 12301',
        'Shatabdi Express - 12002',
        'Duronto Express - 12290',
        'Garib Rath - 12216',
        'Tejas Express - 82502'
    ];
    return trains[Math.floor(Math.random() * trains.length)];
}

function generateRandomRoute() {
    const routes = [
        'New Delhi to Howrah',
        'Mumbai Central to Ahmedabad',
        'Madurai Central to Bangalore',
        'Kolkata to Guwahati',
        'Jaipur to Delhi'
    ];
    return routes[Math.floor(Math.random() * routes.length)];
}

function logout() {
    appState.isLoggedIn = false;
    appState.isAdmin = false;
    appState.user = null;
    appState.selectedRoom = null;
    saveState();
    showToast('Logged out successfully', 'success');
    navigateTo('login');
}

// ADMIN HANDLING
function openAdminLogin() {
    const modal = document.getElementById('adminLoginModal');
    if (modal) {
        modal.classList.add('active');
    }
}

function closeAdminLoginModal() {
    const modal = document.getElementById('adminLoginModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function handleAdminLogin(event) {
    event.preventDefault();

    const passwordInput = document.getElementById('adminPassword');
    const password = passwordInput ? passwordInput.value : '';

    if (password === 'admin') {
        appState.isLoggedIn = true;
        appState.isAdmin = true;
        appState.user = {
            pnr: 'ADMIN',
            train: 'Admin Access',
            route: 'All Stations'
        };

        saveState();
        closeAdminLoginModal();
        showToast('Admin login successful', 'success');
        navigateTo('admin');
        updateAdminDashboard();
    } else {
        showToast('Invalid admin password', 'error');
    }
}

// ROOM CARDS RENDERING

function renderRoomCards() {
    const grid = document.getElementById('roomsGrid');
    if (!grid) return;

    grid.innerHTML = roomTypes.map(room => {
        const available = appState.roomAvailability[room.id] || 0;
        const availabilityClass = available === 0 ? 'full' : available <= 2 ? 'limited' : 'available';
        const availabilityText = available === 0 ? 'Full' : available <= 2 ? 'Limited' : 'Available';
        const isUnavailable = available === 0;

        return `
                    <div class="room-card ${isUnavailable ? 'unavailable' : ''} ${appState.selectedRoom === room.id ? 'selected' : ''}" 
                         onclick="selectRoom('${room.id}')"
                         tabindex="0"
                         role="button"
                         aria-label="Select ${room.name}"
                         onkeydown="if(event.key === 'Enter') selectRoom('${room.id}')">
                        <div class="room-image">
                           <div class="room-image">
    <img src="${getRoomImage(room.id)}" 
         alt="${room.name}" 
         class="room-img">

    <div class="image-overlay"></div>

    <span class="room-badge ${room.badge}">
        ${room.type.toUpperCase()}
    </span>

    <span class="availability-indicator ${availabilityClass}">
        ${availabilityText}
    </span>
</div>

                            <span class="room-badge ${room.badge}">${room.type.toUpperCase()}</span>
                            <span class="availability-indicator ${availabilityClass}">${availabilityText}</span>
                        </div>
                        <div class="room-content">
                            <h4 class="room-name">${room.name}</h4>
                            <div class="room-features">
                                ${room.features.slice(0, 3).map(f => `
                                    <span class="feature-tag">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <polyline points="20,6 9,17 4,12"/>
                                        </svg>
                                        ${f}
                                    </span>
                                `).join('')}
                            </div>
                            <div class="room-price">
                                <span class="price-amount">Rs. ${room.basePrice}</span>
                            </div>
                        </div>
                    </div>
                `;
    }).join('');
}

function getRoomImage(type) {

    const images = {
        singleAC: 'Single Room ac.jpg',
        singleNonAC: 'single.jpg',
        doubleAC: 'double room ac.webp',
        doubleNonAC: 'Doble _Room_Hero_643fdf08b9.webp',
        family: 'family.jpg',
        dormitory: 'Dedalos-Single-room.webp'
    };

    return images[type] || 'images/single-ac.jpg';
}


function selectRoom(roomId) {
    const available = appState.roomAvailability[roomId] || 0;
    if (available === 0) {
        showToast('This room is not available', 'error');
        return;
    }

    appState.selectedRoom = roomId;
    renderRoomCards();
    updateSummary();
}

function selectSlot(element) {
    document.querySelectorAll('.slot-option').forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
    appState.selectedDuration = parseInt(element.dataset.hours);
    updateSummary();
}

// BOOKING SUMMARY

function updateSummary() {
    const room = roomTypes.find(r => r.id === appState.selectedRoom);
    const dateInput = document.getElementById('checkInDate');
    const timeInput = document.getElementById('checkInTime');

    // Room name
    const roomEl = document.getElementById('summaryRoom');
    if (roomEl) {
        roomEl.textContent = room ? room.name : 'Not Selected';
    }

    // Check-in
    const checkinEl = document.getElementById('summaryCheckin');
    if (checkinEl) {
        if (dateInput && dateInput.value && timeInput && timeInput.value) {
            const date = new Date(dateInput.value);
            const formattedDate = date.toLocaleDateString('en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short'
            });
            checkinEl.textContent = `${formattedDate}, ${timeInput.value}`;
        } else {
            checkinEl.textContent = '-';
        }
    }

    // Duration
    const durationEl = document.getElementById('summaryDuration');
    if (durationEl) {
        durationEl.textContent = `${appState.selectedDuration} Hours`;
    }

    // Pricing
    if (room) {
        const multiplier = durationMultipliers[appState.selectedDuration];
        const basePrice = Math.round(room.basePrice * multiplier);
        const tax = Math.round(basePrice * 0.5);
        const total = basePrice + tax;

        const baseEl = document.getElementById('summaryBase');
        if (baseEl) baseEl.textContent = `Rs. ${basePrice}`;

        const taxEl = document.getElementById('summaryTax');
        if (taxEl) taxEl.textContent = `Rs. ${tax}`;

        const totalEl = document.getElementById('summaryTotal');
        if (totalEl) totalEl.textContent = `Rs. ${total}`;

        // Enable/disable proceed button
        const proceedBtn = document.getElementById('proceedBtn');
        if (proceedBtn) {
            proceedBtn.disabled = !(room && dateInput && dateInput.value && timeInput && timeInput.value);
        }
    } else {
        const baseEl = document.getElementById('summaryBase');
        if (baseEl) baseEl.textContent = 'Rs. 0';

        const taxEl = document.getElementById('summaryTax');
        if (taxEl) taxEl.textContent = 'Rs. 0';

        const totalEl = document.getElementById('summaryTotal');
        if (totalEl) totalEl.textContent = 'Rs. 0';

        const proceedBtn = document.getElementById('proceedBtn');
        if (proceedBtn) proceedBtn.disabled = true;
    }
}

// AVAILABILITY STATS

function updateAvailabilityStats() {
    const acCount = (appState.roomAvailability.singleAC || 0) + (appState.roomAvailability.doubleAC || 0);
    const nonAcCount = (appState.roomAvailability.singleNonAC || 0) + (appState.roomAvailability.doubleNonAC || 0);
    const familyCount = appState.roomAvailability.family || 0;
    const dormCount = appState.roomAvailability.dormitory || 0;

    const acEl = document.getElementById('acRoomsCount');
    if (acEl) acEl.textContent = acCount;

    const nonAcEl = document.getElementById('nonAcRoomsCount');
    if (nonAcEl) nonAcEl.textContent = nonAcCount;

    const familyEl = document.getElementById('familyRoomsCount');
    if (familyEl) familyEl.textContent = familyCount;

    const dormEl = document.getElementById('dormitoryCount');
    if (dormEl) dormEl.textContent = dormCount;
}

// PAYMENT HANDLING

function proceedToPayment() {
    const room = roomTypes.find(r => r.id === appState.selectedRoom);
    const dateInput = document.getElementById('checkInDate');
    const timeInput = document.getElementById('checkInTime');

    if (!room || !dateInput || !dateInput.value || !timeInput || !timeInput.value) {
        showToast('Please complete all booking details', 'warning');
        return;
    }

    // Store booking details
    const multiplier = durationMultipliers[appState.selectedDuration];
    const basePrice = Math.round(room.basePrice * multiplier);
    const tax = Math.round(basePrice * 0.18);
    const total = basePrice + tax;

    appState.currentBooking = {
        room: room,
        date: dateInput.value,
        time: timeInput.value,
        duration: appState.selectedDuration,
        basePrice: basePrice,
        tax: tax,
        total: total
    };

    // Update payment page
    const paymentRoom = document.getElementById('paymentRoom');
    if (paymentRoom) paymentRoom.textContent = room.name;

    const date = new Date(dateInput.value);
    const formattedDate = date.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
    });

    const paymentCheckin = document.getElementById('paymentCheckin');
    if (paymentCheckin) paymentCheckin.textContent = `${formattedDate}, ${timeInput.value}`;

    const paymentDuration = document.getElementById('paymentDuration');
    if (paymentDuration) paymentDuration.textContent = `${appState.selectedDuration} Hours`;

    const paymentPnr = document.getElementById('paymentPnr');
    if (paymentPnr && appState.user) paymentPnr.textContent = appState.user.pnr;

    const paymentTotal = document.getElementById('paymentTotal');
    if (paymentTotal) paymentTotal.textContent = `Rs. ${total}`;

    navigateTo('payment');
}

function selectPayment(element, method) {
    document.querySelectorAll('.payment-option').forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
    appState.paymentMethod = method;

    // Show/hide payment sections
    const upiSection = document.getElementById('upiSection');
    const cardSection = document.getElementById('cardSection');
    const netbankingSection = document.getElementById('netbankingSection');

    if (upiSection) upiSection.classList.add('hidden');
    if (cardSection) cardSection.classList.add('hidden');
    if (netbankingSection) netbankingSection.classList.add('hidden');

    if (method === 'upi' && upiSection) {
        upiSection.classList.remove('hidden');
    } else if (method === 'card' && cardSection) {
        cardSection.classList.remove('hidden');
    } else if (method === 'netbanking' && netbankingSection) {
        netbankingSection.classList.remove('hidden');
    }
}

function processPayment() {
    showLoading(true);

    setTimeout(() => {
        // Generate booking ID
        const bookingId = 'RR-' + new Date().getFullYear() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();

        // Create booking record
        const booking = {
            id: bookingId,
            pnr: appState.user ? appState.user.pnr : '-',
            room: appState.currentBooking.room.name,
            roomId: appState.currentBooking.room.id,
            date: appState.currentBooking.date,
            time: appState.currentBooking.time,
            duration: appState.currentBooking.duration,
            total: appState.currentBooking.total,
            paymentMethod: appState.paymentMethod.toUpperCase(),
            status: 'Confirmed',
            timestamp: Date.now()
        };

        // Add to bookings
        appState.bookings.push(booking);

        // Update room availability
        if (appState.roomAvailability[booking.roomId] > 0) {
            appState.roomAvailability[booking.roomId]--;
        }

        saveState();

        // Update confirmation page
        const bookingIdEl = document.getElementById('bookingId');
        if (bookingIdEl) bookingIdEl.textContent = bookingId;

        const confirmPnr = document.getElementById('confirmPnr');
        if (confirmPnr) confirmPnr.textContent = booking.pnr;

        const confirmRoom = document.getElementById('confirmRoom');
        if (confirmRoom) confirmRoom.textContent = booking.room;

        const date = new Date(booking.date);
        const formattedDate = date.toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });

        const confirmCheckin = document.getElementById('confirmCheckin');
        if (confirmCheckin) confirmCheckin.textContent = `${formattedDate}, ${booking.time}`;

        const confirmDuration = document.getElementById('confirmDuration');
        if (confirmDuration) confirmDuration.textContent = `${booking.duration} Hours`;

        const confirmAmount = document.getElementById('confirmAmount');
        if (confirmAmount) confirmAmount.textContent = `Rs. ${booking.total}`;

        const confirmPayment = document.getElementById('confirmPayment');
        if (confirmPayment) confirmPayment.textContent = booking.paymentMethod;

        showLoading(false);
        navigateTo('confirmation');

        // Update availability
        updateAvailabilityStats();
        renderRoomCards();
        updateAdminDashboard();
    }, 2000);
}

// INVOICE GENERATION

function downloadInvoice() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const bookingIdEl = document.getElementById('bookingId');
    const confirmPnr = document.getElementById('confirmPnr');
    const confirmRoom = document.getElementById('confirmRoom');
    const confirmCheckin = document.getElementById('confirmCheckin');
    const confirmDuration = document.getElementById('confirmDuration');
    const confirmAmount = document.getElementById('confirmAmount');
    const confirmPayment = document.getElementById('confirmPayment');

    // Header
    doc.setFillColor(26, 35, 126);
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('RailRest', 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.text('Railway Retiring Room Booking Invoice', 105, 30, { align: 'center' });

    // Invoice Details
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.text('INVOICE', 105, 55, { align: 'center' });

    doc.setFontSize(10);
    doc.text(`Booking ID: ${bookingIdEl ? bookingIdEl.textContent : '-'}`, 20, 70);
    doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 150, 70);

    doc.line(20, 75, 190, 75);

    doc.setFontSize(11);
    let yPos = 85;

    doc.text('Booking Details:', 20, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.text(`PNR Number: ${confirmPnr ? confirmPnr.textContent : '-'}`, 25, yPos); yPos += 8;
    doc.text(`Room Type: ${confirmRoom ? confirmRoom.textContent : '-'}`, 25, yPos); yPos += 8;
    doc.text(`Check-in: ${confirmCheckin ? confirmCheckin.textContent : '-'}`, 25, yPos); yPos += 8;
    doc.text(`Duration: ${confirmDuration ? confirmDuration.textContent : '-'}`, 25, yPos); yPos += 8;
    doc.text(`Payment Method: ${confirmPayment ? confirmPayment.textContent : '-'}`, 25, yPos); yPos += 15;

    doc.line(20, yPos, 190, yPos); yPos += 10;

    doc.setFontSize(12);
    doc.text(`Total Amount: ${confirmAmount ? confirmAmount.textContent : '-'}`, 20, yPos, { align: 'left' });

    yPos += 20;
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('This is a computer generated invoice. For any queries, contact: 1800-111-139', 105, yPos, { align: 'center' });
    doc.text('Indian Railways - Serving the Nation', 105, yPos + 6, { align: 'center' });

    doc.save(`RailRest_Invoice_${bookingIdEl ? bookingIdEl.textContent : 'booking'}.pdf`);
    showToast('Invoice downloaded successfully', 'success');
}






























// ADMIN DASHBOARD

function updateAdminDashboard() {
    // Calculate totals
    const totalRevenue = appState.bookings.reduce((sum, b) => sum + (b.total || 0), 0);
    const totalBookings = appState.bookings.length;
    const totalRooms = Object.values(appState.roomAvailability).reduce((sum, count) => sum + count, 0);
    const activeBookings = appState.bookings.filter(b => b.status === 'Confirmed').length;

    const revenueEl = document.getElementById('totalRevenue');
    if (revenueEl) revenueEl.textContent = `Rs. ${totalRevenue.toLocaleString('en-IN')}`;

    const bookingsEl = document.getElementById('totalBookings');
    if (bookingsEl) bookingsEl.textContent = totalBookings;

    const roomsEl = document.getElementById('totalRooms');
    if (roomsEl) roomsEl.textContent = totalRooms;

    const activeEl = document.getElementById('activeBookings');
    if (activeEl) activeEl.textContent = activeBookings;

    // Update room quantity displays
    Object.keys(appState.roomAvailability).forEach(key => {
        const el = document.getElementById(key + 'Qty');
        if (el) el.textContent = appState.roomAvailability[key];
    });

    // Update booking table
    updateBookingTable();
}

function updateBookingTable() {
    const tbody = document.getElementById('bookingTableBody');
    if (!tbody) return;

    if (appState.bookings.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:40px;color:var(--text-light);">
                    No bookings yet
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = appState.bookings.slice(-10).reverse().map(booking => {

        // Format check-in date
        const checkInDate = new Date(booking.date);
        const formattedCheckIn = checkInDate.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });

        // Format booking timestamp (Booked On)
        const bookedOnDate = new Date(booking.timestamp);
        const formattedBookedOn = bookedOnDate.toLocaleString('en-IN');

    return `
<tr>
    <td style="font-family: monospace; font-weight:600;">
        ${booking.id}
    </td>

    <td>${booking.pnr}</td>

    <td>${booking.room}</td>

    <td>${formattedCheckIn}</td>

    <td>${booking.time}</td>

    <td>${formattedBookedOn}</td>

    <td style="font-weight:600;color:#e74c3c;">
        Rs. ${booking.total}
    </td>

    <!-- STATUS COLUMN -->
   <td>
    <span class="status-badge ${booking.status.toLowerCase()}">
        ${booking.status}
    </span>
</td>


    <!-- ACTION COLUMN -->
    <td>
        <div class="table-actions">
            <button class="table-btn"
                onclick="editBooking('${booking.id}')">
                Edit
            </button>

            ${booking.status === 'Confirmed' ? `
            <button class="table-btn danger" 
                onclick="cancelBooking('${booking.id}')">
                Cancel
            </button>
            ` : ''}
        </div>
    </td>
</tr>
`;


    }).join('');
}
function editBooking(bookingId) {
    const booking = appState.bookings.find(b => b.id === bookingId);
    if (!booking) return;

    document.getElementById('editBookingId').value = booking.id;
    document.getElementById('editRoom').value = booking.room;
    document.getElementById('editDate').value = booking.date;
    document.getElementById('editTime').value = booking.time;
    document.getElementById('editAmount').value = booking.total;
    document.getElementById('editStatus').value = booking.status;

    document.getElementById('editBookingModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editBookingModal').classList.remove('active');
}

function saveBookingChanges() {
    const id = document.getElementById('editBookingId').value;

    const booking = appState.bookings.find(b => b.id === id);
    if (!booking) return;

    booking.room = document.getElementById('editRoom').value;
    booking.date = document.getElementById('editDate').value;
    booking.time = document.getElementById('editTime').value;
    booking.total = parseInt(document.getElementById('editAmount').value);
    booking.status = document.getElementById('editStatus').value;

    saveState();
    updateAdminDashboard();
    closeEditModal();
    showToast("Booking updated successfully", "success");
}

function adjustRoomQty(roomId, delta) {
    const current = appState.roomAvailability[roomId] || 0;
    const newQty = Math.max(0, current + delta);
    appState.roomAvailability[roomId] = newQty;

    const el = document.getElementById(roomId + 'Qty');
    if (el) el.textContent = newQty;
}

function saveRoomSettings() {
    saveState();
    updateAvailabilityStats();
    renderRoomCards();
    showToast('Room settings saved successfully', 'success');
}

function viewBooking(bookingId) {
    const booking = appState.bookings.find(b => b.id === bookingId);
    if (booking) {
        showToast(`Booking: ${booking.room} - Rs. ${booking.total}`, 'success');
    }
}

function cancelBooking(bookingId) {
    const index = appState.bookings.findIndex(b => b.id === bookingId);
    if (index > -1) {
        const booking = appState.bookings[index];

        // Refund logic - restore room availability
        if (appState.roomAvailability[booking.roomId] !== undefined) {
            appState.roomAvailability[booking.roomId]++;
        }

        // Update status
        appState.bookings[index].status = 'Cancelled';

        saveState();
        updateAdminDashboard();
        updateAvailabilityStats();
        renderRoomCards();
        showToast(`Booking ${bookingId} cancelled. Refund processed.`, 'success');
    }
}

// COUNTDOWN TIMER

function startCountdownTimer() {
    //train arrival time
    let arrivalMinutes = 165;

    setInterval(() => {
        if (arrivalMinutes > 0) {
            arrivalMinutes--;
            const hours = Math.floor(arrivalMinutes / 60);
            const mins = arrivalMinutes % 60;

            const countdownEl = document.getElementById('arrivalCountdown');
            if (countdownEl) {
                countdownEl.textContent = `Arriving in ${hours}h ${mins}m`;
            }
        }
    }, 60000); // Update every minute

    // Initial display
    const hours = Math.floor(arrivalMinutes / 60);
    const mins = arrivalMinutes % 60;
    const countdownEl = document.getElementById('arrivalCountdown');
    if (countdownEl) {
        countdownEl.textContent = `Arriving in ${hours}h ${mins}m`;
    }
}

// USER PROFILE

function updateBookingPageWithUserData() {
    if (!appState.user) return;

    const trainName = document.getElementById('trainName');
    if (trainName) trainName.textContent = appState.user.train;

    const trainRoute = document.getElementById('trainRoute');
    if (trainRoute) trainRoute.textContent = `${appState.user.route} | PNR: ${appState.user.pnr}`;

    const displayPnr = document.getElementById('displayPnr');
    if (displayPnr) displayPnr.textContent = appState.user.pnr;
}

function openProfileModal() {
    const modal = document.getElementById('profileModal');
    if (!modal) return;

    if (appState.user) {
        const profilePnr = document.getElementById('profilePnr');
        if (profilePnr) profilePnr.value = appState.user.pnr;

        const profileTrain = document.getElementById('profileTrain');
        if (profileTrain) profileTrain.value = appState.user.train;

        const profileRoute = document.getElementById('profileRoute');
        if (profileRoute) profileRoute.value = appState.user.route;
    }

    // Show user's bookings
    const bookingsContainer = document.getElementById('profileBookings');
    if (bookingsContainer) {
        const userBookings = appState.bookings.filter(b => b.pnr === (appState.user ? appState.user.pnr : ''));

        if (userBookings.length === 0) {
            bookingsContainer.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">No bookings yet</p>';
        } else {
            bookingsContainer.innerHTML = userBookings.map(b => `
                        <div style="padding: 12px; background: var(--bg-light); border-radius: var(--radius-md); margin-bottom: 8px;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                                <span style="font-weight: 600;">${b.id}</span>
                                <span style="color: var(--success); font-size: 0.8rem;">${b.status}</span>
                            </div>
                            <div style="font-size: 0.85rem; color: var(--text-medium);">
                                ${b.room} - Rs. ${b.total}
                            </div>
                        </div>
                    `).join('');
        }
    }

    modal.classList.add('active');
}

function closeProfileModal() {
    const modal = document.getElementById('profileModal');
    if (modal) modal.classList.remove('active');
}

function toggleUserDropdown() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.classList.toggle('active');
}

// UTILITY FUNCTIONS

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        if (show) {
            overlay.classList.add('active');
        } else {
            overlay.classList.remove('active');
        }
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    ${type === 'success' ? '<polyline points="20,6 9,17 4,12"/>' :
            type === 'error' ? '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>' :
                '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'}
                </svg>
                <span>${message}</span>
            `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideInRight 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
// EVENT LISTENERS
document.addEventListener('DOMContentLoaded', function () {
    initializeApp();

    // Date/Time change listeners
    const dateInput = document.getElementById('checkInDate');
    const timeInput = document.getElementById('checkInTime');

    if (dateInput) {
        dateInput.addEventListener('change', function () {
            appState.checkInDate = this.value;
            updateSummary();
        });
    }

    if (timeInput) {
        timeInput.addEventListener('change', function () {
            appState.checkInTime = this.value;
            updateSummary();
        });
    }

    // Close dropdown on outside click
    document.addEventListener('click', function (e) {
        const dropdown = document.getElementById('userDropdown');
        const userBtn = document.querySelector('.user-btn');

        if (dropdown && dropdown.classList.contains('active')) {
            if (!dropdown.contains(e.target) && !userBtn.contains(e.target)) {
                dropdown.classList.remove('active');
            }
        }
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', function (e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });

    // Keyboard navigation
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
        }
    });
});

// Simulate real-time availability updates
setInterval(() => {
    // Random small changes to simulate real-time updates
    if (Math.random() > 0.8) {
        const keys = Object.keys(appState.roomAvailability);
        const randomKey = keys[Math.floor(Math.random() * keys.length)];
        const change = Math.random() > 0.5 ? 1 : -1;

        if (appState.roomAvailability[randomKey] + change >= 0) {
            // Don't actually change for demo stability
            // appState.roomAvailability[randomKey] += change;
            // saveState();
            // updateAvailabilityStats();
            // renderRoomCards();
        }
    }
}, 30000);