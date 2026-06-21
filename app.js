// app.js
import { initialUsers, initialCourses, initialReservations } from './mockData.js';

// ==================== 1. APPLICATION STATE ====================
const state = {
  users: [],
  courses: {},
  reservations: [],
  currentUser: null,
  activeView: 'view-login',
  
  // Student selection state
  selectedCourseId: null,
  selectedSeatCode: null,
  
  // Admin selection state
  adminSelectedCourseId: null,
  adminSelectedSeatCode: null,
  
  // Holding timer
  timerInterval: null,
  timeLeft: 180, // 3 minutes in seconds
  heldSeatCode: null
};

// ==================== 2. DOM ELEMENT CACHE ====================
const el = {
  // Common
  themeToggle: document.getElementById('theme-toggle'),
  sunIcon: document.getElementById('sun-icon'),
  moonIcon: document.getElementById('moon-icon'),
  userProfile: document.getElementById('user-profile'),
  userAvatar: document.getElementById('user-avatar'),
  displayUserName: document.getElementById('display-user-name'),
  displayUserRole: document.getElementById('display-user-role'),
  logoutBtn: document.getElementById('logout-btn'),
  toastContainer: document.getElementById('toast-container'),
  
  // Login View
  viewLogin: document.getElementById('view-login'),
  loginForm: document.getElementById('login-form'),
  usernameInput: document.getElementById('username'),
  passwordInput: document.getElementById('password'),
  demoItems: document.querySelectorAll('.demo-item'),
  
  // Student View
  viewStudent: document.getElementById('view-student'),
  studentCourseCount: document.getElementById('student-course-count'),
  studentCourseList: document.getElementById('student-course-list'),
  noActiveReservation: document.getElementById('no-active-reservation'),
  activeReservationTicket: document.getElementById('active-reservation-ticket'),
  ticketSeatCode: document.getElementById('ticket-seat-code'),
  ticketCourseName: document.getElementById('ticket-course-name'),
  ticketClassroom: document.getElementById('ticket-classroom'),
  ticketTime: document.getElementById('ticket-time'),
  ticketReservedAt: document.getElementById('ticket-reserved-at'),
  ticketChangeBtn: document.getElementById('ticket-change-btn'),
  ticketCancelBtn: document.getElementById('ticket-cancel-btn'),
  
  // Reservation View
  viewReservation: document.getElementById('view-seat-reservation'),
  backToDashboardBtn: document.getElementById('back-to-dashboard-btn'),
  reservationCourseTitle: document.getElementById('reservation-course-title'),
  reservationCourseMeta: document.getElementById('reservation-course-meta'),
  classroomSeatGrid: document.getElementById('classroom-seat-grid'),
  selectedSeatName: document.getElementById('selected-seat-name'),
  selectedSeatType: document.getElementById('selected-seat-type'),
  bookingStudentName: document.getElementById('booking-student-name'),
  confirmReservationBtn: document.getElementById('confirm-reservation-btn'),
  cancelReservationModeBtn: document.getElementById('cancel-reservation-mode-btn'),
  holdingTimer: document.getElementById('holding-timer'),
  
  // Admin View
  viewAdmin: document.getElementById('view-admin'),
  adminCourseSelector: document.getElementById('admin-course-selector'),
  statReservedCount: document.getElementById('stat-reserved-count'),
  statRatioValue: document.getElementById('stat-ratio-value'),
  statRatioBar: document.getElementById('stat-ratio-bar'),
  statBrokenCount: document.getElementById('stat-broken-count'),
  adminSeatGrid: document.getElementById('admin-seat-grid'),
  
  // Admin Inspector & Quick Control
  adminInspectorCard: document.getElementById('admin-inspector-card'),
  adminSeatInspectEmpty: document.getElementById('admin-seat-inspect-empty'),
  adminSeatInspectDetail: document.getElementById('admin-seat-inspect-detail'),
  inspectSeatCode: document.getElementById('inspect-seat-code'),
  inspectSeatStatus: document.getElementById('inspect-seat-status'),
  inspectUserRow: document.getElementById('inspect-user-row'),
  inspectUserInfo: document.getElementById('inspect-user-info'),
  inspectTimeRow: document.getElementById('inspect-time-row'),
  inspectTimeInfo: document.getElementById('inspect-time-info'),
  adminForceCancelBtn: document.getElementById('admin-force-cancel-btn'),
  adminToggleLockBtn: document.getElementById('admin-toggle-lock-btn'),
  adminToggleCourseStatus: document.getElementById('admin-toggle-course-status'),
  adminResetAllReservations: document.getElementById('admin-reset-all-reservations')
};

