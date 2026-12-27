// --- AGENDA: calendário, tarefas e dias sem praia ---
(() => {
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
  const $ = id => document.getElementById(id);
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let mes = new Date(); mes.setDate(1);
  let dia = formatDateInput(new Date());
  let tarefas = ler('tarefasAgenda');
  let editando = null;
  // Marcação manual: true = trabalhei, false = não trabalhei
  let marcas = {};
  try { marcas = JSON.parse(localStorage.getItem('diasTrabalho')) || {}; } catch {}
  const feriado = d => window.nomeFeriado ? window.nomeFeriado(d) : '';
  function limparForm() {
    editando = null;
    $('ag-form').reset();
    $('ag-enviar').textContent = 'Adicionar';
    $('ag-cancelar').hidden = true;
  }

  // Bolinha: tarefas pendentes de hoje e atrasadas
  function bolinha(hoje) {
    const n = tarefas.filter(t => !t.feita && t.data <= hoje).length;
    const icone = document.querySelector('.tab[data-section="vendas"] .icon');
    let b = icone.querySelector('.ag-bolinha');
    if (!b) b = icone.appendChild(Object.assign(document.createElement('i'), { className: 'ag-bolinha' }));
    b.textContent = n > 99 ? '99+' : n;
    b.hidden = !n;
    notificar(n).catch(() => {});
    // Ícone do app instalado (onde o navegador permitir)
    if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }

  // Notificação pendente: é ela que faz a bolinha aparecer no ícone do celular
  async function notificar(n) {
    if (!('serviceWorker' in navigator) || !window.Notification || Notification.permission !== 'granted') return;
    const sw = await navigator.serviceWorker.ready;
    if (n) await sw.showNotification('Agenda', { tag: 'agenda', body: `${n} tarefa(s) pendente(s)`, icon: 'favicon.png', silent: true });
    else (await sw.getNotifications({ tag: 'agenda' })).forEach(a => a.close());
  }
  function pedirPermissao() {
    if (window.Notification && Notification.permission === 'default') Notification.requestPermission().then(render);
  }

  function render() {
    const hoje = formatDateInput(new Date());
    bolinha(hoje);
    const vendas = {};
    ler('vendasDia').forEach(v => vendas[v.data] = (vendas[v.data] || 0) + Number(v.valor));
    // Só sinaliza a partir da primeira venda registrada
    const inicio = Object.keys(vendas).sort()[0];
    const trabalhou = d => d in marcas ? marcas[d] : d in vendas;
    const semTrabalho = d => d in marcas ? !marcas[d] : inicio && d > inicio && d < hoje && !(d in vendas) && !feriado(d);

    const ano = mes.getFullYear(), m = mes.getMonth();
    $('ag-titulo').textContent = `${mes.toLocaleDateString('pt-BR', { month: 'long' })} ${ano}`;
    let html = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(s => `<b>${s}</b>`).join('');
    html += '<span></span>'.repeat(mes.getDay());
    let faltas = 0;
    for (let n = 1; n <= new Date(ano, m + 1, 0).getDate(); n++) {
      const d = formatDateInput(new Date(ano, m, n));
      const pend = tarefas.filter(t => t.data === d && !t.feita).length;
      const cor = !(d in marcas) && feriado(d) ? 'ag-feriado' : trabalhou(d) ? 'foi' : semTrabalho(d) ? 'faltou' : '';
      const classes = [d === hoje && 'hoje', d === dia && 'sel', cor].filter(Boolean).join(' ');
      if (semTrabalho(d)) faltas++;
      const info = (feriado(d) ? `, feriado: ${feriado(d)}` : '') + (trabalhou(d) ? ', trabalhou' : semTrabalho(d) ? ', não trabalhou' : '');
      html += `<button type="button" data-dia="${d}" class="${classes}" aria-label="${n}${info}${pend ? `, ${pend} tarefas` : ''}">
        <strong>${n}</strong>${d in vendas ? `<small>${vendas[d].toLocaleString('pt-BR', { notation: 'compact' })}</small>` : ''}${pend ? `<em>${pend}</em>` : ''}</button>`;
    }
    $('ag-grade').innerHTML = html;
    $('ag-resumo').textContent = faltas ? `${faltas} dia(s) sem trabalho neste mês` : '';

    $('ag-dia').textContent = new Date(dia + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('ag-status').textContent = [feriado(dia) && `Feriado: ${feriado(dia)}`, dia in vendas ? `Venda do dia: ${brl(vendas[dia])}` : trabalhou(dia) ? 'Trabalhei' : semTrabalho(dia) && 'Não trabalhei'].filter(Boolean).join(' · ');

    $('ag-vendas').innerHTML = '';
    ler('vendasDia').forEach((v, i) => {
      if (v.data !== dia) return;
      const li = document.createElement('li');
      li.innerHTML = `<span></span><button type="button" class="btn-editar-venda-dia" data-idx="${i}" aria-label="Editar venda">✏️</button><button type="button" class="btn-excluir-venda-dia" data-idx="${i}" aria-label="Excluir venda">🗑️</button>`;
      li.querySelector('span').textContent = brl(Number(v.valor)) + (v.obs ? ` - ${v.obs}` : '');
      $('ag-vendas').appendChild(li);
    });

    const lista = $('ag-lista');
    lista.innerHTML = '';
    const doDia = tarefas.filter(t => t.data === dia).sort((x, y) => (x.hora || '99').localeCompare(y.hora || '99'));
    if (!doDia.length) lista.innerHTML = '<li>Nenhuma tarefa neste dia.</li>';
    doDia.forEach(t => {
      const li = document.createElement('li');
      li.innerHTML = '<label><input type="checkbox"><span></span></label><button type="button" class="ed" aria-label="Editar tarefa">✏️</button><button type="button" class="ex" aria-label="Excluir tarefa">🗑️</button>';
      li.querySelector('span').textContent = t.hora ? `${t.hora} - ${t.texto}` : t.texto;
      const check = li.querySelector('input');
      check.checked = t.feita;
      check.onchange = () => { t.feita = check.checked; salvar(); };
      li.querySelector('.ed').onclick = () => {
        editando = t;
        $('ag-texto').value = t.texto;
        $('ag-hora').value = t.hora || '';
        $('ag-enviar').textContent = 'Salvar';
        $('ag-cancelar').hidden = false;
        $('ag-texto').focus();
      };
      li.querySelector('.ex').onclick = () => {
        if (!confirm('Excluir esta tarefa?')) return;
        tarefas = tarefas.filter(x => x !== t);
        if (editando === t) limparForm();
        salvar();
      };
      lista.appendChild(li);
    });
  }

  function salvar() {
    localStorage.setItem('tarefasAgenda', JSON.stringify(tarefas));
    render();
  }

  // Segurar o dedo num dia abre as opções
  let espera, segurou = false, marcando;
  const janela = $('ag-marcar');
  function abrirMarcar(d) {
    clearTimeout(espera);
    if (d > formatDateInput(new Date()) || janela.open) return;
    segurou = true;
    marcando = d;
    $('ag-marcar-dia').textContent = d.split('-').reverse().join('/');
    janela.showModal();
    document.documentElement.classList.add('ag-travado');
  }
  const botaoDia = e => e.target.closest('button[data-dia]');
  $('ag-grade').onpointerdown = e => {
    const b = botaoDia(e);
    segurou = false;
    clearTimeout(espera);
    if (b) espera = setTimeout(() => abrirMarcar(b.dataset.dia), 500);
  };
  $('ag-grade').onpointerup = $('ag-grade').onpointercancel = $('ag-grade').onpointerleave = () => clearTimeout(espera);
  $('ag-grade').oncontextmenu = e => {
    const b = botaoDia(e);
    if (b) { e.preventDefault(); abrirMarcar(b.dataset.dia); }
  };
  // Impede a tela de se mover enquanto segura o dedo ou escolhe a opção
  const travar = e => { if ((segurou || janela.open) && e.cancelable) e.preventDefault(); };
  $('ag-grade').addEventListener('touchmove', travar, { passive: false });
  janela.addEventListener('touchmove', travar, { passive: false });
  janela.addEventListener('close', () => document.documentElement.classList.remove('ag-travado'));
  janela.onclick = e => {
    const op = e.target.dataset.marca;
    if (op) {
      marcas[marcando] = op === 'sim';
      localStorage.setItem('diasTrabalho', JSON.stringify(marcas));
      render();
    }
    if (op || e.target === janela) janela.close();
  };

  $('ag-grade').onclick = e => {
    if (segurou) { segurou = false; return; }
    const b = e.target.closest('button[data-dia]');
    if (b) { dia = b.dataset.dia; limparForm(); render(); }
  };
  $('ag-cancelar').onclick = limparForm;
  $('ag-anterior').onclick = () => { mes.setMonth(mes.getMonth() - 1); render(); };
  $('ag-proximo').onclick = () => { mes.setMonth(mes.getMonth() + 1); render(); };
  $('ag-form').onsubmit = e => {
    e.preventDefault();
    pedirPermissao();
    const texto = $('ag-texto').value.trim();
    if (!texto) return;
    const hora = $('ag-hora').value;
    if (editando) Object.assign(editando, { texto, hora });
    else tarefas.push({ data: dia, texto, hora, feita: false });
    limparForm();
    salvar();
  };
  // Atualiza ao voltar para o app (ex.: no dia seguinte)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  // Registrar venda usando o mesmo formulário da lista
  $('ag-form-venda').onsubmit = e => {
    e.preventDefault();
    $('venda-dia-data').value = dia;
    $('venda-dia-valor').value = $('ag-valor').value;
    $('venda-dia-obs').value = $('ag-obs').value;
    $('form-venda-dia').requestSubmit();
    e.target.reset();
  };
  // No formato agenda, o filtro leva até a data escolhida
  $('btn-apply-vendas-date-filter').addEventListener('click', () => {
    const d = $('vendas-date-filter-input').value;
    if (!d) return;
    dia = d;
    mes = new Date(d.slice(0, 7) + '-01T00:00:00');
    limparForm();
    render();
  });
  // Lembra o último formato escolhido
  function mostrar(visao) {
    localStorage.setItem('vendasVisao', visao);
    $('vendas').classList.toggle('ver-lista', visao === 'lista');
    $('vendas').classList.toggle('ver-agenda', visao !== 'lista');
    document.querySelectorAll('.visao button').forEach(b => b.setAttribute('aria-pressed', b.dataset.visao === visao));
    renderVendasDia();
  }
  document.querySelectorAll('.visao button').forEach(b => b.onclick = () => mostrar(b.dataset.visao));
  window.renderAgenda = render;
  mostrar(localStorage.getItem('vendasVisao') || 'agenda');

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
})();
