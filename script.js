/* ==============================
    랜덤 배경 이미지
============================== */
function setRandomBackground() {
  
  const url = `https://picsum.photos/1920/1080?random=${Date.now()}`;

  const img = new Image();
  img.onload = () => {
    document.body.style.backgroundImage = `url("${img.src}")`;
  };
  img.onerror = () => {
    document.body.style.backgroundImage = "linear-gradient(135deg, #667eea, #764ba2)";
  };
  img.src = url;
}

setRandomBackground();
document.getElementById("refreshBgBtn").addEventListener("click", setRandomBackground);

/* ==============================
    실시간 시계 + 인사
============================== */
function pad(n){ return String(n).padStart(2,'0'); }
function tickClock(){
  const now = new Date();
  const hh = pad(now.getHours());
  const mm = pad(now.getMinutes());
  const ss = pad(now.getSeconds());
  document.getElementById('clock').textContent = `${hh}:${mm}:${ss}`;

  const h = now.getHours();
  const name = localStorage.getItem('username') || '';
  let msg = (h < 5) ? '좋은 밤입니다' :
            (h < 12) ? '좋은 아침이에요' :
            (h < 18) ? '좋은 오후에요' : '좋은 저녁이에요';
  document.getElementById('greeting').textContent = name ? `${msg}, ${name}님!` : msg;
}
tickClock();
setInterval(tickClock, 1000);

/* ==============================
    로그인 (localStorage)
============================== */
const loginArea = document.getElementById('loginArea');
const loginCard = document.getElementById('loginCard');

function renderLoginArea(){
  const name = localStorage.getItem('username');
  if(name){
    loginArea.innerHTML = `
      <div class="greeting">로그인: <strong>${name}</strong></div>
      <button class="ghost" id="logoutBtn">로그아웃</button>
    `;
    loginCard.style.display = 'none';
    document.getElementById('logoutBtn').onclick = () => {
      localStorage.removeItem('username');
      renderLoginArea();
      loginCard.style.display = '';
      tickClock();
    };
  }else{
    loginArea.innerHTML = '';
    loginCard.style.display = '';
  }
}
renderLoginArea();

document.getElementById('loginBtn').addEventListener('click', () => {
  const v = document.getElementById('usernameInput').value.trim();
  if(!v){ alert('이름을 입력하세요'); return; }
  localStorage.setItem('username', v);
  renderLoginArea(); tickClock();
});
document.getElementById('usernameInput').addEventListener('keydown', e=>{
  if(e.key === 'Enter') document.getElementById('loginBtn').click();
});

/* ==============================
    투두리스트 (localStorage)
============================== */
const TODOS_KEY = 'todos_v1';
const listEl = document.getElementById('todoList');
const inputEl = document.getElementById('todoInput');

function loadTodos(){
  try{ return JSON.parse(localStorage.getItem(TODOS_KEY)) || []; }
  catch{ return []; }
}
function saveTodos(todos){ localStorage.setItem(TODOS_KEY, JSON.stringify(todos)); }

function renderTodos(){
  const todos = loadTodos();
  listEl.innerHTML = '';
  todos.forEach((t, idx) => {
    const li = document.createElement('li'); li.className = 'todo'+(t.done?' done':'');
    li.innerHTML = `
      <div class="todo-left">
        <input type="checkbox" ${t.done ? 'checked':''} data-idx="${idx}" />
        <label>${t.text}</label>
      </div>
      <button class="remove" data-remove="${idx}">삭제</button>
    `;
    listEl.appendChild(li);
  });
}
function addTodo(text){
  const todos = loadTodos();
  todos.push({ text, done:false, ts: Date.now() });
  saveTodos(todos); renderTodos();
}
listEl.addEventListener('change', e=>{
  if(e.target.matches('input[type="checkbox"]')){
    const idx = +e.target.dataset.idx;
    const todos = loadTodos();
    todos[idx].done = e.target.checked;
    saveTodos(todos); renderTodos();
  }
});
listEl.addEventListener('click', e=>{
  if(e.target.dataset.remove){
    const idx = +e.target.dataset.remove;
    const todos = loadTodos().filter((_,i)=> i!==idx);
    saveTodos(todos); renderTodos();
  }
});
document.getElementById('addTodoBtn').addEventListener('click', ()=>{
  const v = inputEl.value.trim(); if(!v) return;
  addTodo(v); inputEl.value=''; inputEl.focus();
});
inputEl.addEventListener('keydown', e=>{
  if(e.key==='Enter'){ document.getElementById('addTodoBtn').click(); }
});
renderTodos();

/* ==============================
    날씨 & 위치 (Geolocation + OpenWeatherMap)
============================== */
const WEATHER_KEY = '1110bbbe036fb4ee5bc0f1dba6afb0ed'; 
const weatherBox = document.getElementById('weatherContent');

async function getWeatherByCoords(lat, lon){
  try{
    const resp = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_KEY}&units=metric&lang=kr`);
    if(!resp.ok) throw new Error('Weather API error');
    const w = await resp.json();
    const icon = w.weather?.[0]?.icon ?? '01d';
    const desc = w.weather?.[0]?.description ?? '';
    weatherBox.innerHTML = `
      <div class="weather-main">
        <img alt="" src="https://openweathermap.org/img/wn/${icon}@2x.png">
        <div>
          <div class="temp">${Math.round(w.main.temp)}°C</div>
          <div class="meta">${w.name} · ${desc}</div>
          <div class="meta">체감 ${Math.round(w.main.feels_like)}°C · 습도 ${w.main.humidity}% · 바람 ${Math.round(w.wind.speed)} m/s</div>
        </div>
      </div>
      <button id="refreshWx" class="ghost">새로고침</button>
    `;
    document.getElementById('refreshWx').onclick = () => getWeather();
  }catch(err){
    weatherBox.innerHTML = `<p class="meta">날씨를 불러오지 못했습니다. (키/네트워크 확인)</p>
      <button id="retryWx">다시 시도</button>`;
    document.getElementById('retryWx').onclick = () => getWeather();
  }
}

function getWeather(){
  if(!navigator.geolocation){
    weatherBox.innerHTML = `<p class="meta">이 브라우저는 위치 기능을 지원하지 않습니다.</p>`;
    return;
  }
  weatherBox.innerHTML = `<p class="meta">현재 위치를 가져오는 중...</p>`;
  navigator.geolocation.getCurrentPosition(
    pos => getWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
    err => {
      weatherBox.innerHTML = `<p class="meta">위치 권한이 거부되었습니다. 브라우저 설정을 확인하세요.</p>
        <button id="retryWx">다시 시도</button>`;
      document.getElementById('retryWx').onclick = () => getWeather();
    },
    { enableHighAccuracy:true, timeout: 10000, maximumAge: 300000 }
  );
}
document.getElementById('getWeatherBtn').addEventListener('click', getWeather);