// ==================== 3. DATA UTILITIES (LOCAL STORAGE) ====================
function initLocalStorage() {
  if (!localStorage.getItem('ss_users')) {
    localStorage.setItem('ss_users', JSON.stringify(initialUsers));
  }
  if (!localStorage.getItem('ss_courses')) {
    localStorage.setItem('ss_courses', JSON.stringify(initialCourses));
  }
  if (!localStorage.getItem('ss_reservations')) {
    localStorage.setItem('ss_reservations', JSON.stringify(initialReservations));
  }
  
  state.users = JSON.parse(localStorage.getItem('ss_users'));
  state.courses = JSON.parse(localStorage.getItem('ss_courses'));
  state.reservations = JSON.parse(localStorage.getItem('ss_reservations'));
}

function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
  if (key === 'ss_users') state.users = data;
  if (key === 'ss_courses') state.courses = data;
  if (key === 'ss_reservations') state.reservations = data;
}

// ==================== 4. NAVIGATION ROUTER ====================
function showView(viewId) {
  // Hide all views
  document.querySelectorAll('.view').forEach(view => {
    view.classList.remove('active');
  });

  // Show selected view
  const targetView = document.getElementById(viewId);
  if (targetView) {
    targetView.classList.add('active');
    state.activeView = viewId;
  }

  // View-specific initialization logic
  if (viewId === 'view-student') {
    renderStudentDashboard();
  } else if (viewId === 'view-seat-reservation') {
    renderSeatMap();
  } else if (viewId === 'view-admin') {
    initAdminView();
  }
}

// ==================== 5. THEME SWITCHER ====================
function initTheme() {
  const savedTheme = localStorage.getItem('ss_theme') || 'dark';
  if (savedTheme === 'light') {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    el.sunIcon.style.display = 'block';
    el.moonIcon.style.display = 'none';
  } else {
    document.body.classList.remove('light-theme');
    document.body.classList.add('dark-theme');
    el.sunIcon.style.display = 'none';
    el.moonIcon.style.display = 'block';
  }
}

function toggleTheme() {
  if (document.body.classList.contains('dark-theme')) {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    localStorage.setItem('ss_theme', 'light');
    el.sunIcon.style.display = 'block';
    el.moonIcon.style.display = 'none';
    showToast('테마 설정', '라이트 테마로 전환되었습니다.', 'info');
  } else {
    document.body.classList.remove('light-theme');
    document.body.classList.add('dark-theme');
    localStorage.setItem('ss_theme', 'dark');
    el.sunIcon.style.display = 'none';
    el.moonIcon.style.display = 'block';
    showToast('테마 설정', '다크 테마로 전환되었습니다.', 'info');
  }
}

// ==================== 6. TOAST NOTIFICATION SYSTEM ====================
function showToast(title, message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  toast.innerHTML = `
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close">&times;</button>
  `;
  
  el.toastContainer.appendChild(toast);
  
  // Close handler
  toast.querySelector('.toast-close').addEventListener('click', () => {
    removeToast(toast);
  });
  
  // Auto-remove after 4 seconds
  setTimeout(() => {
    removeToast(toast);
  }, 4000);
}

function removeToast(toast) {
  toast.style.animation = 'slide-out 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards';
  toast.addEventListener('animationend', () => {
    toast.remove();
  });
}

// ==================== 7. USER AUTHENTICATION ====================
function login(userId, password) {
  const user = state.users.find(u => u.id === userId && u.password === password);
  
  if (user) {
    state.currentUser = user;
    sessionStorage.setItem('ss_session', JSON.stringify(user));
    
    // UI update for header
    el.userProfile.style.display = 'flex';
    el.userAvatar.textContent = user.name.charAt(0);
    el.displayUserName.textContent = user.name;
    
    let roleText = '학생';
    if (user.role === 'professor') roleText = '교수';
    if (user.role === 'admin') roleText = '관리자';
    el.displayUserRole.textContent = roleText;
    
    showToast('로그인 성공', `${user.name}님, 환영합니다!`, 'success');
    
    // Redirect based on role
    if (user.role === 'student') {
      showView('view-student');
    } else {
      // professor or admin goes to admin dashboard
      showView('view-admin');
    }
  } else {
    showToast('로그인 실패', '학번/ID 또는 비밀번호가 잘못되었습니다.', 'error');
  }
}

