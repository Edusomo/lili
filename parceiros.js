
window.PARC = { Coco:{nome:'Diego',servico:'Coco'}, Pastel:{nome:'Daniel',servico:'Pastel'}, Gelo:{nome:'Luís',servico:'Gelo'} };
try {
  const c = JSON.parse(localStorage.getItem('parceiroConfig') || 'null');
  if (c && Object.keys(c).length) window.PARC = c;
} catch (e) {}
if (PARC.Gelo && PARC.Gelo.tipos === undefined) {
  let p = { Cubo: 10, Triturado: 35 };
  try { p = JSON.parse(localStorage.getItem('parceiroPrecosGelo')) || p; } catch (e) {}
  PARC.Gelo.tipos = [{ nome: 'Cubo', preco: p.Cubo }, { nome: 'Triturado', preco: p.Triturado }];
}
window.isDual = k => !!(PARC[k] && PARC[k].tipos);
window.prepararTiposAdicao = k => {
  ['cubo', 'triturado'].forEach((id, i) => {
    const tipo = PARC[k].tipos[i];
    document.querySelector(`label[for="add-gelo-${id}-qtd"]`).textContent = 'Qtd ' + tipo.nome;
    document.querySelector(`label[for="add-gelo-${id}-preco"]`).textContent = 'Preço ' + tipo.nome;
    document.getElementById(`add-gelo-${id}-preco`).value = Number(tipo.preco).toFixed(2);
  });
};
window.prepararTiposEdicao = k => {
  const grupo = document.getElementById('edit-tipo-gelo-group');
  grupo.querySelector('.form-label').textContent = 'Tipo';
  grupo.querySelectorAll('input[name="edit-tipo-gelo"]').forEach((r, i) => {
    r.value = PARC[k].tipos[i].nome;
    r.parentElement.lastChild.textContent = ' ' + r.value;
  });
};
window.chaveParceiro = nome => Object.keys(PARC).find(k => PARC[k].nome === nome) || '';


