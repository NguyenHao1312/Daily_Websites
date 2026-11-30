/* =================================================
   To-Do List — Clean Architectural DOM & LocalStorage
   ================================================= */
(() => {
    'use strict';

    const STORAGE_KEY = 'daynight_todos';
    const todoBtn = document.getElementById('todoBtn');
    const todoCountBadge = document.getElementById('todoCountBadge');
    const overlay = document.getElementById('todoOverlay');
    const panel = document.getElementById('todoPanel');
    const closeBtn = document.getElementById('todoClose');
    const minimizeBtn = document.getElementById('todoMinimize');
    const input = document.getElementById('todoInput');
    const addBtn = document.getElementById('todoAdd');

    const listUpNext = document.getElementById('todoListUpNext');
    const listCompleted = document.getElementById('todoListCompleted');
    const upNextCountEl = document.getElementById('upNextCount');
    const completedCountEl = document.getElementById('completedCount');
    const progressStatsEl = document.getElementById('todoProgressStats');
    const progressFillEl = document.getElementById('todoProgressFill');
    const filterBar = document.getElementById('todoFilterBar');
    const clearDoneBtn = document.getElementById('todoClearDone');

    if (!panel) return;
    let todos = [];
    let activeFilter = 'all';

    function syncTodoMinIcon(isMin) {
        if (!minimizeBtn) return;
        const minIc = minimizeBtn.querySelector('.icon-min');
        const maxIc = minimizeBtn.querySelector('.icon-max');
        if (minIc && maxIc) {
            minIc.style.display = isMin ? 'none' : 'block';
            maxIc.style.display = isMin ? 'block' : 'none';
        } else {
            minimizeBtn.textContent = isMin ? '+' : '−';
        }
    }

    function openPanel() {
        panel.classList.remove('minimized');
        syncTodoMinIcon(false);
        panel.classList.add('open');
        panel.setAttribute('aria-hidden', 'false');
        overlay?.classList.add('open');
        setTimeout(() => {
            try { input?.focus({ preventScroll: true }); } catch {}
        }, 280);
    }

    function closePanel() {
        panel.classList.remove('open', 'minimized');
        panel.setAttribute('aria-hidden', 'true');
        overlay?.classList.remove('open');
        syncTodoMinIcon(false);
    }

    todoBtn?.addEventListener('click', openPanel);
    overlay?.addEventListener('click', closePanel);
    closeBtn?.addEventListener('click', closePanel);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && panel.classList.contains('open')) closePanel();
    });

    minimizeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        const isMin = panel.classList.toggle('minimized');
        syncTodoMinIcon(isMin);
        minimizeBtn.title = isMin ? 'Expand To-Do' : 'Minimize To-Do';
        overlay?.classList.toggle('open', !isMin);
    });

    panel.addEventListener('click', () => {
        if (panel.classList.contains('minimized')) {
            panel.classList.remove('minimized');
            syncTodoMinIcon(false);
            overlay?.classList.add('open');
        }
    });

    function saveLocal() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch {}
    }

    function loadLocal() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) todos = JSON.parse(raw);
        } catch { todos = []; }
    }

    const DEFAULT_SEED_TASKS = [
        { id: 1, text: "Finish the landing page", tag: "Design", subtitle: "Your next focus", done: false },
        { id: 2, text: "Read 10 pages", tag: "Personal", subtitle: "A little every day", done: false },
        { id: 3, text: "Plan tomorrow's priorities", tag: "Planning", subtitle: "Before you log off", done: false },
        { id: 4, text: "Take a mindful break", tag: "Wellbeing", subtitle: "Just 5 minutes", done: false },
        { id: 5, text: "Clear the desk", tag: "Environment", subtitle: "A fresh start", done: true }
    ];

    function addTodo(text) {
        const trimmed = text.trim();
        if (!trimmed) return;
        let tag = "Focus", subtitle = "Your next focus";
        const lower = trimmed.toLowerCase();
        if (lower.includes('read') || lower.includes('book') || lower.includes('study')) {
            tag = "Personal"; subtitle = "A little every day";
        } else if (lower.includes('plan') || lower.includes('email') || lower.includes('schedule')) {
            tag = "Planning"; subtitle = "Before you log off";
        } else if (lower.includes('break') || lower.includes('relax') || lower.includes('walk') || lower.includes('water')) {
            tag = "Wellbeing"; subtitle = "Just 5 minutes";
        } else if (lower.includes('design') || lower.includes('landing') || lower.includes('ui') || lower.includes('code')) {
            tag = "Design"; subtitle = "Your next focus";
        }

        todos.unshift({ id: Date.now(), text: trimmed, tag, subtitle, done: false });
        saveLocal();
        render();
    }

    function toggleTodo(id) {
        const item = todos.find(t => t.id === id);
        if (!item) return;
        item.done = !item.done;
        saveLocal();
        render();
    }

    function deleteTodo(id) {
        todos = todos.filter(t => t.id !== id);
        saveLocal();
        render();
    }

    function renderTaskCard(task) {
        const li = document.createElement('li');
        li.className = 'task-card' + (task.done ? ' done' : '');

        const checkWrap = document.createElement('div');
        checkWrap.className = 'task-checkbox-wrap';
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.className = 'task-check';
        check.checked = Boolean(task.done);
        check.setAttribute('aria-label', `Mark "${task.text}" as ${task.done ? 'incomplete' : 'done'}`);
        check.addEventListener('change', () => toggleTodo(task.id));
        checkWrap.appendChild(check);

        const content = document.createElement('div');
        content.className = 'task-content';
        const title = document.createElement('div');
        title.className = 'task-title';
        title.textContent = task.text;
        const meta = document.createElement('div');
        meta.className = 'task-meta';
        meta.textContent = `${task.tag || 'Task'} · ${task.subtitle || 'Everyday'}`;
        content.append(title, meta);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'task-delete-btn';
        delBtn.title = 'Delete task';
        delBtn.setAttribute('aria-label', `Delete ${task.text}`);
        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('width', '12');
        svg.setAttribute('height', '12');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', 'M4 4l8 8M12 4l-8 8');
        svg.appendChild(path);
        delBtn.appendChild(svg);
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteTodo(task.id);
        });

        li.append(checkWrap, content, delBtn);
        return li;
    }

    function render() {
        if (!listUpNext || !listCompleted) return;
        listUpNext.replaceChildren();
        listCompleted.replaceChildren();

        const upNextTasks = todos.filter(t => !t.done && (activeFilter === 'all' || t.tag === activeFilter));
        const completedTasks = todos.filter(t => t.done && (activeFilter === 'all' || t.tag === activeFilter));
        const totalUpNextCount = todos.filter(t => !t.done).length;
        const totalCompletedCount = todos.filter(t => t.done).length;
        const upCountStr = String(upNextTasks.length).padStart(2, '0');

        if (upNextCountEl) upNextCountEl.textContent = upCountStr;
        if (todoCountBadge) todoCountBadge.textContent = String(totalUpNextCount).padStart(2, '0');
        if (completedCountEl) completedCountEl.textContent = String(completedTasks.length).padStart(2, '0');

        const lang = window.appLanguage || 'en';
        const filterDict = {
            en: { all: 'All', Design: 'Design', Personal: 'Personal', Planning: 'Planning', Wellbeing: 'Wellbeing', Focus: 'Focus', clear: 'Clear' },
            vi: { all: 'Tất cả', Design: 'Thiết kế', Personal: 'Cá nhân', Planning: 'Kế hoạch', Wellbeing: 'Thư giãn', Focus: 'Tập trung', clear: 'Dọn sạch' },
            th: { all: 'ทั้งหมด', Design: 'ดีไซน์', Personal: 'ส่วนตัว', Planning: 'วางแผน', Wellbeing: 'พักผ่อน', Focus: 'โฟกัส', clear: 'ล้าง' }
        };
        const fLabels = filterDict[lang] || filterDict.en;
        filterBar?.querySelectorAll('.todo-filter-btn').forEach(btn => {
            const fKey = btn.dataset.filter || 'all';
            if (fLabels[fKey]) btn.textContent = fLabels[fKey];
            btn.classList.toggle('active', fKey === activeFilter);
        });
        if (clearDoneBtn) {
            clearDoneBtn.textContent = fLabels.clear;
            clearDoneBtn.disabled = totalCompletedCount === 0;
        }
        const emptyUp = {
            en: 'All clear for now. Take a deep breath.',
            vi: 'Hiện không có việc gì. Hít một hơi thật sâu nào.',
            th: 'ทุกอย่างเรียบร้อย พักหายใจสักครู่'
        };
        const emptyComp = {
            en: 'No completed tasks yet.',
            vi: 'Chưa có việc nào hoàn thành.',
            th: 'ยังไม่มีงานที่เสร็จสิ้น'
        };

        if (upNextTasks.length === 0) {
            const empty = document.createElement('li');
            empty.style.cssText = 'padding:12px;text-align:center;font-size:0.75rem;color:rgba(255,255,255,0.45);';
            empty.textContent = emptyUp[lang] || emptyUp.en;
            listUpNext.appendChild(empty);
        } else {
            upNextTasks.forEach(task => listUpNext.appendChild(renderTaskCard(task)));
        }

        if (completedTasks.length === 0) {
            const empty = document.createElement('li');
            empty.style.cssText = 'padding:10px;text-align:center;font-size:0.72rem;color:rgba(255,255,255,0.35);';
            empty.textContent = emptyComp[lang] || emptyComp.en;
            listCompleted.appendChild(empty);
        } else {
            completedTasks.forEach(task => listCompleted.appendChild(renderTaskCard(task)));
        }

        const total = todos.length;
        const done = totalCompletedCount;
        if (progressStatsEl) {
            if (lang === 'vi') progressStatsEl.textContent = `${done} / ${total} hoàn thành`;
            else if (lang === 'th') progressStatsEl.textContent = `เสร็จสิ้น ${done} จาก ${total}`;
            else progressStatsEl.textContent = `${done} of ${total} done`;
        }
        if (progressFillEl) {
            const percent = total > 0 ? Math.round((done / total) * 100) : 0;
            progressFillEl.style.width = `${percent}%`;
        }
    }

    addBtn?.addEventListener('click', () => {
        if (input) { addTodo(input.value); input.value = ''; }
    });
    input?.addEventListener('keydown', e => {
        if (e.key === 'Enter') { addTodo(input.value); input.value = ''; }
    });

    filterBar?.addEventListener('click', (e) => {
        const btn = e.target.closest('.todo-filter-btn');
        if (!btn) return;
        activeFilter = btn.dataset.filter || 'all';
        render();
    });

    clearDoneBtn?.addEventListener('click', () => {
        const hadCompleted = todos.some(t => t.done);
        if (!hadCompleted) return;
        todos = todos.filter(t => !t.done);
        saveLocal();
        render();
        const msg = window.getAppToastText?.('toastTodoCleared', 'Completed tasks cleared');
        if (msg) window.showHudToast?.(msg);
    });

    loadLocal();
    if (todos.length === 0) {
        todos = [...DEFAULT_SEED_TASKS];
        saveLocal();
    }
    render();
    window.addEventListener('appLanguageChanged', render);
})();