function logout() {
  if (state.currentUser) {
    const name = state.currentUser.name;
    state.currentUser = null;
    sessionStorage.removeItem('ss_session');
    
    // Reset inputs
    el.usernameInput.value = '';
    el.passwordInput.value = '';
    el.userProfile.style.display = 'none';
    
    // Reset timer
    clearHoldingTimer();
    
    showToast('로그아웃', `${name}님이 안전하게 로그아웃되었습니다.`, 'info');
    showView('view-login');
  }
}

function checkActiveSession() {
  const session = sessionStorage.getItem('ss_session');
  if (session) {
    const user = JSON.parse(session);
    state.currentUser = user;
    
    el.userProfile.style.display = 'flex';
    el.userAvatar.textContent = user.name.charAt(0);
    el.displayUserName.textContent = user.name;
    
    let roleText = '학생';
    if (user.role === 'professor') roleText = '교수';
    if (user.role === 'admin') roleText = '관리자';
    el.displayUserRole.textContent = roleText;
    
    if (user.role === 'student') {
      showView('view-student');
    } else {
      showView('view-admin');
    }
  } else {
    showView('view-login');
  }
}

// ==================== 8. STUDENT DASHBOARD ====================
function renderStudentDashboard() {
  if (!state.currentUser || state.currentUser.role !== 'student') return;
  
  // Render Enrolled Courses
  el.studentCourseCount.textContent = `${state.currentUser.courses.length}개의 수강 과목`;
  el.studentCourseList.innerHTML = '';
  
  state.currentUser.courses.forEach(courseId => {
    const course = state.courses[courseId];
    if (!course) return;
    
    // Check if the student has a reservation for this course
    const myReservation = state.reservations.find(
      r => r.courseId === courseId && r.userId === state.currentUser.id
    );
    
    // Calculate reservation details for this course
    const totalReservations = state.reservations.filter(r => r.courseId === courseId).length;
    const totalSeats = course.layout.rows * course.layout.cols - course.layout.aisles.length * course.layout.rows;
    
    const card = document.createElement('div');
    card.className = 'course-card glass';
    
    let statusBadge = '';
    let actionBtn = '';
    
    if (myReservation) {
      statusBadge = `<span class="badge badge-success">내 예약: ${myReservation.seatCode}</span>`;
      actionBtn = `<button class="btn btn-sm btn-outline select-course-btn" data-id="${courseId}">좌석 변경</button>`;
    } else if (course.status === 'closed') {
      statusBadge = `<span class="badge badge-danger">예약 마감</span>`;
      actionBtn = `<button class="btn btn-sm btn-outline select-course-btn" disabled>예약 불가</button>`;
    } else if (course.status === 'finished') {
      statusBadge = `<span class="badge badge-warning">수업 종료</span>`;
      actionBtn = `<button class="btn btn-sm btn-outline select-course-btn" disabled>수업 완료</button>`;
    } else {
      statusBadge = `<span class="badge badge-primary">예약 가능</span>`;
      actionBtn = `<button class="btn btn-sm btn-primary select-course-btn" data-id="${courseId}">좌석 선택</button>`;
    }
    
    card.innerHTML = `
      <div class="course-details">
        <div class="course-name">${course.name}</div>
        <div class="course-meta">
          <div class="meta-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="meta-icon"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>${course.professor}</span>
          </div>
          <div class="meta-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="meta-icon"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${course.classroom}</span>
          </div>
          <div class="meta-item">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="meta-icon"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
            <span>${course.time}</span>
          </div>
        </div>
      </div>
      <div class="course-action-side">
        ${statusBadge}
        <div style="font-size: 0.75rem; color: var(--text-muted);">예약 현황: ${totalReservations}/${totalSeats}</div>
        ${actionBtn}
      </div>
    `;
    
    el.studentCourseList.appendChild(card);
  });
  
  // Set Up Course Selector clicks
  document.querySelectorAll('.select-course-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const courseId = e.currentTarget.getAttribute('data-id');
      state.selectedCourseId = courseId;
      showView('view-seat-reservation');
    });
  });
  
  // Render General active reservation ticket
  renderTicket();
}