// Utility: produce a local YYYY-MM-DD string for date inputs (avoids UTC shift)
function formatDateInput(d) {
  const date = d instanceof Date ? d : new Date(d);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

document.addEventListener('DOMContentLoaded', function() {
  renderParceiroCards();
  renderVendasDia();
  // Alternância de abas
  document.querySelectorAll('.btn-export-dropdown').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      // Fecha todos os outros menus primeiro
      document.querySelectorAll('.export-menu').forEach(menu => menu.style.display = 'none');
      // Abre o menu relacionado ao botão clicado
      const menu = btn.nextElementSibling;
      if (menu) {
        menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
      }
    });
  });

  document.querySelectorAll('.btn-export-excel').forEach(btn => {
  btn.addEventListener('click', function(e) {
    e.stopPropagation(); // Impede o fechamento do menu antes do download
    const parceiro = btn.getAttribute('data-parceiro');
    let csv = 'Parceiro,Data,Quantidade,Preço,Observação,Tipo\n';
    function timeOf(d) { const t = new Date(d); return isNaN(t) ? 0 : t.getTime(); }
    if (isDual(parceiro)) {
      const regs = (registrosParceiros[parceiro] || []).slice().sort((a,b) => timeOf(b.data) - timeOf(a.data));
      regs.forEach(reg => {
        csv += `${PARC[parceiro].servico} - ${PARC[parceiro].nome}${reg.pago ? ' (pago)' : ''},"${reg.data || ''}",${reg.quantidade || ''},${reg.preco || ''},"${(reg.observacao||'').replace(/"/g,'""')}","${reg.tipo || ''}"\n`;
      });
    } else {
      const regs = (registrosParceiros[parceiro] || []).slice().sort((a,b) => timeOf(b.data) - timeOf(a.data));
      regs.forEach(reg => {
        csv += `${PARC[parceiro].servico} - ${PARC[parceiro].nome}${reg.pago ? ' (pago)' : ''},"${reg.data || ''}",${reg.quantidade || ''},${reg.preco || ''},"${(reg.observacao||'').replace(/"/g,'""')}",\n`;
      });
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const dateStr = formatDateInput(new Date());
    a.download = `${PARC[parceiro].servico}-${PARC[parceiro].nome}-${dateStr}.csv`;
    a.click();
    // Fecha o menu após o clique
    btn.parentElement.style.display = 'none';
  });
});

  // Fecha o menu ao clicar fora
  document.addEventListener('click', function() {
    document.querySelectorAll('.export-menu').forEach(menu => menu.style.display = 'none');
  });

  // Botão flutuante de adicionar parceiro
document.getElementById('fab-add-parceiro').onclick = function() {
  const form = document.getElementById('form-add-parceiro');
  form.reset();
  const select = document.getElementById('add-parceiro-select');
  select.value = chaveParceiro(parceiroSelecionado) || Object.keys(PARC)[0];
  document.getElementById('modal-add-parceiro-title').textContent = 'Adicionar Registro';
  document.getElementById('add-parceiro-data').value = formatDateInput(new Date());

  // Atualiza campos conforme o parceiro padrão
  if (isDual(select.value)) {
    document.getElementById('add-parceiro-tipo-gelo-group').style.display = 'none'; // Ocultar radios antigos
    document.getElementById('add-parceiro-gelo-fields').style.display = '';
    document.getElementById('add-parceiro-quantidade-group').style.display = 'none';
    document.getElementById('add-parceiro-preco-group').style.display = 'none';
    prepararTiposAdicao(document.getElementById('add-parceiro-select').value);
  } else {
    document.getElementById('add-parceiro-tipo-gelo-group').style.display = 'none';
    document.getElementById('add-parceiro-gelo-fields').style.display = 'none';
    document.getElementById('add-parceiro-quantidade-group').style.display = '';
    document.getElementById('add-parceiro-preco-group').style.display = '';
    document.getElementById('add-parceiro-preco').value = (precosParceiros[select.value] || 0).toFixed(2);
  }

  document.getElementById('modal-add-parceiro').classList.remove('hidden');
  document.getElementById('modal-add-parceiro').style.display = 'flex';
};

// Botões "+" dos blocos de parceiros
document.querySelectorAll('.btn-parceiro-add').forEach(btn => {
  btn.onclick = function() {
    document.getElementById('form-add-parceiro').reset();
    // Define o parceiro conforme o botão clicado
    const parceiro = btn.getAttribute('data-parceiro');
    document.getElementById('add-parceiro-select').value = parceiro;
    document.getElementById('modal-add-parceiro-title').textContent = 'Adicionar Registro';
    document.getElementById('add-parceiro-data').value = formatDateInput(new Date());
    // Dispara o evento change para atualizar preço e campos
    document.getElementById('add-parceiro-select').dispatchEvent(new Event('change'));
    document.getElementById('modal-add-parceiro').classList.remove('hidden');
    document.getElementById('modal-add-parceiro').style.display = 'flex';
  }
});

  // Dados dos parceiros
  let precoPadraoCoco = 6.00;
  let precoPadraoPastel = 34.00;
  let precoPadraoGeloCubo = 10.00;
  let precoPadraoGeloTriturado = 35.00;

  window.registrosParceiros = { Coco: [], Pastel: [], Gelo: [] };
  const savedRegistros = localStorage.getItem('parceiroRegistros');
if (savedRegistros) registrosParceiros = JSON.parse(savedRegistros);

if (!savedRegistros) {
  // Exemplo inicial para novos usuários
  registrosParceiros.Coco.unshift({
    data: "2025-01-01",
    quantidade: 1,
    preco: 6.00,
    observacao: ""
  });
  registrosParceiros.Pastel.unshift({
    data: "2025-01-01",
    quantidade: 1,
    preco: 34.00,
    observacao: ""
  });
  registrosParceiros.Gelo.unshift({
    data: "2025-01-01",
    quantidade: 1,
    preco: 35.00,
    observacao: ""
  });
  localStorage.setItem('parceiroRegistros', JSON.stringify(registrosParceiros));
}

window.precosParceiros = { Coco: 6, Pastel: 34 };
window.precosGelo = { Cubo: 10, Triturado: 35 };
const savedPrecos = localStorage.getItem('parceiroPrecos');
if (savedPrecos) precosParceiros = JSON.parse(savedPrecos);

const savedPrecosGelo = localStorage.getItem('parceiroPrecosGelo');
if (savedPrecosGelo) precosGelo = JSON.parse(savedPrecosGelo);
for (const k in PARC) registrosParceiros[k] = registrosParceiros[k] || [];
try {
  const antigos = JSON.parse(localStorage.getItem('parceiroHistorico')) || [];
  const sobra = antigos.filter(p => {
    const k = Object.keys(PARC).find(k => PARC[k].nome === p.nome);
    if (k) registrosParceiros[k].push(...p.registros.map(r => ({ ...r, pago: true })));
    return !k;
  });
  if (antigos.length > sobra.length) {
    localStorage.setItem('parceiroRegistros', JSON.stringify(registrosParceiros));
    localStorage.setItem('parceiroHistorico', JSON.stringify(sobra));
  }
} catch (e) {}

  // Funcionários (novo código)
  let funcionarios = [];
const savedFuncionarios = localStorage.getItem('funcionarios');
if (savedFuncionarios) funcionarios = JSON.parse(savedFuncionarios);

function renderRegistrosTodosParceiros() {
  const ul = document.getElementById('registros-parceiros-todos');
  if (!ul) return;
  ul.innerHTML = '';
  let barra = document.getElementById('paginacao-parceiros');
  if (!barra) {
    barra = document.createElement('div');
    barra.id = 'paginacao-parceiros';
    barra.className = 'pagination';
    ul.after(barra);
  }
  barra.innerHTML = '';

  // Junta todos os registros, adicionando o nome do parceiro
  let todos = [];
  if (parceiroSelecionado) {
    // Filtra apenas o parceiro selecionado
    const parceiro = chaveParceiro(parceiroSelecionado);
    const parceiroNome = parceiroSelecionado;
    (registrosParceiros[parceiro] || []).forEach((reg, i) => {
      todos.unshift({
        ...reg,
        parceiro,
        parceiroNome,
        _originalIdx: i
      });
    });
  } else {
    // Todos os parceiros
    Object.keys(PARC).forEach(parceiro => {
      const parceiroNome = PARC[parceiro].nome;
      (registrosParceiros[parceiro] || []).forEach((reg, i) => {
        todos.unshift({
          ...reg,
          parceiro,
          parceiroNome,
          _originalIdx: i
        });
      });
    });
  }

  // Ordena por data decrescente
  todos.sort((a, b) => {
    const diff = new Date(b.data) - new Date(a.data);
    if (diff !== 0) return diff;
    return a._originalIdx - b._originalIdx; // mais novo em cima (corrigido)
  });

  if (todos.length === 0) {
    const aviso = document.createElement('div');
    aviso.style.cssText = 'text-align:center;color:rgb(19 52 59);font-size:1.7em;padding:32px 0;';
    aviso.innerHTML = '<b>📭 Nenhum registro encontrado</b>';
    ul.appendChild(aviso);
    return;
  }

  // 8 registros por página, como nos funcionários
  if (window._parcFiltro !== parceiroSelecionado) {
    window._parcFiltro = parceiroSelecionado;
    window._parcPagina = 1;
  }
  const paginas = Math.ceil(todos.length / 8);
  const pagina = Math.min(window._parcPagina || 1, paginas);
  window._parcPagina = pagina;
  if (paginas > 1) {
    const botao = (n, texto, extra = '') => `<button type="button" class="pagination__button ${extra}" data-pagina="${n}">${texto}</button>`;
    let html = botao(pagina - 1, '‹');
    for (let n = 1; n <= paginas; n++) {
      if (n === 1 || n === paginas || Math.abs(n - pagina) <= 1) html += botao(n, n, n === pagina ? 'pagination__button--active' : '');
      else if (Math.abs(n - pagina) === 2) html += '<span class="pagination__button">...</span>';
    }
    barra.innerHTML = html + botao(pagina + 1, '›');
    barra.onclick = e => {
      const n = Number(e.target.dataset.pagina);
      if (n < 1 || n > paginas || !n) return;
      window._parcPagina = n;
      renderRegistrosTodosParceiros();
    };
    todos = todos.slice((pagina - 1) * 8, pagina * 8);
  }

  // Agrupa registros por data
  const grupos = {};
  todos.forEach(reg => {
    if (!grupos[reg.data]) grupos[reg.data] = [];
    grupos[reg.data].push(reg);
  });
  // Ordena datas decrescentes
  const datasOrdenadas = Object.keys(grupos).sort((a, b) => new Date(b) - new Date(a));

  datasOrdenadas.forEach(data => {
    const dataFormatada = data.split('-').reverse().join('/');
    // Cabeçalho da data com dia da semana (data numérica primeiro, separado por vírgula)
    const weekdayDate = new Date(data + 'T00:00:00');
    let weekday = '';
    if (!isNaN(weekdayDate)) {
      weekday = weekdayDate.toLocaleDateString('pt-BR', { weekday: 'long' });
      weekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    }
    const header = document.createElement('div');
    header.className = 'registros-group-header';
    header.style = 'margin-top:24px;margin-bottom:8px;font-weight:bold;color:#1976d2;';
    header.textContent = weekday ? `${dataFormatada}, ${weekday}` : dataFormatada;
    ul.appendChild(header);
    // Adiciona os registros desse dia
    grupos[data].forEach(reg => {
      const total = (reg.quantidade * reg.preco).toFixed(2);
      const precoUnit = parseFloat(reg.preco).toFixed(2);
      const quantidade = reg.quantidade;
      const tipo = reg.tipo ? `<div style="font-weight:600;margin-top:4px;">Tipo: <span style="font-weight:bold;">${reg.tipo}</span></div>` : '';
      const obs = reg.observacao ? `<div class="record-item__note">📝 ${escaparHTML(reg.observacao)}</div>` : '';
      const dataFormatada = reg.data ? reg.data.split('-').reverse().join('/') : '';
      let regWeekday = '';
      if (reg.data) {
        const dDate = new Date(reg.data + 'T00:00:00');
        if (!isNaN(dDate)) {
          regWeekday = dDate.toLocaleDateString('pt-BR', { weekday: 'long' });
          regWeekday = regWeekday.charAt(0).toUpperCase() + regWeekday.slice(1);
        }
      }
      const card = document.createElement('div');
      card.className = 'record-item' + (reg.pago ? ' record-item--pago' : '');
      card.innerHTML = `
        <div style="font-size:1.1em;font-weight:500;">
          <span style="color:#1976d2;font-weight:bold;">🤝 ${reg.parceiroNome}</span>
          <span style="color:#888;font-size:0.95em;margin-left:8px;">(${PARC[reg.parceiro].servico})</span>
        </div>
        <div style="font-size:1.1em;font-weight:500;">
          ${quantidade} x R$ ${precoUnit} = <span style="font-size:1.2em;font-weight:bold;${reg.preco < 0 ? 'color:#ff5722;' : ''}">R$ ${total}</span>
        </div>
        ${tipo}
        <div class="record-item__date">📅 ${dataFormatada}${regWeekday ? ', ' + regWeekday : ''}</div>
        ${obs}
        <div class="record-item__actions" style="margin-top:10px;">
          ${reg.pago
            ? `<span class="selo-pago">Pago</span><button class="btn-excluir-parceiro mini-lixo" data-parceiro="${reg.parceiro}" data-idx="${reg._originalIdx}" aria-label="Apagar registro pago">🗑️</button>`
            : `<button class="btn btn--secondary btn-editar" data-parceiro="${reg.parceiro}" data-idx="${reg._originalIdx}">✏️ Editar</button>
          <button class="btn btn--outline btn-excluir-parceiro" data-parceiro="${reg.parceiro}" data-idx="${reg._originalIdx}">🗑️ Excluir</button>`}
        </div>
      `;
      ul.appendChild(card);
    });
  });
}
window.renderRegistrosTodosParceiros = renderRegistrosTodosParceiros;

  atualizarTotalParceiros = () => {
  const totalElemCoco = document.getElementById('total-coco');
const totalElemPastel = document.getElementById('total-pastel');
const totalElemGelo = document.getElementById('total-gelo');
let totalCoco = 0, totalPastel = 0, totalGelo = 0;

if (registrosParceiros.Coco) {
  registrosParceiros.Coco.forEach(reg => {
    const quantidade = parseFloat(reg.quantidade) || 0;
    const preco = parseFloat(reg.preco) || 0;
    totalCoco += quantidade * preco;
  });
}
if (registrosParceiros.Pastel) {
  registrosParceiros.Pastel.forEach(reg => {
    const quantidade = parseFloat(reg.quantidade) || 0;
    const preco = parseFloat(reg.preco) || 0;
    totalPastel += quantidade * preco;
  });
}
if (registrosParceiros.Gelo) {
  registrosParceiros.Gelo.forEach(reg => {
    const quantidade = parseFloat(reg.quantidade) || 0;
    const preco = parseFloat(reg.preco) || 0;
    totalGelo += quantidade * preco;
  });
}
if (totalElemCoco) totalElemCoco.textContent = totalCoco.toLocaleString('pt-BR', {minimumFractionDigits:2});
if (totalElemPastel) totalElemPastel.textContent = totalPastel.toLocaleString('pt-BR', {minimumFractionDigits:2});
if (totalElemGelo) totalElemGelo.textContent = totalGelo.toLocaleString('pt-BR', {minimumFractionDigits:2});

// Atualiza também o total ao lado do nome Coco e Pastel
const headerElemCoco = document.getElementById('total-coco-header');
if (headerElemCoco) headerElemCoco.textContent = `(R$ ${totalCoco.toLocaleString('pt-BR', {minimumFractionDigits:2})})`;
const headerElemPastel = document.getElementById('total-pastel-header');
if (headerElemPastel) headerElemPastel.textContent = `(R$ ${totalPastel.toLocaleString('pt-BR', {minimumFractionDigits:2})})`;
const headerElemGelo = document.getElementById('total-gelo-header');
if (headerElemGelo) headerElemGelo.textContent = `(R$ ${totalGelo.toLocaleString('pt-BR', {minimumFractionDigits:2})})`;
};

  // Inicializa registros
renderParceiroCards();
renderRegistrosTodosParceiros();

  // Exclusão de registros
  let excluirParceiroInfo = null;
  let pagarParceiroInfo = null;
  let idxParaExcluir = null;

  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('btn-excluir-parceiro')) {
      e.preventDefault();
      excluirParceiroInfo = {
        parceiro: e.target.dataset.parceiro,
        idx: parseInt(e.target.dataset.idx, 10)
      };
      document.getElementById('modal-title').textContent = '⚠️ Confirmação';
      document.getElementById('modal-message').textContent = 'Tem certeza que deseja excluir este registro?';
      document.getElementById('confirmation-modal').classList.remove('hidden');
      document.getElementById('confirmation-modal').style.display = 'block';
    } else if (e.target.classList.contains('btn-pago-parceiro')) {
      e.preventDefault();
      const parceiro = e.target.dataset.parceiro;
      pagarParceiroInfo = parceiro;
      document.getElementById('modal-title').textContent = '⚠️ Confirmação';
      document.getElementById('modal-message').textContent = `Tem certeza que deseja marcar tudo como pago? Os registros continuam na lista, em cinza. Parceiro: ${parceiro}.`;
      document.getElementById('confirmation-modal').classList.remove('hidden');
      document.getElementById('confirmation-modal').style.display = 'block';
    } else if (e.target.classList.contains('btn-excluir-venda-dia')) {
      idxParaExcluir = parseInt(e.target.dataset.idx, 10);
      document.getElementById('modal-excluir-venda-dia').classList.remove('hidden');
      document.getElementById('modal-excluir-venda-dia').style.display = 'block';
    }
  });

  window.limparPendenciasParceiros = function() {
    excluirParceiroInfo = null;
    pagarParceiroInfo = null;
    window._parceiroPagoKey = null;
  };

  // Confirma ação de "Pago" OU exclusão
  document.getElementById('modal-confirm').onclick = function() {
    if (excluirParceiroInfo) {
      registrosParceiros[excluirParceiroInfo.parceiro].splice(excluirParceiroInfo.idx, 1);
      salvarParceiros();
      renderParceiroCards();
      renderRegistrosTodosParceiros();
      excluirParceiroInfo = null;
      // Adicione:
      if (window.salaryTracker) window.salaryTracker.showFeedback('🗑️ Registro excluído com sucesso!', 'success');
    } else if (pagarParceiroInfo) {
      (registrosParceiros[pagarParceiroInfo] || []).forEach(r => r.pago = true);
      salvarParceiros();
      renderParceiroCards();
      renderRegistrosTodosParceiros();
      atualizarTotalParceiros();
      // Adicione esta linha:
      if (window.salaryTracker) window.salaryTracker.showFeedback('💰 Registros marcados como pagos!', 'success');
      pagarParceiroInfo = null;
    }

    // --- NOVO: Apagar registros do parceiro ao confirmar "Pago" pelo card ---
    if (window._parceiroPagoKey) {
      (window.registrosParceiros[window._parceiroPagoKey] || []).forEach(r => r.pago = true);
      localStorage.setItem('parceiroRegistros', JSON.stringify(window.registrosParceiros));
      renderParceiroCards();
      renderRegistrosTodosParceiros();
      // Atualize também os blocos de registros, se necessário:
      if (typeof renderRegistros === 'function') renderRegistros(window._parceiroPagoKey);
      if (window.salaryTracker) window.salaryTracker.showFeedback('💰 Registros marcados como pagos!', 'success');
      window._parceiroPagoKey = null;
    }

    document.getElementById('confirmation-modal').classList.add('hidden');
    document.getElementById('confirmation-modal').style.display = 'none';
  };
  // Cancela ação
  document.getElementById('modal-cancel').onclick = function() {
    excluirParceiroInfo = null;
    pagarParceiroInfo = null;
    document.getElementById('confirmation-modal').classList.add('hidden');
    document.getElementById('confirmation-modal').style.display = 'none';
  };

  // Edição de registros
  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('btn-editar')) {
    e.preventDefault();
    const idx = e.target.dataset.idx;
    const parceiro = e.target.dataset.parceiro;
    const registro = registrosParceiros[parceiro][idx];
    editParceiroInfo = { parceiro, idx };

    // Esconde o modal antigo de funcionários, se estiver aberto
    document.getElementById('edit-modal').classList.add('hidden');
    document.getElementById('edit-modal').style.display = 'none';

    // Preenche os campos do modal novo
    document.getElementById('edit-data-parc').value = registro.data;
    document.getElementById('edit-quantidade-parc').value = registro.quantidade;
    document.getElementById('edit-preco-parc').value = registro.preco;
    document.getElementById('edit-observacao-parc').value = registro.observacao || '';

    // Tipo de gelo: só mostra se for Gelo
    const tipoGeloGroup = document.getElementById('edit-tipo-gelo-group');
    if (isDual(parceiro)) {
      prepararTiposEdicao(parceiro);
      tipoGeloGroup.style.display = '';
      // Marca o radio correspondente
      if (registro.tipo) {
        const radios = tipoGeloGroup.querySelectorAll('input[name="edit-tipo-gelo"]');
        radios.forEach(radio => {
          radio.checked = (radio.value === registro.tipo);
        });
      }
    } else {
      tipoGeloGroup.style.display = 'none';
    }

    document.getElementById('edit-modal-parceiro').classList.remove('hidden');
    document.getElementById('edit-modal-parceiro').style.display = 'block';
  }
  });

  // Salvar parceiros (exemplo simplificado, deve ser adaptado para sua lógica)
  window.salvarParceiros = function salvarParceiros() {
    localStorage.setItem('parceiroRegistros', JSON.stringify(registrosParceiros));
    localStorage.setItem('parceiroPrecos', JSON.stringify(precosParceiros));
}

  // Exportar Planilha (Excel)
  document.getElementById('export-parceiros-excel').onclick = function() {
  let csv = 'Parceiro,Data,Quantidade,Preço,Observação,Tipo\n';
  function timeOf(d) { const t = new Date(d); return isNaN(t) ? 0 : t.getTime(); }
  Object.keys(PARC).forEach(parc => {
    if (isDual(parc)) {
      const regs = (registrosParceiros[parc] || []).slice().sort((a,b) => timeOf(b.data) - timeOf(a.data));
      regs.forEach(reg => {
        csv += `${PARC[parc].servico} - ${PARC[parc].nome}${reg.pago ? ' (pago)' : ''},"${reg.data || ''}",${reg.quantidade || ''},${reg.preco || ''},"${(reg.observacao||'').replace(/"/g,'""')}","${reg.tipo || ''}"\n`;
      });
    } else {
      const regs = (registrosParceiros[parc] || []).slice().sort((a,b) => timeOf(b.data) - timeOf(a.data));
      regs.forEach(reg => {
        csv += `${PARC[parc].servico} - ${PARC[parc].nome}${reg.pago ? ' (pago)' : ''},"${reg.data || ''}",${reg.quantidade || ''},${reg.preco || ''},"${(reg.observacao||'').replace(/"/g,'""')}",\n`;
      });
    }
  });
  const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const dateStr = formatDateInput(new Date());
  a.download = `parceiros-${dateStr}.csv`;
  a.click();
};

