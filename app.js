// =============================
// Configurações & Utilidades
// =============================
const LS_KEY = 'pokeTaskUsersV1';

const CHAINS = {
  bulbasaur: ['Bulbasaur', 'Ivysaur', 'Venusaur'],
  charmander: ['Charmander', 'Charmeleon', 'Charizard'],
  squirtle: ['Squirtle', 'Wartortle', 'Blastoise'],
};

// IDs oficiais dos sprites da PokeAPI
const SPRITE_ID = {
  Bulbasaur: 1,
  Ivysaur: 2,
  Venusaur: 3,
  Charmander: 4,
  Charmeleon: 5,
  Charizard: 6,
  Squirtle: 7,
  Wartortle: 8,
  Blastoise: 9,
};

function spriteUrl(name) {
  const id = SPRITE_ID[name];
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Erro ao carregar LocalStorage', e);
    return [];
  }
}

function saveState(state) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

function calcStage(totalPoints) {
  return Math.min(Math.floor(totalPoints / 100), 2); // 0,1,2
}

function currentPokemon(user) {
  const chain = CHAINS[user.starter];
  const stage = calcStage(user.totalPoints || 0);
  return chain[stage];
}

function nextProgress(user) {
  const stage = calcStage(user.totalPoints || 0);
  if (stage >= 2) return 100; // completo
  const progress = (user.totalPoints || 0) % 100;
  return progress;
}

// =============================
// Estado & Elementos
// =============================
let USERS = loadState();

const elFormUsuario = document.getElementById('form-usuario');
const elNome = document.getElementById('nome');
const elStarter = document.getElementById('starter');
const elTabelaBody = document.getElementById('usuarios-body');

const elModalTarefa = document.getElementById('modal-tarefa');
const elFormTarefa = document.getElementById('form-tarefa');
const elDescricao = document.getElementById('descricao');
const elPontos = document.getElementById('pontos');
const elBtnCancelarTarefa = document.getElementById('btn-cancelar');

const elModalLista = document.getElementById('modal-lista-tarefas');
const elListaTarefas = document.getElementById('lista-tarefas');
const elTarefasUsuarioNome = document.getElementById('tarefas-usuario-nome');
const elBtnFecharLista = document.getElementById('btn-fechar-lista');

const elBtnExport = document.getElementById('btn-export');
const elInputImport = document.getElementById('input-import');

let currentUserForTask = null; // id do usuário para o modal

// =============================
// Renderização da Tabela
// =============================
function render() {
  saveState(USERS);
  elTabelaBody.innerHTML = '';

  if (USERS.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.style.textAlign = 'center';
    td.style.color = '#aab3c5';
    td.textContent = 'Nenhum usuário cadastrado. Adicione o primeiro acima!';
    tr.appendChild(td);
    elTabelaBody.appendChild(tr);
    return;
  }

  USERS.forEach((user) => {
    const tr = document.createElement('tr');

    const tdNome = document.createElement('td');
    tdNome.textContent = user.name;

    const tdPokemon = document.createElement('td');
    const poke = currentPokemon(user);
    tdPokemon.className = 'pokemon';
    tdPokemon.innerHTML = `
      <img alt="${poke}" src="${spriteUrl(poke)}" />
      <div>
        <div>${poke}</div>
        <small class="badge">Inicial: ${CHAINS[user.starter][0]}</small>
      </div>
    `;

    const tdStage = document.createElement('td');
    const stage = calcStage(user.totalPoints || 0);
    tdStage.innerHTML = `<span class="badge">${stage}/2</span>`;

    const tdPontos = document.createElement('td');
    tdPontos.textContent = `${user.totalPoints || 0}`;

    const tdProg = document.createElement('td');
    const pct = Math.round((Math.min(nextProgress(user), 100) / 100) * 100);
    tdProg.innerHTML = `
      <div class="progress" title="${pct}% para próxima evolução">
        <span style="width:${pct}%"></span>
      </div>
    `;

    const tdTarefas = document.createElement('td');
    tdTarefas.innerHTML = `
      <span class="badge">${user.tasks.length} tarefas</span>
    `;

    const tdAcoes = document.createElement('td');
    tdAcoes.className = 'actions';

    const btnAddTask = document.createElement('button');
    btnAddTask.className = 'btn primary';
    btnAddTask.textContent = 'Adicionar Tarefa';
    btnAddTask.addEventListener('click', () => openTaskModal(user.id));

    const btnVer = document.createElement('button');
    btnVer.className = 'btn';
    btnVer.textContent = 'Ver Tarefas';
    btnVer.addEventListener('click', () => openTaskList(user.id));

    const btnZerar = document.createElement('button');
    btnZerar.className = 'btn';
    btnZerar.textContent = 'Zerar Pontos';
    btnZerar.addEventListener('click', () => {
      if (!confirm(`Zerar pontos de ${user.name}?`)) return;
      user.totalPoints = 0;
      render();
    });

    const btnExcluir = document.createElement('button');
    btnExcluir.className = 'btn danger';
    btnExcluir.textContent = 'Excluir';
    btnExcluir.addEventListener('click', () => deleteUser(user.id));

    tdAcoes.append(btnAddTask, btnVer, btnZerar, btnExcluir);

    tr.append(tdNome, tdPokemon, tdStage, tdPontos, tdProg, tdTarefas, tdAcoes);
    elTabelaBody.appendChild(tr);
  });
}

