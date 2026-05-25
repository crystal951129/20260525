/**
 * 台北市即時雨量地圖顯示系統 (使用 Mappa.js)
 */

let rainData = null;
let lastUpdateTime = "";
const API_URL = 'https://wic.gov.taipei/OpenData/API/Rain/Get?stationNo=&loginId=open_rain&dataKey=85452C1D';
const PROXY_URL = 'https://corsproxy.io/?';

let mappa;
let myMap;
let canvas;

// 地圖初始設定：台北市中心座標
const options = {
  lat: 25.0478,
  lng: 121.5319,
  zoom: 12,
  style: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
};

function preload() {
  // 移除 preload 中的阻塞載入，讓畫面先顯示
}

function loadRainData() {
  // 將原始網址進行編碼並接在代理伺服器之後
  const finalUrl = PROXY_URL + encodeURIComponent(API_URL);
  
  // 載入 JSON 資料
  loadJSON(finalUrl, (data) => {
    // 處理部分代理伺服器可能回傳包裹後的資料
    if (data && data.contents) {
      rainData = typeof data.contents === 'string' ? JSON.parse(data.contents) : data.contents;
    } else {
      rainData = data;
    }
    handleData(rainData);
  }, handleError);
}

function handleData(data) {
  console.log("資料接收成功:", data);
  lastUpdateTime = new Date().toLocaleTimeString();
}

function handleError(err) {
  console.error("資料載入失敗，可能是代理伺服器異常或 API 格式變動", err);
}

function setup() {
  // 建立全螢幕畫布並與 Mappa 綁定
  canvas = createCanvas(windowWidth, windowHeight);
  textFont('sans-serif'); // 確保中文顯示正常
  
  // 安全檢查：確保 Mappa 已經載入
  if (typeof Mappa === 'undefined') {
    console.error("Mappa 函式庫尚未載入，請檢查 HTML 中的 script 標籤順序。");
    return;
  }

  // 初始化 Mappa
  mappa = new Mappa('Leaflet');
  myMap = mappa.tileMap(options);
  myMap.overlay(canvas);
  
  // 在 setup 中啟動第一次載入
  loadRainData();
}

function draw() {
  // 清除背景，讓地圖圖層顯示出來
  clear();

  if (rainData && (Array.isArray(rainData) || typeof rainData === 'object')) {
    displayRainOnMap();
  }

  // 繪製 UI 資訊欄位 (左上角固定顯示)
  drawUI();
}

function drawUI() {
  push();
  fill(20, 30, 48, 200);
  noStroke();
  rect(10, 10, 350, 100, 10);

  fill(255);
  textAlign(LEFT, TOP);
  textSize(20);
  text("台北市即時雨量地圖", 25, 25);
  
  textSize(14);
  fill(180);
  text("最後更新時間: " + lastUpdateTime, 25, 55);
  text("拖動地圖可查看不同區域，點擊重新讀取", 25, 75);
  pop();
}

function displayRainOnMap() {
  // 確保我們處理的是陣列 (有的 API 會包在屬性裡)
  let list = Array.isArray(rainData) ? rainData : (rainData.data || []);

  for (let i = 0; i < list.length; i++) {
    let station = list[i];
    
    // 將經緯度轉換為畫布上的像素座標
    if (station.lat && station.lon) {
      let pos = myMap.latLngToPixel(station.lat, station.lon);
      
      // 只繪製在畫面內的點
      if (pos.x > 0 && pos.x < width && pos.y > 0 && pos.y < height) {
        // 根據雨量決定顏色 (大於 0mm 顯示藍色，0mm 顯示灰色)
        let val = parseFloat(station.now);
        fill(val > 0 ? color(0, 100, 255, 200) : color(100, 100, 100, 150));
        stroke(255);
        strokeWeight(1);
        ellipse(pos.x, pos.y, 12, 12);

        // 標示站名與雨量
        noStroke();
        fill(0);
        rect(pos.x + 10, pos.y - 12, textWidth(station.stationName) + 40, 20, 4);
        
        fill(255);
        textAlign(LEFT, CENTER);
        textSize(12);
        text(`${station.stationName} (${station.now}mm)`, pos.x + 15, pos.y - 2);
      }
    }
  }
}

function mousePressed() {
  loadRainData();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