// Exportar Vendas do Dia com data no nome do arquivo
document.getElementById('export-vendas-dia').onclick = function() {
  let csv = 'Data,Valor,Observação\n';
  // Se houver filtro de data para vendas, usar apenas esses registros
  const exportList = (typeof vendasDiaDateFilter !== 'undefined' && vendasDiaDateFilter) ? vendasDia.filter(v => v.data === vendasDiaDateFilter) : vendasDia.slice();
  // Ordena por data decrescente antes de exportar
  exportList.sort((a,b) => {
    const ta = new Date(a.data); const tb = new Date(b.data);
    const va = isNaN(ta) ? 0 : ta.getTime();
    const vb = isNaN(tb) ? 0 : tb.getTime();
    return vb - va;
  });
  exportList.forEach(v => {
    const obs = (v.obs || '').replace(/"/g, '""');
    const valor = Number(v.valor || 0).toFixed(2).replace('.', ',');
    csv += `"${v.data}","R$ ${valor}","${obs}"\n`;
  });
  const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const fileDate = vendasDiaDateFilter || formatDateInput(new Date());
  a.download = `vendas-dia-${fileDate}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// Edição de registros de parceiros
let editParceiroInfo = null;

document.addEventListener('click', function(e) {
  if (e.target.classList.contains('btn-editar')) {
    e.preventDefault();
    const idx = e.target.dataset.idx;
    const parceiro = e.target.dataset.parceiro;
    const registro = registrosParceiros[parceiro][idx];
    editParceiroInfo = { parceiro, idx };

    // Esconde o modal antigo de funcionários, se estiver aberto
    document.getElementById('edit-modal').classList.add('hidden');
    document.getElementById('edit-modal').style.display = 'none';

    // Preenche os campos do modal novo
    document.getElementById('edit-data-parc').value = registro.data;
    document.getElementById('edit-quantidade-parc').value = registro.quantidade;
    document.getElementById('edit-preco-parc').value = registro.preco;
    document.getElementById('edit-observacao-parc').value = registro.observacao || '';

    // Salvar valores originais para comparação
    editParceiroInfo.originalData = registro.data;
    editParceiroInfo.originalQuantidade = registro.quantidade;
    editParceiroInfo.originalPreco = registro.preco;
    editParceiroInfo.originalObservacao = registro.observacao || '';
    editParceiroInfo.originalTipo = registro.tipo || '';

    // Se for Gelo, marcar o tipo original
    if (isDual(parceiro)) {
      prepararTiposEdicao(parceiro);
      const tipoGeloGroup = document.getElementById('edit-tipo-gelo-group');
      tipoGeloGroup.style.display = '';
      const radios = tipoGeloGroup.querySelectorAll('input[name="edit-tipo-gelo"]');
      radios.forEach(r => r.checked = (r.value === registro.tipo));
    }

    // Desabilitar botão Salvar inicialmente
    const saveBtn = document.querySelector('#edit-form-parceiro button[type="submit"]');
    if (saveBtn) {
      saveBtn.disabled = true;
    }

    // Adicionar listeners para detectar alterações
    const inputs = document.querySelectorAll('#edit-form-parceiro input');
    inputs.forEach(input => {
      input.removeEventListener('input', checkParceiroChanges);
      input.addEventListener('input', checkParceiroChanges);
      input.removeEventListener('change', checkParceiroChanges);
      input.addEventListener('change', checkParceiroChanges);
    });

    document.getElementById('edit-modal-parceiro').classList.remove('hidden');
    document.getElementById('edit-modal-parceiro').style.display = 'block';
  }
});

function checkParceiroChanges() {
  if (!editParceiroInfo) return;
  
  const saveBtn = document.querySelector('#edit-form-parceiro button[type="submit"]');
  if (!saveBtn) return;

  const currentData = document.getElementById('edit-data-parc').value;
  const currentQuantidade = parseFloat(document.getElementById('edit-quantidade-parc').value);
  const currentPreco = parseFloat(document.getElementById('edit-preco-parc').value);
  const currentObservacao = document.getElementById('edit-observacao-parc').value || '';
  
  let currentTipo = editParceiroInfo.originalTipo;
  if (isDual(editParceiroInfo.parceiro)) {
    const tipoRadio = document.querySelector('input[name="edit-tipo-gelo"]:checked');
    currentTipo = tipoRadio ? tipoRadio.value : editParceiroInfo.originalTipo;
  }

  const hasChanges = 
    currentData !== editParceiroInfo.originalData ||
    currentQuantidade !== editParceiroInfo.originalQuantidade ||
    currentPreco !== editParceiroInfo.originalPreco ||
    currentObservacao !== editParceiroInfo.originalObservacao ||
    currentTipo !== editParceiroInfo.originalTipo;

  saveBtn.disabled = !hasChanges;
}

// Fechar modal de edição do parceiro ao clicar fora
document.querySelector('#edit-modal-parceiro .modal__overlay').onclick = function(e) {
  if (e.target === this) {
    editParceiroInfo = null;
    document.getElementById('edit-modal-parceiro').classList.add('hidden');
    document.getElementById('edit-modal-parceiro').style.display = 'none';
  }
};

// Cancelar edição
document.getElementById('edit-cancel-parc').onclick = function() {
  editParceiroInfo = null;
  document.getElementById('edit-modal-parceiro').classList.add('hidden');
  document.getElementById('edit-modal-parceiro').style.display = 'none';
};

// Salvar edição
document.getElementById('edit-form-parceiro').onsubmit = function(ev) {
    ev.preventDefault();
    if (!editParceiroInfo) return;
    const { parceiro, idx } = editParceiroInfo;
    const registro = registrosParceiros[parceiro][idx];
    registro.data = document.getElementById('edit-data-parc').value;
    registro.quantidade = parseFloat(document.getElementById('edit-quantidade-parc').value);
    registro.preco = parseFloat(document.getElementById('edit-preco-parc').value);
    registro.observacao = document.getElementById('edit-observacao-parc').value;
    // Atualize o tipo de gelo ANTES de salvar e renderizar
    if (isDual(parceiro)) {
      const tipoRadio = document.querySelector('input[name="edit-tipo-gelo"]:checked');
      if (tipoRadio) registro.tipo = tipoRadio.value;
    }
    salvarParceiros();
    renderParceiroCards();
    renderRegistrosTodosParceiros();
    document.getElementById('edit-modal-parceiro').classList.add('hidden');
    document.getElementById('edit-modal-parceiro').style.display = 'none';
    editParceiroInfo = null;
    if (window.salaryTracker) window.salaryTracker.showFeedback('✏️ Registro editado com sucesso!', 'success');
};

// Abrir modal de configuração
function aplicarNomesParceiros() {
  const select = document.getElementById('add-parceiro-select');
  select.innerHTML = Object.entries(PARC).map(([k, p]) => `<option value="${k}">${p.servico} - ${p.nome}</option>`).join('');
  const sub = document.getElementById('parceiros-subtitulo');
  if (sub && parceiroSelecionado) sub.textContent = `Registros de ${parceiroSelecionado}`;
}
aplicarNomesParceiros();

const modalConfig = document.getElementById('modal-config-parceiros');
const campo = (rotulo, atributos, valor) => `<label>${rotulo}<input class="form-control" ${atributos} value="${valor}"></label>`;

function blocoConfig(k, p) {
  const texto = (rotulo, nome, v) => campo(rotulo, `data-campo="${nome}" maxlength="20"`, v || '');
  const preco = (rotulo, nome, v) => campo(rotulo, `type="number" step="0.01" min="0" data-campo="${nome}"`, Number(v || 0).toFixed(2));
  const [a, b] = p.tipos || [{ nome: 'Opção 1', preco: precosParceiros[k] }, { nome: 'Opção 2', preco: 0 }];
  document.getElementById('cfg-lista').insertAdjacentHTML('beforeend', `<fieldset class="cfg-parc" data-key="${k}">
    ${texto('Nome', 'nome', p.nome)}${texto('Produto', 'servico', p.servico)}
    <label class="cfg-dual"><input type="checkbox" data-campo="dual" ${p.tipos ? 'checked' : ''}> Duas opções de produto</label>
    <div class="cfg-um" ${p.tipos ? 'hidden' : ''}>${preco('Preço (R$)', 'preco', precosParceiros[k])}</div>
    <div class="cfg-dois" ${p.tipos ? '' : 'hidden'}>${texto('Opção 1', 'tipo1', a.nome)}${preco('Preço 1 (R$)', 'preco1', a.preco)}${texto('Opção 2', 'tipo2', b.nome)}${preco('Preço 2 (R$)', 'preco2', b.preco)}</div>
    <button type="button" class="cfg-remover">Remover parceiro</button>
  </fieldset>`);
}
const fecharConfig = () => { modalConfig.classList.add('hidden'); modalConfig.style.display = 'none'; };

document.getElementById('btn-config-parceiros').onclick = function() {
  document.getElementById('cfg-lista').innerHTML = '';
  Object.entries(PARC).forEach(([k, p]) => blocoConfig(k, p));
  modalConfig.classList.remove('hidden');
  modalConfig.style.display = 'flex';
};
document.getElementById('cancelar-config-parceiros').onclick = fecharConfig;
document.getElementById('cfg-adicionar').onclick = function() {
  blocoConfig('P' + Date.now(), { nome: '', servico: '' });
  const novo = document.getElementById('cfg-lista').lastElementChild;
  novo.scrollIntoView?.();
  novo.querySelector('input').focus();
};
document.getElementById('cfg-lista').onclick = function(e) {
  const bloco = e.target.closest('fieldset');
  if (!bloco) return;
  if (e.target.dataset.campo === 'dual') {
    bloco.querySelector('.cfg-um').hidden = e.target.checked;
    bloco.querySelector('.cfg-dois').hidden = !e.target.checked;
  }
  if (!e.target.classList.contains('cfg-remover')) return;
  if (document.querySelectorAll('#cfg-lista fieldset').length === 1) return alert('Mantenha pelo menos um parceiro.');
  const total = (registrosParceiros[bloco.dataset.key] || []).length;
  if (total && !confirm(`Este parceiro tem ${total} registro(s), que serão apagados ao salvar. Remover?`)) return;
  bloco.remove();
};

document.getElementById('form-config-parceiros').onsubmit = function(e) {
  e.preventDefault();
  const novo = {}, precos = {};
  let incompleto = false;
  document.querySelectorAll('#cfg-lista fieldset').forEach(bloco => {
    const k = bloco.dataset.key, v = {};
    bloco.querySelectorAll('input').forEach(i => v[i.dataset.campo] = i.type === 'checkbox' ? i.checked : i.value.replace(/[<>"'&\\`]/g, '').trim());
    novo[k] = { nome: v.nome, servico: v.servico, tipos: v.dual ? [{ nome: v.tipo1, preco: +v.preco1 || 0 }, { nome: v.tipo2, preco: +v.preco2 || 0 }] : null };
    precos[k] = +v.preco || 0;
    if (v.dual && (!v.tipo1 || !v.tipo2 || v.tipo1 === v.tipo2)) incompleto = true;
  });
  if (incompleto) return alert('Dê nomes diferentes às duas opções.');
  const nomes = Object.values(novo).map(p => p.nome.toLowerCase());
  if (Object.values(novo).some(p => !p.nome || !p.servico) || new Set(nomes).size < nomes.length) return alert('Preencha nome e produto, sem repetir nomes.');
  const chaveAtual = chaveParceiro(parceiroSelecionado);
  for (const k in precos) {
    if (!novo[k].tipos) precosParceiros[k] = precos[k];
    registrosParceiros[k] = registrosParceiros[k] || [];
  }
  for (const k in PARC) if (!novo[k]) { delete PARC[k]; delete precosParceiros[k]; delete registrosParceiros[k]; }
  Object.assign(PARC, novo);
  localStorage.setItem('parceiroConfig', JSON.stringify(PARC));
  parceirosList.length = 0;
  parceirosList.push(...Object.keys(PARC).map(key => ({ key, ...PARC[key] })));
  if (parceiroSelecionado) parceiroSelecionado = (PARC[chaveAtual] || Object.values(PARC)[0]).nome;
  aplicarNomesParceiros();
  salvarParceiros();
  renderParceiroCards();
  renderRegistrosTodosParceiros();
  fecharConfig();
  window.salaryTracker?.showFeedback('💾 Parceiros atualizados!', 'success');
};

