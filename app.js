var LAT = 40.4346;
var LON = -3.8148;
var CALENDAR_API_KEY = 'AIzaSyDKKHKOiGqqTrQoRgDs06YeutloGJBmSrc';
var CALENDAR_ID = 'borjaperezh@gmail.com';

var WMO_ICONS = {
  0:'☀️', 1:'🌤️', 2:'⛅', 3:'☁️',
  45:'🌫️', 48:'🌫️',
  51:'🌦️', 53:'🌦️', 55:'🌧️',
  61:'🌧️', 63:'🌧️', 65:'🌧️',
  71:'🌨️', 73:'🌨️', 75:'❄️',
  80:'🌦️', 81:'🌧️', 82:'⛈️',
  95:'⛈️', 96:'⛈️', 99:'⛈️'
};

var DAYS_ES = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
var MONTHS_ES = ['enero','febrero','marzo','abril','mayo','junio',
                 'julio','agosto','septiembre','octubre','noviembre','diciembre'];
var MONTHS_SHORT = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function updateClock() {
  var now = new Date();
  var h = String(now.getHours()).padStart(2,'0');
  var m = String(now.getMinutes()).padStart(2,'0');
  document.getElementById('clock').textContent = h + ':' + m;
  var dayNames = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  document.getElementById('date').textContent =
    dayNames[now.getDay()] + ', ' + now.getDate() + ' de ' +
    MONTHS_ES[now.getMonth()] + ' de ' + now.getFullYear();
}

function getDesc(code) {
  var map = {
    0:'Despejado', 1:'Mayormente despejado', 2:'Parcialmente nublado', 3:'Nublado',
    45:'Niebla', 48:'Niebla', 51:'Llovizna', 53:'Llovizna', 55:'Llovizna intensa',
    61:'Lluvia leve', 63:'Lluvia', 65:'Lluvia intensa',
    71:'Nieve leve', 73:'Nieve', 75:'Nieve intensa',
    80:'Chubascos', 81:'Chubascos', 82:'Chubascos fuertes',
    95:'Tormenta', 96:'Tormenta', 99:'Tormenta'
  };
  return map[code] || 'Variable';
}

function loadWeather() {
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT +
    '&longitude=' + LON +
    '&hourly=temperature_2m,weathercode' +
    '&daily=temperature_2m_max,temperature_2m_min,weathercode' +
    '&current_weather=true&timezone=Europe%2FMadrid&forecast_days=7';

  var xhr = new XMLHttpRequest();
  xhr.open('GET', url, true);
  xhr.onload = function() {
    if (xhr.status === 200) {
      var data = JSON.parse(xhr.responseText);
      var current = data.current_weather;
      document.getElementById('temp-now').textContent = Math.round(current.temperature) + '°';
      document.getElementById('desc-now').textContent = getDesc(current.weathercode);

      var nowHour = new Date().getHours();
      var hourlyDiv = document.getElementById('hourly');
      hourlyDiv.innerHTML = '';
      var times = data.hourly.time;
      var temps = data.hourly.temperature_2m;
      var codes = data.hourly.weathercode;
      var today = new Date().toISOString().split('T')[0];
      var shown = 0;
      for (var i = 0; i < times.length && shown < 12; i++) {
        var parts = times[i].split('T');
        var dayPart = parts[0];
        var hour = parseInt(parts[1]);
        if (dayPart !== today) continue;
        if (hour < nowHour - 1) continue;
        var card = document.createElement('div');
        card.className = 'hour-card' + (hour === nowHour ? ' now' : '');
        card.innerHTML = '<div class="hour-time">' + hour + 'h</div>' +
          '<div class="hour-icon">' + (WMO_ICONS[codes[i]] || '🌡️') + '</div>' +
          '<div class="hour-temp">' + Math.round(temps[i]) + '°</div>';
        hourlyDiv.appendChild(card);
        shown++;
      }

      var weekDiv = document.getElementById('weekly');
      weekDiv.innerHTML = '';
      for (var j = 0; j < 7; j++) {
        var d = new Date(data.daily.time[j] + 'T12:00:00');
        var dc = document.createElement('div');
        dc.className = 'day-card';
        dc.innerHTML = '<div class="day-name">' + DAYS_ES[d.getDay()] + '</div>' +
          '<div class="day-icon">' + (WMO_ICONS[data.daily.weathercode[j]] || '🌡️') + '</div>' +
          '<div class="day-temps">' + Math.round(data.daily.temperature_2m_max[j]) + '°<br>' +
          '<span class="day-min">' + Math.round(data.daily.temperature_2m_min[j]) + '°</span></div>';
        weekDiv.appendChild(dc);
      }
    }
  };
  xhr.send();
}

function loadCalendar() {
  var now = new Date();
  var start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  var end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59).toISOString();
  var url = 'https://www.googleapis.com/calendar/v3/calendars/' +
    encodeURIComponent(CALENDAR_ID) + '/events' +
    '?key=' + CALENDAR_API_KEY +
    '&timeMin=' + encodeURIComponent(start) +
    '&timeMax=' + encodeURIComponent(end) +
    '&orderBy=startTime&singleEvents=true&maxResults=20';

  var xhr = new XMLHttpRequest();
  xhr.open('GET', url, true);
  xhr.onload = function() {
    var div = document.getElementById('events');
    if (xhr.status === 200) {
      var data = JSON.parse(xhr.responseText);
      if (!data.items || data.items.length === 0) {
        div.innerHTML = '<div class="event-loading">No hay eventos este mes.</div>';
        return;
      }
      var colors = ['', 'color-1', 'color-2', 'color-3', 'color-4'];
      var html = '';
      var today = new Date();
      for (var i = 0; i < data.items.length; i++) {
        var ev = data.items[i];
        var evStart = ev.start.dateTime || ev.start.date;
        var d = new Date(evStart);
        var dateLabel = d.toDateString() === today.toDateString()
          ? 'Hoy'
          : d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
        var timeLabel = ev.start.dateTime
          ? String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0')
          : 'Todo el día';
        var colorClass = colors[i % colors.length];
        html += '<div class="event-item ' + colorClass + '">' +
          '<div class="event-date">' + dateLabel + '</div>' +
          '<div class="event-title">' + (ev.summary || 'Sin título') + '</div>' +
          '<div class="event-time">' + timeLabel + '</div>' +
          '</div>';
      }
      div.innerHTML = html;
    } else {
      div.innerHTML = '<div class="event-loading">Error al cargar el calendario.</div>';
    }
  };
  xhr.onerror = function() {
    document.getElementById('events').innerHTML =
      '<div class="event-loading">Error de conexión.</div>';
  };
  xhr.send();
}

updateClock();
loadWeather();
loadCalendar();
setInterval(updateClock, 1000);
setInterval(loadWeather, 600000);
setInterval(loadCalendar, 300000);
