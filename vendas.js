
const tabs = document.querySelectorAll('.bottom-tab-bar .tab');
const sections = document.querySelectorAll('.sections .section');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    // tabs normais continuam
    
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    sections.forEach(sec => sec.classList.remove('active'));
    const sectionId = tab.getAttribute('data-section');
    document.getElementById(sectionId).classList.add('active');
    // Renderiza os cards de parceiros apenas ao ativar a aba Parceiros
    if (sectionId === 'parceiros') {
      renderParceiroCards();
    }
  });
});

// Botão de backup no header (canto superior direito)
const topBackupBtn = document.getElementById('btn-backup-top');
if (topBackupBtn) {
  topBackupBtn.addEventListener('click', () => {
    const modal = document.getElementById('modal-backup');
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      if (backupUI && backupUI.updateStats) backupUI.updateStats();
    }
  });
}

// Ao trocar de aba, garantir que o gráfico de Vendas seja renderizado/atualizado
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const sectionId = tab.getAttribute('data-section');
    if (sectionId === 'vendas') {
      // Re-renderiza os dados da aba Vendas (carrega agregado se necessário)
      try {
        renderVendasDia();
        // Se o Chart já existir, força um resize/update após tornar o canvas visível
        if (window._graficoVendasDia) {
          setTimeout(() => {
            try { window._graficoVendasDia.resize(); } catch (e) {}
            try { window._graficoVendasDia.update(); } catch (e) {}
          }, 60);
        }
      } catch (e) {
        console.warn('Erro ao renderizar Vendas na ativação da aba:', e);
      }
    }
  });
});

// --- VENDAS DO DIA ABA ---
let vendasDia = JSON.parse(localStorage.getItem('vendasDia') || '[]');
let editVendaIdx = null;
let vendasDiaDateFilter = null; // Filtro de data para vendas do dia

function renderVendasDia() {
  const ul = document.getElementById('lista-venda-dia');
  if (!ul) return;
  ul.innerHTML = '';
  // Ordena por data decrescente
  let sorted = [...vendasDia].sort((a, b) => new Date(b.data) - new Date(a.data));
  
  // Aplicar filtro de data se existir
  if (vendasDiaDateFilter) {
    sorted = sorted.filter(v => v.data === vendasDiaDateFilter);
  }
  
  // Mostrar apenas as últimas 40 transações
  sorted = sorted.slice(0, 40);
  
  // Mostrar mensagem de vazio se não houver registros
  if (sorted.length === 0) {
    const aviso = document.createElement('div');
    aviso.style.cssText = 'text-align:center;color:rgb(19 52 59);font-size:1.3em;padding:32px 0;';
    aviso.innerHTML = '<b>📭 Nenhum registro encontrado</b>';
    ul.appendChild(aviso);
    renderGraficoVendasDia();
    return;
  }
  
  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
  let mesAtual = '', html = '';
  sorted.forEach(venda => {
    const realIdx = vendasDia.indexOf(venda);
    const d = new Date(venda.data + 'T00:00:00');
    const mes = venda.data.slice(0, 7);
    if (mes !== mesAtual) {
      mesAtual = mes;
      const total = vendasDia.filter(v => v.data.startsWith(mes)).reduce((t, v) => t + Number(v.valor), 0);
      html += `<li class="venda-mes"><span>${d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</span><strong>${brl(total)}</strong></li>`;
    }
    html += `<li class="venda-item">
      <div class="venda-dia"><b data-data="${venda.data}">${venda.data.slice(8)}</b><small>${d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small></div>
      <div class="venda-info"><strong>${brl(venda.valor)}</strong>${venda.obs ? `<small>${esc(venda.obs)}</small>` : ''}</div>
      <button class="venda-acao btn-editar-venda-dia" data-idx="${realIdx}" aria-label="Editar venda">✏️</button>
      <button class="venda-acao btn-excluir-venda-dia" data-idx="${realIdx}" aria-label="Excluir venda">🗑️</button>
    </li>`;
  });
  ul.innerHTML = html;
  renderGraficoVendasDia();
}

document.getElementById('form-venda-dia').onsubmit = function(e) {
  e.preventDefault();
  const data = document.getElementById('venda-dia-data').value;
  const valor = parseFloat(document.getElementById('venda-dia-valor').value);
  const obs = document.getElementById('venda-dia-obs').value;
  if (!data || isNaN(valor)) return;
  if (editVendaIdx !== null) {
    vendasDia[editVendaIdx] = { data, valor, obs };
    editVendaIdx = null;
    this.querySelector('button[type="submit"]').textContent = 'Registrar';
  } else {
    vendasDia.push({ data, valor, obs });
  }
  localStorage.setItem('vendasDia', JSON.stringify(vendasDia));
  renderVendasDia();
  this.reset();
  document.getElementById('venda-dia-data').value = formatDateInput(new Date());
  if (window.salaryTracker) window.salaryTracker.showFeedback('✅ Venda registrada!', 'success');
};