// Define a data de hoje nos inputs de data ao carregar a página
document.querySelectorAll('.parceiro-form input[type="date"]').forEach(input => {
  const hoje = new Date();
  input.value = formatDateInput(hoje);
});

// Ao carregar a página, defina o preço padrão conforme o tipo selecionado
const geloForm = document.querySelector('form[data-parceiro="Gelo"]');
if (geloForm) {
  const checked = geloForm.querySelector('input[name="tipo-gelo"]:checked');
  const precoInput = geloForm.querySelector('input[name="preco"]');
  if (checked && precoInput) precoInput.value = precosGelo[checked.value].toFixed(2);
}
});

// ========== DIAGNÓSTICO DE BACKUP ==========

// Atualização personalizada das contagens do modal de backup
function computeSalaryCountFromBackupData(backupData) {
  if (!backupData) return 0;
  if (Array.isArray(backupData.salaryRecords)) {
    // Contar apenas registros visíveis (sem "invisivel: true")
    const visibleCount = backupData.salaryRecords.filter(r => !r.invisivel).length;
    console.log(`[computeSalaryCountFromBackupData] Total: ${backupData.salaryRecords.length}, Visíveis: ${visibleCount}`);
    return visibleCount;
  }
  const possibleKeys = ['salaryRecords','registros','registrosSalarios','registrosFuncionarios','funcionariosRecords','records','registros_funcionarios','employees','funcionarios'];
  for (const k of possibleKeys) {
    if (Array.isArray(backupData[k])) {
      const visibleCount = backupData[k].filter(r => !r.invisivel).length;
      return visibleCount;
    }
  }

  // Fallback: soma arrays cujos itens parecem registros salariais
  let count = 0;
  for (const [k, v] of Object.entries(backupData)) {
    if (!Array.isArray(v) || v.length === 0) continue;
    const looksLikeSalary = v.some(item => item && (item.employee || item.funcionario || item.valor || item.amount || item.date || item.data));
    if (looksLikeSalary) count += v.filter(r => !r.invisivel).length;
  }
  return count;
}

