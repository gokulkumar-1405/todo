(function(){
  var STORAGE_KEY = 'todo-app-tasks';
  var tasks = [];
  var filter = 'all';

  var listEl = document.getElementById('task-list');
  var formEl = document.getElementById('add-form');
  var inputEl = document.getElementById('new-task');
  var filtersEl = document.getElementById('filters');
  var activeBadge = document.getElementById('active-badge');
  var doneBadge = document.getElementById('done-badge');
  var clearBtn = document.getElementById('clear-completed');
  var footerRow = document.getElementById('footer-row');
  var dateFullEl = document.getElementById('date-full');

  function uid(){
    return Date.now().toString(36) + Math.random().toString(36).slice(2,7);
  }

  function checkIcon(){
    return '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  }
  function editIcon(){
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>';
  }
  function trashIcon(){
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
  }
  function emptyIcon(){
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>';
  }

  function loadTasks(){
    try{
      var raw = window.localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
    }catch(e){
      tasks = [];
    }
  }

  function saveTasks(){
    try{
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }catch(e){
      console.error('Could not save tasks:', e);
    }
  }

  function addTask(text){
    text = text.trim();
    if(!text) return;
    tasks.unshift({ id: uid(), text: text, completed: false, createdAt: Date.now() });
    saveTasks();
    render();
  }

  function toggleTask(id){
    var t = tasks.find(function(x){ return x.id === id; });
    if(t){ t.completed = !t.completed; saveTasks(); render(); }
  }

  function deleteTask(id){
    var li = listEl.querySelector('[data-id="' + id + '"]');
    if(li){
      li.classList.add('removing');
      setTimeout(function(){
        tasks = tasks.filter(function(x){ return x.id !== id; });
        saveTasks();
        render();
      }, 180);
    }else{
      tasks = tasks.filter(function(x){ return x.id !== id; });
      saveTasks();
      render();
    }
  }

  function updateTaskText(id, newText){
    newText = newText.trim();
    var t = tasks.find(function(x){ return x.id === id; });
    if(!t) return;
    if(newText) t.text = newText;
    saveTasks();
    render();
  }

  function clearCompleted(){
    tasks = tasks.filter(function(x){ return !x.completed; });
    saveTasks();
    render();
  }

  function getFiltered(){
    if(filter === 'active') return tasks.filter(function(t){ return !t.completed; });
    if(filter === 'completed') return tasks.filter(function(t){ return t.completed; });
    return tasks;
  }

  function escapeHtml(str){
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function render(){
    var total = tasks.length;
    var completed = tasks.filter(function(t){ return t.completed; }).length;
    var active = total - completed;

    activeBadge.textContent = active + ' active';
    doneBadge.textContent = completed + ' completed';
    clearBtn.disabled = completed === 0;
    footerRow.classList.toggle('hidden', total === 0);

    var filtered = getFiltered();

    if(filtered.length === 0){
      var msg = total === 0
        ? { title: 'No tasks yet', sub: 'Add your first task above to get started.' }
        : filter === 'active'
          ? { title: 'All clear', sub: 'Nothing active — everything is done.' }
          : { title: 'Nothing completed', sub: 'Completed tasks will show up here.' };
      listEl.innerHTML = '<li class="empty-state"><div class="glyph">' + emptyIcon() + '</div><p class="title">' + msg.title + '</p><p class="sub">' + msg.sub + '</p></li>';
      return;
    }

    listEl.innerHTML = filtered.map(function(t){
      return '' +
        '<li class="task' + (t.completed ? ' completed' : '') + '" data-id="' + t.id + '">' +
          '<button class="check" data-action="toggle" aria-label="Toggle complete">' + checkIcon() + '</button>' +
          '<div class="task-body">' +
            '<div class="task-text" data-action="edit-start">' + escapeHtml(t.text) + '</div>' +
          '</div>' +
          '<div class="task-actions">' +
            '<button class="icon-btn" data-action="edit-start" aria-label="Edit">' + editIcon() + '</button>' +
            '<button class="icon-btn danger" data-action="delete" aria-label="Delete">' + trashIcon() + '</button>' +
          '</div>' +
        '</li>';
    }).join('');
  }

  function startEdit(li, id){
    var t = tasks.find(function(x){ return x.id === id; });
    if(!t) return;
    var bodyDiv = li.querySelector('.task-text');
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    input.value = t.text;
    input.maxLength = 200;
    bodyDiv.replaceWith(input);
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);

    var finished = false;
    function commit(){
      if(finished) return;
      finished = true;
      updateTaskText(id, input.value);
    }
    function cancel(){
      if(finished) return;
      finished = true;
      render();
    }
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); commit(); }
      if(e.key === 'Escape'){ e.preventDefault(); cancel(); }
    });
  }

  // Delegated event listener — handles all current and future task items
  listEl.addEventListener('click', function(e){
    var actionEl = e.target.closest('[data-action]');
    if(!actionEl) return;
    var li = e.target.closest('.task');
    if(!li) return;
    var id = li.getAttribute('data-id');
    var action = actionEl.getAttribute('data-action');

    if(action === 'toggle') toggleTask(id);
    else if(action === 'delete') deleteTask(id);
    else if(action === 'edit-start') startEdit(li, id);
  });

  formEl.addEventListener('submit', function(e){
    e.preventDefault();
    addTask(inputEl.value);
    inputEl.value = '';
    inputEl.focus();
  });

  filtersEl.addEventListener('click', function(e){
    var btn = e.target.closest('.filter-btn');
    if(!btn) return;
    filter = btn.getAttribute('data-filter');
    Array.prototype.forEach.call(filtersEl.querySelectorAll('.filter-btn'), function(b){
      b.classList.toggle('active', b === btn);
    });
    render();
  });

  clearBtn.addEventListener('click', clearCompleted);

  dateFullEl.textContent = new Date().toLocaleDateString(undefined, { day:'numeric', month:'short', year:'numeric' });

  loadTasks();
  render();
})();
