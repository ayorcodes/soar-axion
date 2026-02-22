(function () {
  const API_BASE = 'http://localhost:5111/api';
  const OUTPUT = document.getElementById('output');
  const AUTH_STATUS = document.getElementById('authStatus');
  const STATUS_TEXT = document.getElementById('statusText');
  const STATUS_DOT = document.getElementById('statusDot');
  const LOGOUT_BTN = document.getElementById('logoutBtn');

  function getToken() {
    return localStorage.getItem('shortToken') || localStorage.getItem('longToken') || '';
  }

  function setTokens(data) {
    if (data.longToken) localStorage.setItem('longToken', data.longToken);
    if (data.shortToken) localStorage.setItem('shortToken', data.shortToken);
    if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
    updateAuthUI(true);
  }

  function clearAuth() {
    localStorage.removeItem('longToken');
    localStorage.removeItem('shortToken');
    localStorage.removeItem('user');
    updateAuthUI(false);
  }

  function updateAuthUI(loggedIn) {
    if (loggedIn) {
      AUTH_STATUS.classList.add('logged-in');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      STATUS_TEXT.textContent = user.username || user.email || 'Logged in';
      LOGOUT_BTN.style.display = 'inline-block';
    } else {
      AUTH_STATUS.classList.remove('logged-in');
      STATUS_TEXT.textContent = 'Not logged in';
      LOGOUT_BTN.style.display = 'none';
    }
  }

  function escapeHtml(s) {
    if (s == null) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function renderDetailCard(title, obj) {
    if (!obj || typeof obj !== 'object') return '';
    const keys = Object.keys(obj).filter(k => obj[k] !== undefined && obj[k] !== null && k !== 'password');
    if (keys.length === 0) return '';
    const rows = keys.map(k => {
      const v = obj[k];
      const val = typeof v === 'object' ? JSON.stringify(v) : String(v);
      return `<div class="detail-row"><span class="key">${escapeHtml(k)}</span><span class="value">${escapeHtml(val)}</span></div>`;
    }).join('');
    return `<div class="detail-card">${title ? `<div class="detail-row"><span class="key"></span><span class="value"><strong>${escapeHtml(title)}</strong></span></div>` : ''}${rows}</div>`;
  }

  function renderTable(items, columns) {
    if (!Array.isArray(items) || items.length === 0) return '';
    const first = items[0];
    const cols = columns || (typeof first === 'object' && first !== null ? Object.keys(first) : []);
    if (cols.length === 0) return '';
    const thead = '<thead><tr>' + cols.map(c => `<th>${escapeHtml(String(c))}</th>`).join('') + '</tr></thead>';
    const tbody = '<tbody>' + items.map(row => {
      return '<tr>' + cols.map(c => {
        const v = row[c];
        const val = v === undefined || v === null ? '—' : (typeof v === 'object' ? JSON.stringify(v) : String(v));
        return `<td>${escapeHtml(val)}</td>`;
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    return '<div class="table-wrap"><table>' + thead + tbody + '</table></div>';
  }

  function setOutput(data, isError) {
    const wrap = document.createElement('div');
    wrap.className = 'response-ui';

    if (isError || (data && data.ok === false)) {
      const msg = data?.message || data?.error || (Array.isArray(data?.errors) ? data.errors.join(', ') : (data?.errors || 'Request failed'));
      wrap.innerHTML = `<div class="banner error">${escapeHtml(String(msg))}</div>`;
      if (data?.errors && !Array.isArray(data.errors) && typeof data.errors === 'object') {
        wrap.innerHTML += renderDetailCard('Details', data.errors);
      }
    } else if (data && data.ok === true && data.data !== undefined) {
      const d = data.data;
      wrap.innerHTML = '<div class="banner success">Success</div>';

      if (d.user && (d.longToken || d.shortToken)) {
        wrap.innerHTML += renderDetailCard('User', d.user);
        wrap.innerHTML += '<p class="meta">Tokens saved. You are logged in.</p>';
      } else if (d.schools && Array.isArray(d.schools)) {
        wrap.innerHTML += renderTable(d.schools, ['id', 'name', 'email', 'status']);
        wrap.innerHTML += `<p class="meta">Total: ${d.total ?? d.schools.length}</p>`;
      } else if (d.classrooms && Array.isArray(d.classrooms)) {
        wrap.innerHTML += renderTable(d.classrooms, ['id', 'schoolId', 'name', 'grade', 'capacity', 'status']);
        wrap.innerHTML += `<p class="meta">Total: ${d.total ?? d.classrooms.length}</p>`;
      } else if (d.students && Array.isArray(d.students)) {
        wrap.innerHTML += renderTable(d.students, ['id', 'studentNumber', 'firstName', 'lastName', 'schoolId', 'status']);
        wrap.innerHTML += `<p class="meta">Total: ${d.total ?? d.students.length}</p>`;
      } else if (d.transferHistory && Array.isArray(d.transferHistory)) {
        wrap.innerHTML += renderTable(d.transferHistory, ['fromSchool', 'toSchool', 'fromClassroom', 'toClassroom', 'date', 'reason']);
        wrap.innerHTML += `<p class="meta">Transfer history</p>`;
      } else if (d.history && Array.isArray(d.history)) {
        wrap.innerHTML += renderTable(d.history, ['fromSchool', 'toSchool', 'fromClassroom', 'toClassroom', 'date', 'reason']);
        wrap.innerHTML += `<p class="meta">Transfer history</p>`;
      } else if (Array.isArray(d)) {
        wrap.innerHTML += renderTable(d);
      } else if (d && typeof d === 'object') {
        wrap.innerHTML += renderDetailCard('', d);
      }
    } else if (data && data.message) {
      wrap.innerHTML = `<div class="banner success">${escapeHtml(data.message)}</div>`;
    } else {
      wrap.innerHTML = '<p class="response-placeholder">Perform an action to see the result here.</p>';
    }

    OUTPUT.innerHTML = '';
    OUTPUT.appendChild(wrap);
  }

  async function api(method, path, body, useToken = true) {
    const url = path.startsWith('http') ? path : `${API_BASE}/${path}`;
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (useToken) {
      const token = getToken();
      if (token) opts.headers.token = token;
    }
    if (body && method !== 'GET') opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({ ok: false, message: res.statusText }));
    return data;
  }

  function getQuery(path, params) {
    const q = new URLSearchParams(params).toString();
    return q ? `${path}?${q}` : path;
  }

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
    });
  });

  updateAuthUI(!!getToken());
  LOGOUT_BTN.addEventListener('click', () => {
    clearAuth();
    setOutput({ message: 'Logged out. Tokens cleared.' }, false);
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { usernameOrEmail: fd.get('usernameOrEmail'), password: fd.get('password') };
    setOutput({ message: 'Signing in…' }, false);
    const data = await api('POST', 'auth/login', body, false);
    if (data.ok && data.data) {
      setTokens(data.data);
      setOutput(data, false);
    } else {
      setOutput(data, true);
    }
  });

  document.getElementById('listSchoolsBtn').addEventListener('click', async () => {
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', getQuery('school/listSchools', {}));
    setOutput(data, !data.ok);
  });
  document.getElementById('getSchoolBtn').addEventListener('click', async () => {
    const schoolId = document.querySelector('#createSchoolForm input[name="schoolId"]').value;
    if (!schoolId) {
      setOutput({ error: 'Enter School ID first' }, true);
      return;
    }
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', getQuery('school/getSchool', { schoolId }));
    setOutput(data, !data.ok);
  });
  document.getElementById('createSchoolForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      name: fd.get('name'),
      email: fd.get('email'),
      address: fd.get('address') || undefined,
      phone: fd.get('phone') || undefined,
    };
    setOutput({ message: 'Creating…' }, false);
    const data = await api('POST', 'school/createSchool', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('updateSchoolForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { schoolId: fd.get('schoolId') };
    if (fd.get('name')) body.name = fd.get('name');
    if (fd.get('email')) body.email = fd.get('email');
    if (fd.get('address')) body.address = fd.get('address');
    if (fd.get('phone')) body.phone = fd.get('phone');
    if (fd.get('status')) body.status = fd.get('status');
    setOutput({ message: 'Updating…' }, false);
    const data = await api('POST', 'school/updateSchool', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('deleteSchoolBtn').addEventListener('click', async () => {
    const schoolId = document.querySelector('#createSchoolForm input[name="schoolId"]').value || document.querySelector('#updateSchoolForm input[name="schoolId"]').value;
    if (!schoolId) {
      setOutput({ error: 'Enter School ID first' }, true);
      return;
    }
    setOutput({ message: 'Deleting…' }, false);
    const data = await api('POST', 'school/deleteSchool', { schoolId });
    setOutput(data, !data.ok);
  });

  document.getElementById('listClassroomsBtn').addEventListener('click', async () => {
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', 'classroom/listClassrooms');
    setOutput(data, !data.ok);
  });
  document.getElementById('getClassroomBtn').addEventListener('click', async () => {
    const classroomId = document.querySelector('#createClassroomForm input[name="classroomId"]').value;
    if (!classroomId) {
      setOutput({ error: 'Enter Classroom ID first' }, true);
      return;
    }
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', getQuery('classroom/getClassroom', { classroomId }));
    setOutput(data, !data.ok);
  });
  document.getElementById('createClassroomForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      schoolId: fd.get('schoolId'),
      name: fd.get('name'),
      grade: fd.get('grade') || undefined,
      capacity: parseInt(fd.get('capacity'), 10) || 30,
      roomNumber: fd.get('roomNumber') || undefined,
    };
    setOutput({ message: 'Creating…' }, false);
    const data = await api('POST', 'classroom/createClassroom', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('getClassroomCapacityBtn').addEventListener('click', async () => {
    const classroomId = document.querySelector('#createClassroomForm input[name="classroomId"]').value;
    if (!classroomId) {
      setOutput({ error: 'Enter Classroom ID first' }, true);
      return;
    }
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', getQuery('classroom/getClassroomCapacity', { classroomId }));
    setOutput(data, !data.ok);
  });
  document.getElementById('updateClassroomForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { classroomId: fd.get('classroomId') };
    if (fd.get('name')) body.name = fd.get('name');
    if (fd.get('grade')) body.grade = fd.get('grade');
    if (fd.get('capacity')) body.capacity = parseInt(fd.get('capacity'), 10);
    if (fd.get('roomNumber')) body.roomNumber = fd.get('roomNumber');
    if (fd.get('status')) body.status = fd.get('status');
    setOutput({ message: 'Updating…' }, false);
    const data = await api('POST', 'classroom/updateClassroom', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('deleteClassroomBtn').addEventListener('click', async () => {
    const classroomId = document.querySelector('#createClassroomForm input[name="classroomId"]').value || document.querySelector('#updateClassroomForm input[name="classroomId"]').value;
    if (!classroomId) {
      setOutput({ error: 'Enter Classroom ID first' }, true);
      return;
    }
    setOutput({ message: 'Deleting…' }, false);
    const data = await api('POST', 'classroom/deleteClassroom', { classroomId });
    setOutput(data, !data.ok);
  });

  document.getElementById('listStudentsBtn').addEventListener('click', async () => {
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', 'student/listStudents');
    setOutput(data, !data.ok);
  });
  document.getElementById('getStudentBtn').addEventListener('click', async () => {
    const studentId = document.querySelector('#createStudentForm input[name="studentId"]').value;
    if (!studentId) {
      setOutput({ error: 'Enter Student ID first' }, true);
      return;
    }
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', getQuery('student/getStudent', { studentId }));
    setOutput(data, !data.ok);
  });
  document.getElementById('createStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      schoolId: fd.get('schoolId'),
      studentNumber: fd.get('studentNumber'),
      firstName: fd.get('firstName'),
      lastName: fd.get('lastName'),
      dateOfBirth: fd.get('dateOfBirth'),
    };
    setOutput({ message: 'Creating…' }, false);
    const data = await api('POST', 'student/createStudent', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('getStudentHistoryBtn').addEventListener('click', async () => {
    const studentId = document.querySelector('#createStudentForm input[name="studentId"]').value;
    if (!studentId) {
      setOutput({ error: 'Enter Student ID first' }, true);
      return;
    }
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', getQuery('student/getStudentHistory', { studentId }));
    setOutput(data, !data.ok);
  });
  document.getElementById('updateStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { studentId: fd.get('studentId') };
    if (fd.get('firstName')) body.firstName = fd.get('firstName');
    if (fd.get('lastName')) body.lastName = fd.get('lastName');
    if (fd.get('dateOfBirth')) body.dateOfBirth = fd.get('dateOfBirth');
    if (fd.get('status')) body.status = fd.get('status');
    setOutput({ message: 'Updating…' }, false);
    const data = await api('POST', 'student/updateStudent', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('enrollStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { studentId: fd.get('studentId'), classroomId: fd.get('classroomId') };
    setOutput({ message: 'Enrolling…' }, false);
    const data = await api('POST', 'student/enrollStudent', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('transferStudentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { studentId: fd.get('studentId') };
    if (fd.get('toSchoolId')) body.toSchoolId = fd.get('toSchoolId');
    if (fd.get('toClassroomId')) body.toClassroomId = fd.get('toClassroomId');
    if (fd.get('reason')) body.reason = fd.get('reason');
    setOutput({ message: 'Transferring…' }, false);
    const data = await api('POST', 'student/transferStudent', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('deleteStudentBtn').addEventListener('click', async () => {
    const studentId = document.querySelector('#createStudentForm input[name="studentId"]').value || document.querySelector('#updateStudentForm input[name="studentId"]').value || document.querySelector('#enrollStudentForm input[name="studentId"]').value || document.querySelector('#transferStudentForm input[name="studentId"]').value;
    if (!studentId) {
      setOutput({ error: 'Enter Student ID first' }, true);
      return;
    }
    setOutput({ message: 'Deleting…' }, false);
    const data = await api('POST', 'student/deleteStudent', { studentId });
    setOutput(data, !data.ok);
  });

  document.getElementById('getProfileBtn').addEventListener('click', async () => {
    setOutput({ message: 'Loading…' }, false);
    const data = await api('GET', 'user/getProfile');
    setOutput(data, !data.ok);
  });
  document.getElementById('createUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {
      username: fd.get('username'),
      email: fd.get('email'),
      password: fd.get('password'),
      role: fd.get('role'),
      schoolId: fd.get('schoolId') || undefined,
    };
    setOutput({ message: 'Creating…' }, false);
    const data = await api('POST', 'user/createUser', body);
    setOutput(data, !data.ok);
  });
  document.getElementById('updateProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = {};
    if (fd.get('username')) body.username = fd.get('username');
    if (fd.get('email')) body.email = fd.get('email');
    if (Object.keys(body).length === 0) {
      setOutput({ error: 'Enter username or email to update' }, true);
      return;
    }
    setOutput({ message: 'Updating…' }, false);
    const data = await api('POST', 'user/updateProfile', body);
    setOutput(data, !data.ok);
  });
})();