function updateBackupModalCounts() {
  try {
    const stats = (window.backupSystem && backupSystem.getStatistics) ? backupSystem.getStatistics() : null;
    const data = (window.backupSystem && backupSystem.captureAllData) ? backupSystem.captureAllData().data : null;
    const salaryCount = computeSalaryCountFromBackupData(data);
    const sizeElem = document.getElementById('backup-size');
    const salaryElem = document.getElementById('backup-salary-count');
    const empElem = document.getElementById('backup-employees-count');
    const parceirosElem = document.getElementById('backup-parceiros-count');
    const vendasElem = document.getElementById('backup-vendas-count');
    const lastExportElem = document.getElementById('backup-last-export');

    if (sizeElem && stats) sizeElem.textContent = (stats.totalSize ? (Math.round(stats.totalSize/1024*100)/100 + ' KB') : '0 KB');
    if (salaryElem) salaryElem.textContent = (typeof salaryCount === 'number' ? salaryCount : (stats ? (stats.recordsCount.salary || 0) : '0'));
    if (empElem && stats) empElem.textContent = stats.recordsCount.employees || 0;
    if (parceirosElem && stats) parceirosElem.textContent = stats.recordsCount.parceiroRegistros || 0;
    if (vendasElem && stats) vendasElem.textContent = stats.recordsCount.vendas || 0;
    if (lastExportElem && stats) {
      const iso = stats.lastManualExport;
      lastExportElem.textContent = iso ? new Date(iso).toLocaleString('pt-BR') : 'Nenhuma exportação';
    }
  } catch (e) {
    console.warn('Erro ao atualizar contagens de backup:', e);
  }
}