// =============================
// Usuários
// =============================
elFormUsuario.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = elNome.value.trim();
  const starter = elStarter.value;
  if (!name) return;

  USERS.push({
    id: uid(),
    name,
    starter, // bulbasaur | charmander | squirtle
    tasks: [],
    totalPoints: 0,
  });

  elFormUsuario.reset();
  render();
});

function deleteUser(id) {
  const user = USERS.find((u) => u.id === id);
  if (!user) return;
  if (!confirm(`Excluir usuário ${user.name}?`)) return;
  USERS = USERS.filter((u) => u.id !== id);
  render();
}

// =============================
// Tarefas
// =============================
function openTaskModal(userId) {
  currentUserForTask = userId;
  elDescricao.value = '';
  elPontos.value = '10';
  elModalTarefa.showModal();
}

elBtnCancelarTarefa.addEventListener('click', (e) => {
  e.preventDefault();
  elModalTarefa.close('cancel');
});

elFormTarefa.addEventListener('submit', (e) => {
  e.preventDefault();
  const user = USERS.find((u) => u.id === currentUserForTask);
  if (!user) return;

  const desc = elDescricao.value.trim();
  const pts = parseInt(elPontos.value, 10);
  if (!desc || isNaN(pts) || pts <= 0) return;

  user.tasks.push({ id: uid(), desc, points: pts, date: new Date().toISOString() });
  user.totalPoints = (user.totalPoints || 0) + pts;

  elModalTarefa.close('ok');
  render();
});

function openTaskList(userId) {
  const user = USERS.find((u) => u.id === userId);
  if (!user) return;
  elTarefasUsuarioNome.textContent = user.name;
  elListaTarefas.innerHTML = '';

  if (user.tasks.length === 0) {
    const li = document.createElement('li');
    li.style.color = '#aab3c5';
    li.textContent = 'Nenhuma tarefa registrada ainda.';
    elListaTarefas.appendChild(li);
  } else {
    user.tasks
      .slice()
      .reverse()
      .forEach((t) => {
        const li = document.createElement('li');
        const left = document.createElement('div');
        left.style.flex = '1';
        left.innerHTML = `<strong>${t.desc}</strong><br/><small>${new Date(t.date).toLocaleString()} • ${t.points} pts</small>`;

        const btnDel = document.createElement('button');
        btnDel.className = 'btn danger';
        btnDel.textContent = 'Remover';
        btnDel.addEventListener('click', () => {
          if (!confirm('Remover esta tarefa?')) return;
          // Remover e retirar pontos correspondentes
          const idx = user.tasks.findIndex((x) => x.id === t.id);
          if (idx >= 0) {
            user.totalPoints = Math.max(0, (user.totalPoints || 0) - user.tasks[idx].points);
            user.tasks.splice(idx, 1);
            openTaskList(userId); // re-render modal
            render(); // re-render tabela
          }
        });

        li.append(left, btnDel);
        elListaTarefas.appendChild(li);
      });
  }

  elModalLista.showModal();
}

elBtnFecharLista.addEventListener('click', () => elModalLista.close());

// =============================
// Exportar / Importar
// =============================
elBtnExport.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(USERS, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pokemon-tarefas.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

elInputImport.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  try {
    const data = JSON.parse(text);
    if (!Array.isArray(data)) throw new Error('Formato inválido');
    // validação simples
    data.forEach((u) => {
      if (!u.id) u.id = uid();
      if (!u.name) throw new Error('Usuário sem nome');
      if (!CHAINS[u.starter]) throw new Error('Starter inválido');
      if (!Array.isArray(u.tasks)) u.tasks = [];
      if (typeof u.totalPoints !== 'number') u.totalPoints = 0;
    });
    USERS = data;
    render();
    alert('Importação concluída!');
  } catch (err) {
    console.error(err);
    alert('Falha ao importar arquivo. Verifique o formato.');
  } finally {
    e.target.value = '';
  }
});

// =============================
// Inicialização
// =============================
document.addEventListener('DOMContentLoaded', () => {
  render();
});
