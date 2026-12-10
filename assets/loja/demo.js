const bookingForm = document.querySelector('#booking-form');
const dateField = document.querySelector('#booking-date');
const timeList = document.querySelector('#booking-times');
const availability = document.querySelector('#booking-avail');
const confirmation = document.querySelector('#booking-confirmation');
const submitBooking = document.querySelector('#booking-submit');
const services = {
  cut: { label: 'Corte', minutes: 40, price: 45 },
  beard: { label: 'Barba', minutes: 30, price: 35 },
  combo: { label: 'Corte + barba', minutes: 60, price: 70 },
};
const professionals = {
  leo: { label: 'Léo', start: 9 * 60, breakStart: 12 * 60 },
  rafa: { label: 'Rafa', start: 10 * 60, breakStart: 13 * 60 },
};
const localNow = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit',
  day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const readableDate = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
});
const formatPrice = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function nowInJoaoPessoa() {
  const parts = Object.fromEntries(localNow.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return {
    date: parts.year + '-' + parts.month + '-' + parts.day,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function dateAfter(date, days) {
  const day = new Date(date + 'T12:00:00Z');
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

function weekday(date) {
  return new Date(date + 'T12:00:00Z').getUTCDay();
}

function isClosed(date) {
  return weekday(date) < 2;
}

function formatTime(minutes) {
  const hours = Math.floor(minutes / 60).toString().padStart(2, '0');
  const remainder = (minutes % 60).toString().padStart(2, '0');
  return hours + ':' + remainder;
}

function selectedAvailability() {
  const date = dateField.value;
  const now = nowInJoaoPessoa();
  if (!date || date < now.date || date > dateAfter(now.date, 30)) {
    return { slots: [], message: 'Escolha uma data dentro dos próximos 30 dias.' };
  }
  if (isClosed(date)) {
    return { slots: [], message: 'A barbearia fecha aos domingos e às segundas. Escolha outro dia.' };
  }

  const service = services[bookingForm.elements.service.value];
  const professional = professionals[bookingForm.elements.professional.value];
  const end = (weekday(date) === 6 ? 17 : 19) * 60;
  const slots = [];
  for (let start = professional.start; start + service.minutes <= end; start += 30) {
    const duringBreak = start < professional.breakStart + 60 && start + service.minutes > professional.breakStart;
    if (!duringBreak && (date !== now.date || start > now.minutes)) slots.push(formatTime(start));
  }
  return { slots, message: slots.length ? '' : 'Sem horários para essa seleção. Experimente outro dia.' };
}

function renderTimes() {
  const { slots, message } = selectedAvailability();
  availability.textContent = message;
  submitBooking.disabled = true;
  confirmation.hidden = true;
  timeList.replaceChildren();
  for (const time of slots) {
    const option = document.createElement('label');
    option.className = 'booking-time';
    const radio = document.createElement('input');
    const caption = document.createElement('span');
    radio.type = 'radio';
    radio.name = 'time';
    radio.value = time;
    radio.required = true;
    caption.textContent = time;
    option.append(radio, caption);
    timeList.append(option);
  }
}

const { date: today } = nowInJoaoPessoa();
dateField.min = today;
dateField.max = dateAfter(today, 30);
dateField.value = dateAfter(today, 1);
while (isClosed(dateField.value)) dateField.value = dateAfter(dateField.value, 1);
bookingForm.hidden = false;
renderTimes();

bookingForm.addEventListener('change', (event) => {
  if (event.target.name === 'time') {
    submitBooking.disabled = false;
    confirmation.hidden = true;
  } else {
    renderTimes();
  }
});

// Topo ganha fundo ao rolar; botão fixo "Agendar" some no topo e na própria agenda.
const topo = document.querySelector('[data-topo]');
const agendarFixo = document.querySelector('[data-agendar-fixo]');
const secaoAgenda = document.querySelector('#agenda');
let agendaVisivel = false;
function aoRolar() {
  topo.classList.toggle('rolou', window.scrollY > 20);
  agendarFixo.classList.toggle('escondido', window.scrollY < 420 || agendaVisivel);
}
window.addEventListener('scroll', aoRolar, { passive: true });
if ('IntersectionObserver' in window) {
  new IntersectionObserver((e) => { agendaVisivel = e[0].isIntersecting; aoRolar(); }, { threshold: .15 }).observe(secaoAgenda);
  const revelar = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (e.isIntersecting) { e.target.classList.add('visto'); revelar.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: .12 });
  document.querySelectorAll('.revela').forEach((el) => revelar.observe(el));
} else {
  document.querySelectorAll('.revela').forEach((el) => el.classList.add('visto'));
}
aoRolar();

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const details = new FormData(bookingForm);
  const time = details.get('time');
  if (!selectedAvailability().slots.includes(time)) {
    renderTimes();
    return;
  }

  const service = services[details.get('service')];
  const professional = professionals[details.get('professional')];
  const date = readableDate.format(new Date(dateField.value + 'T12:00:00Z'));
  const info = document.createElement('p');
  const heading = document.createElement('strong');
  heading.textContent = 'Agendamento simulado';
  info.textContent = service.label + ' com ' + professional.label + ' em ' + date + ' às ' + time
    + ' · ' + service.minutes + ' min · ' + formatPrice.format(service.price) + '. Nenhuma reserva foi feita.';
  confirmation.replaceChildren(heading, info);
  confirmation.hidden = false;
  confirmation.focus();
});