// Hook ao abrir o modal de backup
const __btnBackupTop = document.getElementById('btn-backup-top');
if (__btnBackupTop) {
  __btnBackupTop.addEventListener('click', () => {
    setTimeout(updateBackupModalCounts, 60);
  });
}

// Expor para compatibilidade
window.updateBackupModalCounts = updateBackupModalCounts;

console.log('=== DIAGNÓSTICO DE BACKUP ===');
console.log('backupSystem disponível?', typeof backupSystem !== 'undefined');
console.log('backupUI disponível?', typeof backupUI !== 'undefined');
if (typeof backupSystem !== 'undefined') {
  console.log('✅ backupSystem carregado');
  console.log('backupSystem.exportAsJSON?', typeof backupSystem.exportAsJSON);
} else {
  console.error('❌ backupSystem NÃO carregado');
}
if (typeof backupUI !== 'undefined') {
  console.log('✅ backupUI carregado');
  console.log('backupUI.updateStats?', typeof backupUI.updateStats);
} else {
  console.error('❌ backupUI NÃO carregado');
}


const parceirosList = [
  ...Object.keys(PARC).map(key => ({ key, ...PARC[key] }))
];
let parceiroSelecionado = Object.values(PARC)[0].nome; // Padrão

function getTotalParceiro(nome) {
  if (!window.registrosParceiros) return 0;
  let key = chaveParceiro(nome);
  const regs = window.registrosParceiros && window.registrosParceiros[key] ? window.registrosParceiros[key] : [];
  return regs.filter(r => !r.pago).reduce((soma, reg) => soma + (parseFloat(reg.quantidade) || 0) * (parseFloat(reg.preco) || 0), 0);
}