function renderTicket() {
  // Find if student has ANY active reservation (show the first one found or last made)
  const myReservations = state.reservations.filter(r => r.userId === state.currentUser.id);
  
  if (myReservations.length > 0) {
    // Show the first reservation ticket
    const res = myReservations[0];
    const course = state.courses[res.courseId];
    
    el.noActiveReservation.style.display = 'none';
    el.activeReservationTicket.style.display = 'block';
    
    el.ticketSeatCode.textContent = res.seatCode;
    el.ticketCourseName.textContent = course.name;
    el.ticketClassroom.textContent = course.classroom;
    el.ticketTime.textContent = course.time;
    
    const date = new Date(res.reservedAt);
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
    el.ticketReservedAt.textContent = formattedDate;
    
    // Bind actions
    el.ticketChangeBtn.onclick = () => {
      state.selectedCourseId = res.courseId;
      showView('view-seat-reservation');
    };
    
    el.ticketCancelBtn.onclick = () => {
      if (confirm(`[${course.name}] ${res.seatCode} 좌석 예약을 취소하시겠습니까?`)) {
        cancelReservation(res.courseId, state.currentUser.id);
      }
    };
  } else {
    el.noActiveReservation.style.display = 'block';
    el.activeReservationTicket.style.display = 'none';
  }
}

function cancelReservation(courseId, userId) {
  const index = state.reservations.findIndex(r => r.courseId === courseId && r.userId === userId);
  if (index !== -1) {
    const removed = state.reservations.splice(index, 1);
    saveData('ss_reservations', state.reservations);
    
    showToast('예약 취소', `좌석 ${removed[0].seatCode} 예약이 정상적으로 취소되었습니다.`, 'info');
    
    // If in seat reservation view, reset selections
    if (state.activeView === 'view-seat-reservation') {
      state.selectedSeatCode = null;
      el.selectedSeatName.textContent = '-';
      el.selectedSeatType.textContent = '좌석을 선택해 주세요.';
      el.confirmReservationBtn.disabled = true;
      renderSeatMap();
    } else {
      renderStudentDashboard();
    }
  }
}

// ==================== 9. STUDENT SEAT RESERVATION VIEW ====================
function renderSeatMap() {
  if (!state.selectedCourseId) {
    showView('view-student');
    return;
  }
  
  const course = state.courses[state.selectedCourseId];
  if (!course) return;
  
  el.reservationCourseTitle.textContent = course.name;
  el.reservationCourseMeta.textContent = `${course.classroom} | ${course.professor} | ${course.time}`;
  el.bookingStudentName.textContent = `${state.currentUser.name} (${state.currentUser.id})`;
  
  const layout = course.layout;
  el.classroomSeatGrid.innerHTML = '';
  
  // Set CSS Custom property on grid for col layout
  el.classroomSeatGrid.style.setProperty('--grid-cols', layout.cols);
  
  // Fetch reservations for this course
  const courseReservations = state.reservations.filter(r => r.courseId === state.selectedCourseId);
  const myReservation = courseReservations.find(r => r.userId === state.currentUser.id);
  
  // Set up initial selection code if they already have a reservation
  if (myReservation && !state.selectedSeatCode) {
    state.selectedSeatCode = myReservation.seatCode;
  }
  
  // Letters representing rows (A, B, C, D...)
  const rowLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  
  // Generate Seating grid
  for (let r = 0; r < layout.rows; r++) {
    const rowLetter = rowLetters.charAt(r);
    
    for (let c = 1; c <= layout.cols; c++) {
      const seatCode = `${rowLetter}${c}`;
      const seatEl = document.createElement('div');
      
      // Check if it's an aisle column
      if (layout.aisles.includes(c)) {
        seatEl.className = 'seat aisle';
        el.classroomSeatGrid.appendChild(seatEl);
        continue;
      }
      
      seatEl.textContent = seatCode;
      
      // Determine seat states
      const isOccupied = courseReservations.find(res => res.seatCode === seatCode && res.userId !== state.currentUser.id);
      const isMyCurrentSeat = myReservation && myReservation.seatCode === seatCode;
      const isBroken = layout.brokenSeats.includes(seatCode);
      const isPremium = layout.premiumSeats.includes(seatCode);
      const isTempSelected = state.selectedSeatCode === seatCode;
      
      if (isBroken) {
        seatEl.className = 'seat broken';
        seatEl.title = '이용할 수 없는 좌석입니다.';
      } else if (isOccupied) {
        seatEl.className = 'seat occupied';
        seatEl.title = '이미 다른 학생이 예약한 좌석입니다.';
      } else if (isTempSelected) {
        seatEl.className = 'seat selected';
        seatEl.title = '내가 선택한 좌석';
      } else if (isPremium) {
        seatEl.className = 'seat premium';
        seatEl.title = '명당 좌석 (시야 확보가 우수한 인기 좌석)';
      } else {
        seatEl.className = 'seat available';
        seatEl.title = '예약 가능한 좌석';
      }
      
      // Seat Click Handler
      seatEl.addEventListener('click', () => {
        if (isBroken) {
          showToast('선택 불가', '고장 또는 이용이 제한된 좌석입니다.', 'error');
          return;
        }
        if (isOccupied) {
          showToast('선택 불가', '이미 다른 학생이 선점한 좌석입니다.', 'error');
          return;
        }
        
        // Select seat
        selectSeat(seatCode, isPremium);
      });
      
      el.classroomSeatGrid.appendChild(seatEl);
    }
  }
  
  // Render Selected Seat Card details
  updateSeatSelectionCard(myReservation);
}

