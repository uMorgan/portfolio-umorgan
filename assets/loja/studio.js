const quoteForm = document.querySelector('#quote-form');
const serviceSelect = document.querySelector('#service');
const quoteResult = document.querySelector('#quote-result');
const draft = document.querySelector('#draft');
const emailLink = document.querySelector('#send-email');
const copyStatus = document.querySelector('#copy-status');
quoteForm.hidden = false;

const oldPortfolioSections = [
  '#topo', '#sobre', '#trajetoria', '#projetos', '#estudio-de-posts',
  '#tcc', '#stack-tech', '#contato',
];

if (location.pathname === '/' && oldPortfolioSections.includes(location.hash)) {
  location.replace('/portifolio/' + location.search + location.hash);
}

document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    serviceSelect.value = link.dataset.service;
    quoteResult.hidden = true;
  });
});

quoteForm.addEventListener('input', (event) => {
  if (event.target !== draft) quoteResult.hidden = true;
});

quoteForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(quoteForm);
  const business = data.get('business').trim();
  if (!business) {
    const businessInput = quoteForm.elements.business;
    businessInput.value = '';
    businessInput.reportValidity();
    return;
  }

  const service = data.get('service');
  const brief = data.get('brief').trim();
  const message = [
    'Olá, João!',
    '',
    'Quero solicitar um orçamento para um projeto.',
    '',
    'Negócio: ' + business,
    'Serviço: ' + service,
    ...(brief ? ['Sobre o projeto: ' + brief] : []),
  ].join('\n');

  draft.value = message;
  emailLink.href = 'mailto:morgantaria965@gmail.com?subject='
    + encodeURIComponent('Orçamento uMorgan Studio — ' + business)
    + '&body=' + encodeURIComponent(message);
  copyStatus.textContent = '';
  quoteResult.hidden = false;
  emailLink.focus();
});

document.querySelector('#copy-email').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    copyStatus.textContent = 'Mensagem copiada.';
  } catch {
    draft.focus();
    draft.select();
    copyStatus.textContent = 'Selecione Copiar no seu navegador para copiar a mensagem.';
  }
});
