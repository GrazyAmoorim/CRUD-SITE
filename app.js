// ============================================================
// Estado e textos
// ============================================================
const ROTULOS = {
  tipo: { filme: 'Filme', serie: 'Série', livro: 'Livro' },
  status: { quero: 'Quero ver/ler', em_andamento: 'Lendo/assistindo', concluido: 'Concluído' }
};

let itens = [];
let editandoId = null;

const $ = (id) => document.getElementById(id);
const form = $('form'), campoTitulo = $('titulo'), campoTipo = $('tipo'), campoStatus = $('status');
const campoNota = $('nota'), blocoNota = $('campo-nota'), campoComentario = $('comentario');
const botaoSalvar = $('salvar'), botaoCancelar = $('cancelar'), filtro = $('filtro');
const lista = $('lista'), aviso = $('aviso'), contagem = $('contagem');

// ============================================================
// Comunicação com o back end (CRUD via API REST)
// ============================================================
async function api(metodo, id, corpo) {
  const url = id ? `${API_URL}?id=${id}` : API_URL;
  const resposta = await fetch(url, {
    method: metodo,
    headers: corpo ? { 'Content-Type': 'application/json' } : {},
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  if (resposta.status === 204) return null;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(dados.erro || 'Falha na requisição.');
  return dados;
}

const listarTitulos = () => api('GET');                       // READ
const criarTitulo = (d) => api('POST', null, d);              // CREATE
const editarTitulo = (id, d) => api('PUT', id, d);            // UPDATE
const apagarTitulo = (id) => api('DELETE', id);               // DELETE

// ============================================================
// Tela (tudo com textContent, sem innerHTML)
// ============================================================
function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  n.append(...filhos);
  return n;
}

function mostrarErro(msg) { aviso.textContent = msg; aviso.hidden = false; }
function limparErro() { aviso.hidden = true; }

async function executar(acao) {
  limparErro();
  try { await acao(); } catch (e) {
    mostrarErro(e instanceof TypeError
      ? 'Não foi possível falar com o servidor. Confira a URL em config.js e sua conexão.'
      : `Algo deu errado: ${e.message}`);
  }
}

function estrelas(nota) {
  return el('span', { class: 'estrelas', role: 'img', 'aria-label': `Nota ${nota} de 5` },
    '★'.repeat(nota) + '☆'.repeat(5 - nota));
}

function cartao(t) {
  return el('article', { class: 'item', 'data-status': t.status },
    el('h3', {}, t.titulo),
    el('p', { class: 'meta' }, `${ROTULOS.tipo[t.tipo]} · ${ROTULOS.status[t.status]}`),
    t.nota ? estrelas(t.nota) : '',
    t.comentario ? el('p', { class: 'comentario' }, t.comentario) : '',
    el('div', { class: 'acoes' },
      el('button', { type: 'button', class: 'sec mini', onclick: () => iniciarEdicao(t) }, 'Editar'),
      el('button', { type: 'button', class: 'perigo mini', onclick: () => excluir(t) }, 'Excluir')
    )
  );
}

function desenhar() {
  const visiveis = filtro.value === 'todos' ? itens : itens.filter((t) => t.status === filtro.value);
  contagem.textContent = `(${visiveis.length})`;
  lista.replaceChildren(...(visiveis.length
    ? visiveis.map(cartao)
    : [el('p', { class: 'vazio' }, itens.length
        ? 'Nada com esse status. Troque o filtro ou adicione um título.'
        : 'Sua lista está vazia. Adicione o primeiro título ao lado.')]));
}

async function carregar() {
  await executar(async () => { itens = await listarTitulos(); desenhar(); });
}

// ============================================================
// Formulário (criar e editar)
// ============================================================
function atualizarNota() {
  const concluido = campoStatus.value === 'concluido';
  blocoNota.hidden = !concluido;
  if (!concluido) campoNota.value = '';
}

function sairDaEdicao() {
  editandoId = null;
  form.reset();
  atualizarNota();
  $('titulo-form').textContent = 'Novo título';
  botaoSalvar.textContent = 'Adicionar';
  botaoCancelar.hidden = true;
}

function iniciarEdicao(t) {
  editandoId = t.id;
  campoTitulo.value = t.titulo;
  campoTipo.value = t.tipo;
  campoStatus.value = t.status;
  atualizarNota();
  campoNota.value = t.nota ?? '';
  campoComentario.value = t.comentario ?? '';
  $('titulo-form').textContent = 'Editar título';
  botaoSalvar.textContent = 'Salvar alterações';
  botaoCancelar.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  campoTitulo.focus();
}

async function excluir(t) {
  if (!confirm(`Excluir "${t.titulo}"?`)) return;
  await executar(async () => {
    await apagarTitulo(t.id);
    if (editandoId === t.id) sairDaEdicao();
    await carregar();
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const dados = {
    titulo: campoTitulo.value.trim(),
    tipo: campoTipo.value,
    status: campoStatus.value,
    nota: campoNota.value ? Number(campoNota.value) : null,
    comentario: campoComentario.value.trim()
  };
  botaoSalvar.disabled = true;
  await executar(async () => {
    if (editandoId) await editarTitulo(editandoId, dados);
    else await criarTitulo(dados);
    sairDaEdicao();
    await carregar();
  });
  botaoSalvar.disabled = false;
});

campoStatus.addEventListener('change', atualizarNota);
botaoCancelar.addEventListener('click', sairDaEdicao);
filtro.addEventListener('change', desenhar);

atualizarNota();
carregar();