function selectSeat(seatCode, isPremium) {
  state.selectedSeatCode = seatCode;
  
  // Highlight selected seat locally by re-rendering
  renderSeatMap();
  
  // Trigger temporary holding timer
  startHoldingTimer(seatCode);
}

function updateSeatSelectionCard(myReservation) {
  if (state.selectedSeatCode) {
    el.selectedSeatName.textContent = state.selectedSeatCode;
    
    const course = state.courses[state.selectedCourseId];
    const isPremium = course.layout.premiumSeats.includes(state.selectedSeatCode);
    el.selectedSeatType.textContent = isPremium ? '⭐ 명당 좌석 (추가 혜택 없음)' : '일반 좌석';
    
    // Enable confirm button only if the selection is different from current reservation
    const isDifferent = !myReservation || myReservation.seatCode !== state.selectedSeatCode;
    el.confirmReservationBtn.disabled = !isDifferent;
    if (!isDifferent) {
      el.selectedSeatType.textContent += ' (현재 예약된 자리)';
    }
  } else {
    el.selectedSeatName.textContent = '-';
    el.selectedSeatType.textContent = '좌석을 선택해 주세요.';
    el.confirmReservationBtn.disabled = true;
  }
}

// Temporary holding timer simulator (e.g. holds seat for 3 minutes before lock expires)
function startHoldingTimer(seatCode) {
  clearHoldingTimer();
  
  state.heldSeatCode = seatCode;
  state.timeLeft = 180; // 3 minutes
  
  showToast('좌석 임시 선점', `${seatCode} 좌석이 3분간 선점되었습니다. 예약 확정을 눌러 예약을 완료하세요.`, 'info');
  
  updateTimerUI();
  
  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerUI();
    
    if (state.timeLeft <= 0) {
      clearHoldingTimer();
      showToast('선점 시간 만료', '좌석 임시 홀딩 시간이 초과되어 선택이 취소되었습니다.', 'error');
      
      // Clear selection
      state.selectedSeatCode = null;
      renderSeatMap();
    }
  }, 1000);
}

function clearHoldingTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
  state.heldSeatCode = null;
}