function renderParceiroCards() {
  const container = document.getElementById('parceiro-cards');
  if (!container) return;
  // Lista dos parceiros
  const cards = parceirosList.map(parc => {
    const key = parc.key;
    const regs = window.registrosParceiros && window.registrosParceiros[key] ? window.registrosParceiros[key] : [];
    const temRegistros = regs.some(r => !r.pago);
    return `
      <div class="parceiro-card${parc.nome === parceiroSelecionado ? ' parceiro-card--selecionado' : ''}"
        data-parceiro="${parc.nome}" style="cursor:pointer;">
        <div class="parceiro-card__nome">${'🤝 ' + parc.nome}</div>
        <div class="parceiro-card__servico">${parc.servico}</div>
        <div class="parceiro-card__valor">R$ ${getTotalParceiro(parc.nome).toLocaleString('pt-BR', {minimumFractionDigits:2})}</div>
        <button class="parceiro-card__pago" 
          onclick="marcarPagoParceiro('${parc.nome}')"
          ${!temRegistros ? 'disabled' : ''}>💰 Pago</button>
      </div>
    `;
  });

  // Card de total geral (agora no início)
  const totalGeral = parceirosList.reduce((soma, parc) => soma + getTotalParceiro(parc.nome), 0);
  cards.unshift(`
    <div class="parceiro-card" style="background:#f2f4f5;">
      <div class="parceiro-card__nome" style="font-weight:bold;">Total</div>
      <div class="parceiro-card__servico"></div>
      <div class="parceiro-card__valor" style="font-size:1.3em;font-weight:bold;">R$ ${totalGeral.toLocaleString('pt-BR', {minimumFractionDigits:2})}</div>
    </div>
  `);

  container.innerHTML = cards.join('');

  // Adiciona evento de filtro ao clicar no card do parceiro
  Array.from(container.querySelectorAll('.parceiro-card[data-parceiro]')).forEach(card => {
    card.addEventListener('click', function() {
      parceiroSelecionado = card.getAttribute('data-parceiro');
      renderParceiroCards();
      renderRegistrosTodosParceiros();
      // Atualiza o subtítulo conforme o parceiro selecionado
      const subtitulo = document.getElementById('parceiros-subtitulo');
      if (subtitulo) {
        subtitulo.textContent = `Registros de ${parceiroSelecionado}`;
           }
    });
  });
}
window.marcarPagoParceiro = function(nome) {
  let key = chaveParceiro(nome);
  if (!window.registrosParceiros || !window.registrosParceiros[key] || window.registrosParceiros[key].length === 0) return;
  window._parceiroPagoKey = key;
  document.getElementById('modal-title').textContent = '💰 Marcar como Pago';
  document.getElementById('modal-message').textContent = `Tem certeza que deseja marcar tudo como pago? Isso irá apagar todos os registros de ${nome}.`;
  document.getElementById('confirmation-modal').classList.remove('hidden');
  document.getElementById('confirmation-modal').style.display = 'block';
};
// Inicializa ao carregar
document.addEventListener('DOMContentLoaded', function() {
  renderVendasDia();
  renderRegistrosTodosParceiros();
  
  // --- FILTRO DE DATA PARA FUNCIONÁRIOS ---
  const dateFilterInput = document.getElementById('date-filter-input');
  const btnApplyDateFilter = document.getElementById('btn-apply-date-filter');
  const btnClearDateFilter = document.getElementById('btn-clear-date-filter');
  const dateFilterStatus = document.getElementById('date-filter-status');

  // Inicializar botão como desabilitado
  if (btnClearDateFilter) {
    btnClearDateFilter.disabled = true;
  }

  if (btnApplyDateFilter) {
    btnApplyDateFilter.addEventListener('click', function() {
      const selectedDate = dateFilterInput.value;
      if (!selectedDate) {
        alert('Por favor, selecione uma data.');
        return;
      }
      if (window.salaryTracker) {
        window.salaryTracker.filterByDate(selectedDate);
        const dateBr = selectedDate.split('-').reverse().join('/');
        dateFilterStatus.textContent = `✅ Filtrado por: ${dateBr}`;
        dateFilterStatus.style.color = '#21808d';
        // Habilitar botão Limpar
        if (btnClearDateFilter) {
          btnClearDateFilter.disabled = false;
        }
      }
    });
  }

  if (btnClearDateFilter) {
    btnClearDateFilter.addEventListener('click', function() {
      dateFilterInput.value = '';
      if (window.salaryTracker) {
        window.salaryTracker.clearDateFilter();
        dateFilterStatus.textContent = '';
        dateFilterStatus.style.color = '#666';
        // Desabilitar botão Limpar
        btnClearDateFilter.disabled = true;
      }
    });
  }
});