// --- FILTRO DE DATA PARA VENDAS DO DIA ---
const vendasDateFilterInput = document.getElementById('vendas-date-filter-input');
const btnApplyVendasDateFilter = document.getElementById('btn-apply-vendas-date-filter');
const btnClearVendasDateFilter = document.getElementById('btn-clear-vendas-date-filter');
const vendasDateFilterStatus = document.getElementById('vendas-date-filter-status');

if (btnApplyVendasDateFilter) {
  btnApplyVendasDateFilter.addEventListener('click', function() {
    const selectedDate = vendasDateFilterInput.value;
    if (!selectedDate) {
      alert('Por favor, selecione uma data.');
      return;
    }
    vendasDiaDateFilter = selectedDate;
    renderVendasDia();
    const dateBr = selectedDate.split('-').reverse().join('/');
    vendasDateFilterStatus.textContent = `✅ Filtrado por: ${dateBr}`;
    vendasDateFilterStatus.style.color = '#21808d';
    // Habilitar botão Limpar
    if (btnClearVendasDateFilter) {
      btnClearVendasDateFilter.disabled = false;
    }
  });
}

if (btnClearVendasDateFilter) {
  btnClearVendasDateFilter.addEventListener('click', function() {
    vendasDateFilterInput.value = '';
    vendasDiaDateFilter = null;
    renderVendasDia();
    vendasDateFilterStatus.textContent = '';
    vendasDateFilterStatus.style.color = '#666';
    // Desabilitar botão Limpar
    btnClearVendasDateFilter.disabled = true;
  });
}

document.addEventListener('click', function(e) {
  if (e.target.classList.contains('btn-excluir-venda-dia')) {
    idxParaExcluir = parseInt(e.target.dataset.idx, 10);
    document.getElementById('modal-excluir-venda-dia').classList.remove('hidden');
    document.getElementById('modal-excluir-venda-dia').style.display = 'block';
  }
  if (e.target.classList.contains('btn-editar-venda-dia')) {
    const idx = parseInt(e.target.dataset.idx, 10);
    const venda = vendasDia[idx];
    document.getElementById('editar-venda-dia-data').value = venda.data;
    document.getElementById('editar-venda-dia-valor').value = venda.valor;
    document.getElementById('editar-venda-dia-obs').value = venda.obs || '';
    editVendaIdx = idx;
    document.querySelector('#form-venda-dia button[type="submit"]').textContent = 'Salvar';
    window.scrollTo({ top: document.getElementById('form-venda-dia').offsetTop - 40, behavior: 'smooth' });
  }
});

// Data de hoje por padrão
document.getElementById('venda-dia-data').value = formatDateInput(new Date());

function alternarGraficoCheio(abrir) {
  document.getElementById('caixa-grafico').classList.toggle('cheia', abrir);
  document.body.style.overflow = abrir ? 'hidden' : '';
  const botao = document.getElementById('grafico-tela');
  botao.textContent = abrir ? '✕' : '⛶';
  botao.setAttribute('aria-label', abrir ? 'Fechar' : 'Ampliar gráfico');
  window._graficoVolta = 0;
  renderGraficoVendasDia();
}
document.getElementById('grafico-tela').onclick = () => alternarGraficoCheio(!document.getElementById('caixa-grafico').classList.contains('cheia'));
document.getElementById('grafico-janela').onchange = () => renderGraficoVendasDia();
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('caixa-grafico').classList.contains('cheia')) alternarGraficoCheio(false);
});