function updateTimerUI() {
  const mins = Math.floor(state.timeLeft / 60);
  const secs = state.timeLeft % 60;
  el.holdingTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function confirmReservation() {
  if (!state.selectedCourseId || !state.selectedSeatCode || !state.currentUser) return;
  
  const courseId = state.selectedCourseId;
  const seatCode = state.selectedSeatCode;
  const userId = state.currentUser.id;
  const userName = state.currentUser.name;
  
  // Double check if someone else reserved it in the meantime (concurrency control simulation)
  const isOccupied = state.reservations.some(
    r => r.courseId === courseId && r.seatCode === seatCode && r.userId !== userId
  );
  
  if (isOccupied) {
    showToast('예약 실패', '실시간 예약 중 타 학생이 먼저 좌석을 선점하였습니다. 다른 좌석을 골라주세요.', 'error');
    state.selectedSeatCode = null;
    renderSeatMap();
    return;
  }
  
  // Check if student already has a reservation for this course (update or insert)
  const existingIndex = state.reservations.findIndex(
    r => r.courseId === courseId && r.userId === userId
  );
  
  let msg = '';
  if (existingIndex !== -1) {
    const oldSeat = state.reservations[existingIndex].seatCode;
    state.reservations[existingIndex].seatCode = seatCode;
    state.reservations[existingIndex].reservedAt = new Date().toISOString();
    msg = `예약 변경 완료! 좌석이 ${oldSeat}에서 ${seatCode}로 성공적으로 변경되었습니다.`;
  } else {
    state.reservations.push({
      courseId,
      seatCode,
      userId,
      userName,
      reservedAt: new Date().toISOString()
    });
    msg = `${seatCode} 좌석 예약이 성공적으로 확정되었습니다!`;
  }
  
  saveData('ss_reservations', state.reservations);
  clearHoldingTimer();
  
  showToast('예약 완료', msg, 'success');
  
  // Reset selection states
  state.selectedSeatCode = null;
  
  // Back to dashboard
  showView('view-student');
}

// ==================== 10. ADMIN & PROFESSOR DASHBOARD ====================
function initAdminView() {
  if (!state.currentUser || (state.currentUser.role !== 'admin' && state.currentUser.role !== 'professor')) {
    showView('view-login');
    return;
  }
  
  // Filter courses depending on role
  let selectableCourses = Object.keys(state.courses);
  if (state.currentUser.role === 'professor') {
    selectableCourses = state.currentUser.courses;
  }
  
  // Fill selector
  el.adminCourseSelector.innerHTML = '';
  selectableCourses.forEach(cId => {
    const course = state.courses[cId];
    const option = document.createElement('option');
    option.value = cId;
    option.textContent = `${course.name} (${course.classroom})`;
    el.adminCourseSelector.appendChild(option);
  });
  
  // Auto select first course
  if (selectableCourses.length > 0) {
    if (!state.adminSelectedCourseId || !selectableCourses.includes(state.adminSelectedCourseId)) {
      state.adminSelectedCourseId = selectableCourses[0];
    }
    el.adminCourseSelector.value = state.adminSelectedCourseId;
  }
  
  // Clear inspector state
  state.adminSelectedSeatCode = null;
  el.adminSeatInspectDetail.style.display = 'none';
  el.adminSeatInspectEmpty.style.display = 'block';
  
  renderAdminStatsAndGrid();
}

function renderAdminStatsAndGrid() {
  const courseId = state.adminSelectedCourseId;
  const course = state.courses[courseId];
  if (!course) return;
  
  const layout = course.layout;
  
  // Calculations
  const courseReservations = state.reservations.filter(r => r.courseId === courseId);
  const reservedCount = courseReservations.length;
  
  // Subtract aisles from total seats calculation
  const totalGridSeats = layout.rows * layout.cols;
  const aisleSeatsCount = layout.aisles.length * layout.rows;
  const netSeats = totalGridSeats - aisleSeatsCount;
  
  const brokenCount = layout.brokenSeats.length;
  const activeReservableSeats = netSeats - brokenCount;
  
  // Update UI Stats
  el.statReservedCount.textContent = `${reservedCount}명`;
  el.statBrokenCount.textContent = `${brokenCount}석`;
  
  const ratio = activeReservableSeats > 0 ? Math.round((reservedCount / activeReservableSeats) * 100) : 0;
  el.statRatioValue.textContent = `${ratio}%`;
  el.statRatioBar.style.width = `${ratio}%`;
  
  // Render Grid
  el.adminSeatGrid.innerHTML = '';
  el.adminSeatGrid.style.setProperty('--grid-cols', layout.cols);
  
  const rowLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  
  for (let r = 0; r < layout.rows; r++) {
    const rowLetter = rowLetters.charAt(r);
    
    for (let c = 1; c <= layout.cols; c++) {
      const seatCode = `${rowLetter}${c}`;
      const seatEl = document.createElement('div');
      
      if (layout.aisles.includes(c)) {
        seatEl.className = 'seat aisle';
        el.adminSeatGrid.appendChild(seatEl);
        continue;
      }
      
      seatEl.textContent = seatCode;
      
      const reservation = courseReservations.find(res => res.seatCode === seatCode);
      const isBroken = layout.brokenSeats.includes(seatCode);
      const isPremium = layout.premiumSeats.includes(seatCode);
      const isInspected = state.adminSelectedSeatCode === seatCode;
      
      if (isBroken) {
        seatEl.className = 'seat broken';
      } else if (reservation) {
        seatEl.className = 'seat occupied';
      } else if (isPremium) {
        seatEl.className = 'seat premium';
      } else {
        seatEl.className = 'seat available';
      }
      
      if (isInspected) {
        seatEl.classList.add('selected');
      }
      
      // Admin click on seat to Inspect
      seatEl.onclick = () => {
        inspectSeat(seatCode, reservation, isBroken);
      };
      
      el.adminSeatGrid.appendChild(seatEl);
    }
  }
}

function inspectSeat(seatCode, reservation, isBroken) {
  state.adminSelectedSeatCode = seatCode;
  
  // Visual select ring updates
  renderAdminStatsAndGrid();
  
  el.adminSeatInspectEmpty.style.display = 'none';
  el.adminSeatInspectDetail.style.display = 'block';
  el.inspectSeatCode.textContent = seatCode;
  
  if (isBroken) {
    el.inspectSeatStatus.innerHTML = `<span class="badge badge-danger">잠금(비활성)</span>`;
    el.inspectUserRow.style.display = 'none';
    el.inspectTimeRow.style.display = 'none';
    el.adminForceCancelBtn.disabled = true;
    el.adminToggleLockBtn.textContent = '좌석 제한 해제';
  } else if (reservation) {
    el.inspectSeatStatus.innerHTML = `<span class="badge badge-success">예약 완료</span>`;
    el.inspectUserRow.style.display = 'flex';
    el.inspectUserInfo.textContent = `${reservation.userName} (${reservation.userId})`;
    
    el.inspectTimeRow.style.display = 'flex';
    const date = new Date(reservation.reservedAt);
    el.inspectTimeInfo.textContent = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
    
    el.adminForceCancelBtn.disabled = false;
    el.adminToggleLockBtn.textContent = '좌석 이용 잠금';
  } else {
    el.inspectSeatStatus.innerHTML = `<span class="badge badge-primary">예약 가능</span>`;
    el.inspectUserRow.style.display = 'none';
    el.inspectTimeRow.style.display = 'none';
    el.adminForceCancelBtn.disabled = true;
    el.adminToggleLockBtn.textContent = '좌석 이용 잠금';
  }
}

function adminForceCancel() {
  if (!state.adminSelectedCourseId || !state.adminSelectedSeatCode) return;
  
  const courseId = state.adminSelectedCourseId;
  const seatCode = state.adminSelectedSeatCode;
  
  const index = state.reservations.findIndex(r => r.courseId === courseId && r.seatCode === seatCode);
  if (index !== -1) {
    const removed = state.reservations.splice(index, 1);
    saveData('ss_reservations', state.reservations);
    
    showToast('예약 해제', `좌석 ${seatCode}의 예약을 강제 해제했습니다.`, 'warning');
    
    // Clear inspector & refresh
    state.adminSelectedSeatCode = null;
    el.adminSeatInspectDetail.style.display = 'none';
    el.adminSeatInspectEmpty.style.display = 'block';
    renderAdminStatsAndGrid();
  }
}

function adminToggleSeatLock() {
  if (!state.adminSelectedCourseId || !state.adminSelectedSeatCode) return;
  
  const courseId = state.adminSelectedCourseId;
  const seatCode = state.adminSelectedSeatCode;
  const course = state.courses[courseId];
  
  const isBroken = course.layout.brokenSeats.includes(seatCode);
  
  if (isBroken) {
    // Unlock
    course.layout.brokenSeats = course.layout.brokenSeats.filter(s => s !== seatCode);
    showToast('잠금 해제', `좌석 ${seatCode}을 이제 정상 예약할 수 있습니다.`, 'success');
  } else {
    // Lock (cancel reservation if exists first)
    const resIndex = state.reservations.findIndex(r => r.courseId === courseId && r.seatCode === seatCode);
    if (resIndex !== -1) {
      state.reservations.splice(resIndex, 1);
      saveData('ss_reservations', state.reservations);
    }
    
    course.layout.brokenSeats.push(seatCode);
    showToast('좌석 잠금', `좌석 ${seatCode}을 예약 제한 상태로 설정했습니다.`, 'warning');
  }
  
  // Save course configuration update
  saveData('ss_courses', state.courses);
  
  // Refresh inspector & grid
  const updatedReservation = state.reservations.find(r => r.courseId === courseId && r.seatCode === seatCode);
  inspectSeat(seatCode, updatedReservation, course.layout.brokenSeats.includes(seatCode));
}

function adminToggleCourseStatus() {
  if (!state.adminSelectedCourseId) return;
  
  const course = state.courses[state.adminSelectedCourseId];
  if (course.status === 'reservable') {
    course.status = 'closed';
    showToast('상태 변경', `[${course.name}]의 좌석 예약을 마감 처리했습니다.`, 'warning');
  } else {
    course.status = 'reservable';
    showToast('상태 변경', `[${course.name}]의 좌석 예약을 오픈했습니다.`, 'success');
  }
  
  saveData('ss_courses', state.courses);
  renderAdminStatsAndGrid();
}

function adminResetAllReservations() {
  if (!state.adminSelectedCourseId) return;
  const course = state.courses[state.adminSelectedCourseId];
  
  if (confirm(`진짜로 [${course.name}] 과목의 모든 좌석 예약 데이터를 초기화하시겠습니까? (복구 불가능)`)) {
    state.reservations = state.reservations.filter(r => r.courseId !== state.adminSelectedCourseId);
    saveData('ss_reservations', state.reservations);
    
    showToast('전체 초기화', `[${course.name}]의 모든 예약을 초기화했습니다.`, 'danger');
    
    state.adminSelectedSeatCode = null;
    el.adminSeatInspectDetail.style.display = 'none';
    el.adminSeatInspectEmpty.style.display = 'block';
    
    renderAdminStatsAndGrid();
  }
}

// ==================== 11. BIND ALL EVENT LISTENERS ====================
function bindEvents() {
  // Theme Switching
  el.themeToggle.addEventListener('click', toggleTheme);
  
  // Demo Login Quick-Fill
  el.demoItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      const pw = e.currentTarget.getAttribute('data-pw');
      el.usernameInput.value = id;
      el.passwordInput.value = pw;
      showToast('입력 도움', '체험 계정 정보가 입력되었습니다.', 'info');
    });
  });
  
  // Login Form Submission
  el.loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    login(el.usernameInput.value, el.passwordInput.value);
  });
  
  // Logout
  el.logoutBtn.addEventListener('click', logout);
  
  // Student - Back from Seat Selection
  el.backToDashboardBtn.addEventListener('click', () => {
    state.selectedSeatCode = null;
    clearHoldingTimer();
    showView('view-student');
  });
  
  el.cancelReservationModeBtn.addEventListener('click', () => {
    state.selectedSeatCode = null;
    clearHoldingTimer();
    showView('view-student');
  });
  
  // Student - Seat Reservation Confirm
  el.confirmReservationBtn.addEventListener('click', confirmReservation);
  
  // Admin - Selector Course Change
  el.adminCourseSelector.addEventListener('change', (e) => {
    state.adminSelectedCourseId = e.target.value;
    state.adminSelectedSeatCode = null;
    el.adminSeatInspectDetail.style.display = 'none';
    el.adminSeatInspectEmpty.style.display = 'block';
    renderAdminStatsAndGrid();
  });
  
  // Admin - Actions
  el.adminForceCancelBtn.addEventListener('click', adminForceCancel);
  el.adminToggleLockBtn.addEventListener('click', adminToggleSeatLock);
  el.adminToggleCourseStatus.addEventListener('click', adminToggleCourseStatus);
  el.adminResetAllReservations.addEventListener('click', adminResetAllReservations);
}

// ==================== 12. APP INITIALIZATION ====================
window.addEventListener('DOMContentLoaded', () => {
  initLocalStorage();
  initTheme();
  bindEvents();
  checkActiveSession();
});