// ========== COMPARAÇÃO DE VENDAS MENSAIS (2025-2030) ==========

function calcularVendasPorMesAno() {
  // Estrutura: { '2025-01': total, '2025-02': total, ... }
  const vendasPorMesAno = {};
  
  vendasDia.forEach(venda => {
    if (!venda.data) return;
    const [ano, mes] = venda.data.split('-');
    const chave = `${ano}-${mes}`;
    vendasPorMesAno[chave] = (vendasPorMesAno[chave] || 0) + Number(venda.valor || 0);
  });
  
  return vendasPorMesAno;
}

function preencherTabelaComparacao() {
  const vendasPorMesAno = calcularVendasPorMesAno();
  const tbody = document.getElementById('tbody-comparacao-vendas');
  if (!tbody) return;
  
  tbody.innerHTML = '';
  
  // Meses em português
  const mesesNomes = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  
  const anos = [2025, 2026, 2027, 2028, 2029, 2030];
  
  // Para cada mês (1-12)
  for (let mes = 1; mes <= 12; mes++) {
    const mesPadrao = String(mes).padStart(2, '0');
    const nomeMes = mesesNomes[mes - 1];
    
    let temVenda = false;
    for (const ano of anos) {
      if (vendasPorMesAno[`${ano}-${mesPadrao}`]) {
        temVenda = true;
        break;
      }
    }
    
    if (!temVenda) continue; // Pula meses sem vendas
    
    const tr = document.createElement('tr');
    tr.style.borderBottom = '1px solid #e0e0e0';
    
    // Célula do mês
    const tdMes = document.createElement('td');
    tdMes.textContent = nomeMes;
    tdMes.style.padding = '10px';
    tdMes.style.fontWeight = '600';
    tr.appendChild(tdMes);
    
    // Células para cada ano
    for (const ano of anos) {
      const chave = `${ano}-${mesPadrao}`;
      const valor = vendasPorMesAno[chave] || 0;
      
      // Calcular variação (comparar com MÊS ANTERIOR do MESMO ano)
      let variacao = null;
      let percentualVariacao = 0;
      let mostrarZero = false;
      
      if (mes > 1) {
        // Tem mês anterior no mesmo ano
        const mesAnterior = String(mes - 1).padStart(2, '0');
        const chaveAnterior = `${ano}-${mesAnterior}`;
        const valorAnterior = vendasPorMesAno[chaveAnterior] || 0;
        
        // Se não tem valor no mês anterior, mostra 0 e marca como "zero"
        if (valorAnterior === 0) {
          mostrarZero = true;
          if (valor > 0) {
            variacao = valor; // Tinha 0, agora tem valor
            percentualVariacao = 100;
          } else {
            variacao = 0;
            percentualVariacao = 0;
          }
        } else {
          variacao = valor - valorAnterior;
          percentualVariacao = ((variacao / valorAnterior) * 100).toFixed(1);
        }
      }
      
      const td = document.createElement('td');
      td.style.padding = '10px';
      td.style.textAlign = 'center';
      
      if (valor > 0) {
        let html = `R$ ${valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}`;
        
        // Adicionar seta e cor de variação (apenas se não for janeiro)
        if (variacao !== null) {
          if (mostrarZero) {
            // Mês anterior teve 0 (sem dados) - mostrar em azul
            html += `<br><span style="color: #3498db; font-weight: bold; font-size: 0.9em;"> 0 </span>`;
            td.style.backgroundColor = '#ebf5fb';
          } else if (variacao > 0) {
            // Subiu 📈
            html += `<br><span style="color: #2ecc71; font-weight: bold; font-size: 0.9em;"> +${percentualVariacao}%</span>`;
            td.style.backgroundColor = '#e8f8f5';
          } else if (variacao < 0) {
            // Caiu 📉
            html += `<br><span style="color: #e74c3c; font-weight: bold; font-size: 0.9em;"> ${percentualVariacao}%</span>`;
            td.style.backgroundColor = '#fadbd8';
          } else {
            // Igual
            html += `<br><span style="color: #95a5a6; font-weight: bold; font-size: 0.9em;"> 0%</span>`;
            td.style.backgroundColor = '#f5f5f5';
          }
        } else {
          // Janeiro - sem comparação (é o primeiro mês do ano)
          td.style.backgroundColor = '#f0f7ff';
        }
        
        td.innerHTML = html;
        td.style.color = '#21808d';
        td.style.fontWeight = '600';
      } else {
        td.textContent = '-';
        td.style.color = '#999';
      }
      
      tr.appendChild(td);
    }
    
    tbody.appendChild(tr);
  }
  
  // Se não houver vendas, mostrar mensagem
  if (tbody.children.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="padding: 20px; text-align: center; color: #999;">Nenhuma venda registrada no período.</td></tr>';
  }
}

// Botão para abrir modal de comparação
document.getElementById('btn-compare-vendas-mensais').addEventListener('click', function() {
  preencherTabelaComparacao();
  const modal = document.getElementById('modal-compare-vendas');
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  // Evita que a página de fundo role enquanto o modal estiver aberto
  document.body.style.overflow = 'hidden';
});

// Fechar modal ao clicar no overlay
document.getElementById('modal-compare-vendas').addEventListener('click', function(e) {
  if (e.target === this || e.target.classList.contains('modal__overlay')) {
    this.classList.add('hidden');
    this.style.display = 'none';
    // Restaura rolagem do body ao fechar o modal
    document.body.style.overflow = '';
  }
});


// ===== Filtros recolhidos (salários e vendas) =====
[['btn-abrir-filtro', 'painel-filtro', 'date-filter-input'],
 ['btn-abrir-filtro-vendas', 'painel-filtro-vendas', 'vendas-date-filter-input']].forEach(ids => {
  const [botao, painel, campo] = ids.map(id => document.getElementById(id));
  // o botão fica destacado enquanto houver uma data escolhida
  const marcar = () => {
    botao.classList.toggle('btn--primary', !!campo.value);
    botao.classList.toggle('btn--secondary', !campo.value);
  };
  botao.onclick = () => {
    painel.hidden = !painel.hidden;
    botao.setAttribute('aria-expanded', String(!painel.hidden));
    marcar();
  };
  painel.addEventListener('click', () => setTimeout(marcar));
});