function renderGraficoVendasDia() {
  const canvas = document.getElementById('grafico-vendas-dia');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  // Agrupa por mês
  const porMes = {};
  vendasDia.forEach(v => {
    if (!v.data) return;
    const [ano, mes] = v.data.split('-');
    const chave = `${ano}-${mes}`;
    porMes[chave] = (porMes[chave] || 0) + Number(v.valor || 0);
  });
  let meses = Object.keys(porMes).sort(); // ordem crescente
  
  // Na tela cheia, todos os meses numa faixa contínua que rola com o dedo
  const cheia = document.getElementById('caixa-grafico').classList.contains('cheia');
  const janela = Number(document.getElementById('grafico-janela').value);
  if (!cheia) meses = meses.slice(-12);
  const trilho = document.getElementById('grafico-trilho');
  trilho.style.width = cheia ? Math.max(1, meses.length / janela) * 100 + '%' : '';
    const labels = meses.map(m => {
    const [ano, mes] = m.split('-');
    return `${mes}/${ano}`;
  });
  const data = meses.map(m => porMes[m]);

  // Destroi gráfico anterior se existir
  if (window._graficoVendasDia) window._graficoVendasDia.destroy();
  // Na tela cheia o valor vai sobre cada barra, pois o eixo sairia da tela ao rolar
  const valoresNasBarras = {
    id: 'valores',
    afterDatasetsDraw(chart) {
      const c = chart.ctx;
      c.save();
      c.textAlign = 'center';
      c.font = '12px sans-serif';
      c.fillStyle = getComputedStyle(document.body).color;
      chart.getDatasetMeta(0).data.forEach((barra, i) =>
        c.fillText(Intl.NumberFormat('pt-BR', { notation: 'compact' }).format(data[i]), barra.x, barra.y - 6));
      c.restore();
    }
  };
  window._graficoVendasDia = new Chart(ctx, {
    type: 'bar',
    plugins: cheia ? [valoresNasBarras] : [],
    data: {
      labels: labels,
      datasets: [{
        label: 'Vendas mensais (R$)',
        data: data,
        backgroundColor: data.map(v => v < 0 ? '#e53935' : '#21808d')
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: !cheia,
      layout: { padding: { top: cheia ? 20 : 0 } },
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 8000 / (trilho.clientWidth || 1)),
      animation: cheia ? false : undefined,
      plugins: {
        legend: { display: false },
        title: { display: false }
      },
      scales: {
        y: {
          display: !cheia,
          beginAtZero: true,
          ticks: {
            callback: value => 'R$ ' + value.toLocaleString('pt-BR', {minimumFractionDigits:2})
          }
        }
      }
    }
  });
  // começa mostrando os meses mais recentes
  if (cheia) requestAnimationFrame(() => { const area = trilho.parentElement; area.scrollLeft = area.scrollWidth; });
}

renderVendasDia();
document.getElementById('cancelar-excluir-venda-dia').onclick = function() {
  idxParaExcluir = null;
  document.getElementById('modal-excluir-venda-dia').classList.add('hidden');
 

  document.getElementById('modal-excluir-venda-dia').style.display = 'none';
};

document.getElementById('confirmar-excluir-venda-dia').onclick = function() {
  if (idxParaExcluir !== null) {
    vendasDia.splice(idxParaExcluir, 1);
    localStorage.setItem('vendasDia', JSON.stringify(vendasDia));
    renderVendasDia();
    if (window.salaryTracker) window.salaryTracker.showFeedback('🗑️ Venda removida!', 'success');
  }
  idxParaExcluir = null;
  document.getElementById('modal-excluir-venda-dia').classList.add('hidden');
  document.getElementById('modal-excluir-venda-dia').style.display = 'none';
};

let editVendaDiaIdx = null;

// Abrir modal ao clicar em editar
document.addEventListener('click', function(e) {
  if (e.target.classList.contains('btn-editar-venda-dia')) {
    const idx = parseInt(e.target.dataset.idx, 10);
    const venda = vendasDia[idx];
    if (!venda) return;
    editVendaDiaIdx = idx;
    document.getElementById('editar-venda-dia-data').value = venda.data;
    document.getElementById('editar-venda-dia-valor').value = venda.valor;
    document.getElementById('editar-venda-dia-obs').value = venda.obs || '';
    document.getElementById('modal-editar-venda-dia').classList.remove('hidden');
    document.getElementById('modal-editar-venda-dia').style.display = 'flex';
  }
});

// Cancelar edição
document.getElementById('cancelar-editar-venda-dia').onclick = function() {
  editVendaDiaIdx = null;
  document.getElementById('modal-editar-venda-dia').classList.add('hidden');
  document.getElementById('modal-editar-venda-dia').style.display = 'none';
};

// Salvar edição
document.getElementById('form-editar-venda-dia').onsubmit = function(e) {
  e.preventDefault();
  if (editVendaDiaIdx === null) return;
  const data = document.getElementById('editar-venda-dia-data').value;
  const valor = parseFloat(document.getElementById('editar-venda-dia-valor').value);
  const obs = document.getElementById('editar-venda-dia-obs').value;
  vendasDia[editVendaDiaIdx] = { data, valor, obs };
  localStorage.setItem('vendasDia', JSON.stringify(vendasDia));
  renderVendasDia();
  editVendaDiaIdx = null;
  document.getElementById('modal-editar-venda-dia').classList.add('hidden');
  document.getElementById('modal-editar-venda-dia').style.display = 'none';
  if (window.salaryTracker) window.salaryTracker.showFeedback('✏️ Venda editada com sucesso!', 'success');
};

// Mostra/esconde tipo de gelo conforme seleção
document.getElementById('add-parceiro-select').onchange = function() {
  const parceiro = this.value;
  if (isDual(parceiro)) {
    document.getElementById('add-parceiro-tipo-gelo-group').style.display = 'none';
    document.getElementById('add-parceiro-gelo-fields').style.display = '';
    document.getElementById('add-parceiro-quantidade-group').style.display = 'none';
    document.getElementById('add-parceiro-preco-group').style.display = 'none';
    prepararTiposAdicao(document.getElementById('add-parceiro-select').value);
  } else {
    document.getElementById('add-parceiro-tipo-gelo-group').style.display = 'none';
    document.getElementById('add-parceiro-gelo-fields').style.display = 'none';
    document.getElementById('add-parceiro-quantidade-group').style.display = '';
    document.getElementById('add-parceiro-preco-group').style.display = '';
    document.getElementById('add-parceiro-preco').value = (precosParceiros[parceiro] || 0).toFixed(2);
  }
};

// Fechar modal ao cancelar no modal de adicionar parceiro
document.getElementById('add-parceiro-cancel').onclick = function() {
  document.getElementById('modal-add-parceiro').classList.add('hidden');
  document.getElementById('modal-add-parceiro').style.display = 'none';
};

// Salvar novo registro de parceiro
document.getElementById('form-add-parceiro').onsubmit = function(e) {
  e.preventDefault();
  const parceiro = document.getElementById('add-parceiro-select').value;
  const data = document.getElementById('add-parceiro-data').value;
  const observacao = document.getElementById('add-parceiro-observacao').value || '';
  const emprestimoRaw = document.getElementById('add-parceiro-emprestimo').value;
  const emprestimo = emprestimoRaw === '' ? 0 : parseFloat(emprestimoRaw);
  
  // Se preenchido empréstimo, registra como 1 unidade com preço NEGATIVO (empréstimo)
  if (emprestimoRaw !== '' && !isNaN(emprestimo) && emprestimo !== 0) {
    const valorEmprestimo = -Math.abs(emprestimo);
    if (isDual(parceiro)) {
      registrosParceiros[parceiro].unshift({
        tipo: 'Empréstimo',
        data,
        quantidade: 1,
        preco: valorEmprestimo,
        observacao: observacao ? observacao + ' (Empréstimo)' : 'Empréstimo'
      });
    } else {
      registrosParceiros[parceiro].unshift({
        data,
        quantidade: 1,
        preco: valorEmprestimo,
        observacao: observacao ? observacao + ' (Empréstimo)' : 'Empréstimo'
      });
    }
    salvarParceiros();
    renderParceiroCards();
    renderRegistrosTodosParceiros();
    document.getElementById('modal-add-parceiro').classList.add('hidden');
    document.getElementById('modal-add-parceiro').style.display = 'none';
    // Limpa campo emprestimo para próxima abertura
    document.getElementById('add-parceiro-emprestimo').value = '';
    if (window.salaryTracker) window.salaryTracker.showFeedback('✅ Empréstimo registrado!', 'success');
    return;
  }
  
  if (isDual(parceiro)) {
    const qtdCubo = parseFloat(document.getElementById('add-gelo-cubo-qtd').value) || 0;
    const precoCubo = parseFloat(document.getElementById('add-gelo-cubo-preco').value);
    const qtdTriturado = parseFloat(document.getElementById('add-gelo-triturado-qtd').value) || 0;
    const precoTriturado = parseFloat(document.getElementById('add-gelo-triturado-preco').value);
    
    if (qtdCubo <= 0 && qtdTriturado <= 0) {
      alert('Informe pelo menos uma quantidade em uma das opções.');
      return;
    }
    
    if (qtdCubo > 0) {
      registrosParceiros[parceiro].unshift({
        tipo: PARC[parceiro].tipos[0].nome,
        data,
        quantidade: qtdCubo,
        preco: precoCubo,
        observacao
      });
    }
    if (qtdTriturado > 0) {
      registrosParceiros[parceiro].unshift({
        tipo: PARC[parceiro].tipos[1].nome,
        data,
        quantidade: qtdTriturado,
        preco: precoTriturado,
        observacao
      });
    }
    salvarParceiros();
  } else {
    const quantidadeRaw = document.getElementById('add-parceiro-quantidade').value;
    const quantidade = quantidadeRaw === '' ? NaN : parseFloat(quantidadeRaw);
    const preco = parseFloat(document.getElementById('add-parceiro-preco').value);
    
    // Validar quantidade quando NÃO for empréstimo
    if (isNaN(quantidade) || quantidade < 1) {
      alert('Por favor informe a quantidade.');
      return;
    }
    
    registrosParceiros[parceiro].unshift({
      data,
      quantidade,
      preco,
      observacao
    });
    salvarParceiros();
  }
  
  renderParceiroCards();
  renderRegistrosTodosParceiros();
  document.getElementById('modal-add-parceiro').classList.add('hidden');
  document.getElementById('modal-add-parceiro').style.display = 'none';
  if (window.salaryTracker) window.salaryTracker.showFeedback('✅ Registro adicionado com sucesso!', 'success');
};
