// =============================================
// CONFIGURACIÓN — CAMBIA ESTOS VALORES
// =============================================
const LAT = 40.4346;
const LON = -3.8148;
const CALENDAR_API_KEY = 'AIzaSyDKKHKOiGqqTrQoRgDs06YeutloGJBmSrc';
const CALENDAR_ID = 'borjaperezh@gmail.com';
// =============================================

const WMO_ICONS = {
  0:'☀️', 1:'🌤️', 2:'⛅', 3:'☁️',
  45:'🌫️', 48:'🌫️',
  51:'🌦️', 53:'🌦️', 55:'🌧️',
  61:'🌧️', 63:'🌧️', 65:'🌧️',
  71:'🌨️', 73:'🌨️', 75:'❄️',
  80:'🌦️', 81:'🌧️', 82:'⛈️',
  95:'⛈️', 96:'⛈️', 99:'⛈️'
};

const DAYS_ES = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio',
                   'julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MONTHS_SHORT = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2,'0');
  const m = String(now.getMinutes()).padStart(2,'0');
  document.getElementById('clock').textContent = h + ':' + m;
  const dayName = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][now.getDay()];
  document.getElementById('date').textContent =
    dayName + ', ' + now.getDate() + ' de ' + MONTHS_ES[now.getMonth()] + ' de ' + now.getFullYear();
}

async function loadWeather() {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}`
    + `&hourly=temperature_2m,weathercode`
    + `&daily=temperature_2m_max,temperature_2m_min,weathercode`
    + `&current_weather=true&timezone=Europe%2FMadrid&forecast_days=7`;
  const res = await fetch(url);
  const data = await res.json();

  const current = data.current_weather;
  document.getElementById('temp-now').textContent = Math.round(current.temperature) + '°';
  document.getElementById('desc-now').textContent = getDesc(current.weathercode);

  // Horas
  const nowHour = new Date().getHours();
  const hourlyDiv = document.getElementById('hourly');
  hourlyDiv.innerHTML = '';
  const times = data.hourly.time;
  const temps = data.hourly.temperature_2m;
  const codes = data.hourly.weathercode;
  let shown = 0;
  for (let i = 0; i < times.length && shown < 12; i++) {
    const hour = parseInt(times[i].split('T')[1]);
    const dayPart = times[i].split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    if (dayPart !== today) continue;
    if (hour < nowHour - 1) continue;
    const card = document.createElement('div');
    card.className = 'hour-card' + (hour === nowHour ? ' now' : '');
    card.innerHTML = `<div class="hour-time">${hour}h</div>
      <div class="hour-icon">${WMO_ICONS[codes[i]] || '🌡️'}</div>
      <div class="hour-temp">${Math.round(temps[i])}°</div>`;
    hourlyDiv.appendChild(card);
    shown++;
  }

  // 7 días
  const weekDiv = document.getElementById('weekly');
  weekDiv.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(data.daily.time[i] + 'T12:00:00');
    const card = document.createElement('div');
    card.className = 'day-card';
    card.innerHTML = `<div class="day-name">${DAYS_ES[d.getDay()]}</div>
      <div class="day-icon">${WMO_ICONS[data.daily.weathercode[i]] || '🌡️'}</div>
      <div class="day-temps">${Math.round(data.daily.temperature_2m_max[i])}°<br>
      <span class="day-min">${Math.round(data.daily.temperature_2m_min[i])}°</span></div>`;
    weekDiv.appendChild(card);
  }
}

function getDesc(code) {
  const map = {0:'Despejado',1:'Mayormente despejado',2:'Parcialmente nublado',3:'Nublado',
    45:'Niebla',48:'Niebla',51:'Llovizna',53:'Llovizna',55:'Llovizna intensa',
    61:'Lluvia leve',63:'Lluvia',65:'Lluvia intensa',71:'Nieve leve',73:'Nieve',75:'Nieve intensa',
    80:'Chubascos',81:'Chubascos',82:'Chubascos fuertes',95:'Tormenta',96:'Tormenta',99:'Tormenta'};
  return map[code] || 'Variable';
}

async function loadCalendar() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59).toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CALENDAR_ID)}/events`
    + `?key=${CALENDAR_API_KEY}&timeMin=${start}&timeMax=${end}&orderBy=startTime&singleEvents=true&maxResults=20`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    const div = document.getElementById('events');
    if (!data.items || data.items.length === 0) {
      div.innerHTML = '<div class="event-loading">No hay eventos este mes.</div>';
      return;
    }
    const colors = ['','color-1','color-2','color-3','color-4'];
    div.innerHTML = data.items.map((ev, i) => {
      const start = ev.start.dateTime || ev.start.date;
      const d = new Date(start);
      const today = new Date();
      let dateLabel = '';
      if (d.toDateString() === today.toDateString()) {
        dateLabel = 'Hoy';
      } else {
        dateLabel = d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
      }
      const timeLabel = ev.start.dateTime
        ? String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0')
        : 'Todo el día';
      const colorClass = colors[i % colors.length];
      return `<div class="event-item ${colorClass}">
        <div class="event-date">${dateLabel}</div>
        <div class="event-title">${ev.summary || 'Sin título'}</div>
        <div class="event-time">${timeLabel}</div>
      </div>`;
    }).join('');
  } catch (e) {
    document.getElementById('events').innerHTML =
      '<div class="event-loading">Error al cargar el calendario. Revisa tu API Key.</div>';
  }
}

// Arranque
updateClock();
loadWeather();
loadCalendar();
setInterval(updateClock, 1000);
setInterval(loadWeather, 600000);    // Actualiza clima cada 10 min
setInterval(loadCalendar, 300000);   // Actualiza eventos cada 5 min