const MODES = {
  easy: { rows: 6, cols: 10 },
  normal: { rows: 8, cols: 14 },
  hard: { rows: 10, cols: 16 },
};

const TILE_TYPES = [
  { mark: "一", family: "red", suit: "wan", value: 1 },
  { mark: "二", family: "red", suit: "wan", value: 2 },
  { mark: "三", family: "red", suit: "wan", value: 3 },
  { mark: "四", family: "red", suit: "wan", value: 4 },
  { mark: "五", family: "red", suit: "wan", value: 5 },
  { mark: "六", family: "red", suit: "wan", value: 6 },
  { mark: "七", family: "red", suit: "wan", value: 7 },
  { mark: "八", family: "red", suit: "wan", value: 8 },
  { mark: "九", family: "red", suit: "wan", value: 9 },
  { mark: "1", family: "green", suit: "sou", value: 1 },
  { mark: "2", family: "green", suit: "sou", value: 2 },
  { mark: "3", family: "green", suit: "sou", value: 3 },
  { mark: "4", family: "green", suit: "sou", value: 4 },
  { mark: "5", family: "green", suit: "sou", value: 5 },
  { mark: "6", family: "green", suit: "sou", value: 6 },
  { mark: "7", family: "green", suit: "sou", value: 7 },
  { mark: "8", family: "green", suit: "sou", value: 8 },
  { mark: "9", family: "green", suit: "sou", value: 9 },
  { mark: "1", family: "gold", suit: "pin", value: 1 },
  { mark: "2", family: "gold", suit: "pin", value: 2 },
  { mark: "3", family: "gold", suit: "pin", value: 3 },
  { mark: "4", family: "gold", suit: "pin", value: 4 },
  { mark: "5", family: "gold", suit: "pin", value: 5 },
  { mark: "6", family: "gold", suit: "pin", value: 6 },
  { mark: "7", family: "gold", suit: "pin", value: 7 },
  { mark: "8", family: "gold", suit: "pin", value: 8 },
  { mark: "9", family: "gold", suit: "pin", value: 9 },
  { mark: "東", family: "green", suit: "honor" },
  { mark: "南", family: "green", suit: "honor" },
  { mark: "西", family: "green", suit: "honor" },
  { mark: "北", family: "green", suit: "honor" },
  { mark: "中", family: "red", suit: "honor" },
  { mark: "發", family: "green", suit: "honor" },
  { mark: "白", family: "gold", suit: "honor" },
  { mark: "春", family: "gold", suit: "season" },
  { mark: "夏", family: "gold", suit: "season" },
  { mark: "秋", family: "gold", suit: "season" },
  { mark: "冬", family: "gold", suit: "season" },
];

const boardEl = document.querySelector("#board");
const pathLayer = document.querySelector("#pathLayer");
const remainingEl = document.querySelector("#remaining");
const movesEl = document.querySelector("#moves");
const timerEl = document.querySelector("#timer");
const bestEl = document.querySelector("#best");
const messageEl = document.querySelector("#message");
const rankingModeEl = document.querySelector("#rankingMode");
const rankingListEl = document.querySelector("#rankingList");
const clearRankingListEl = document.querySelector("#clearRankingList");
const modeButtons = [...document.querySelectorAll(".mode")];
const clearDialog = document.querySelector("#clearDialog");
const clearTimeEl = document.querySelector("#clearTime");
const clearMovesEl = document.querySelector("#clearMoves");
const TILE_RATIO = 0.68;
const MIN_PATH_PAD = 34;
const RANKING_COOKIE = "shisen_rankings";
const RANKING_STORAGE = "shisen_rankings_fallback";
const RANKING_LIMIT = 5;
const MODE_LABELS = {
  easy: "易",
  normal: "普",
  hard: "難",
};

let mode = "easy";
let rows = 0;
let cols = 0;
let board = [];
let selected = null;
let moves = 0;
let startedAt = 0;
let timerId = 0;
let locked = false;

// 配列をコピーしてランダムに並び替える。
function shuffle(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 秒数を画面表示用の mm:ss 形式に変換する。
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

// 指定名のCookie値を取得する。見つからない場合は空文字を返す。
function readCookie(name) {
  const pair = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${encodeURIComponent(name)}=`));
  return pair ? decodeURIComponent(pair.split("=").slice(1).join("=")) : "";
}

// Cookieへ値を書き込み、実際に保存できたかを真偽値で返す。
function writeCookie(name, value) {
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
  return readCookie(name) === value;
}

// ランキングの初期形を返す。Cookie内ではこの形をJSON文字列で保持する。
function emptyRankings() {
  return { easy: [], normal: [], hard: [] };
}

// Cookieを優先してランキングを読み込む。file://などCookie不可の環境ではlocalStorageを読む。
function loadRankings() {
  try {
    const raw = readCookie(RANKING_COOKIE) || readFallbackStorage() || "{}";
    const parsed = JSON.parse(raw);
    return { ...emptyRankings(), ...parsed };
  } catch {
    return emptyRankings();
  }
}

// localStorageからフォールバック保存したランキングを読む。
function readFallbackStorage() {
  try {
    return localStorage.getItem(RANKING_STORAGE);
  } catch {
    return "";
  }
}

// Cookieが使えない環境向けにlocalStorageへランキングを保存する。
function writeFallbackStorage(value) {
  try {
    localStorage.setItem(RANKING_STORAGE, value);
  } catch {
    setMessage("このブラウザ設定ではランキングを保存できません");
  }
}

// ランキングをCookieへ保存する。Cookie不可ならlocalStorageへフォールバックする。
function saveRankings(rankings) {
  const value = JSON.stringify(rankings);
  if (!writeCookie(RANKING_COOKIE, value)) {
    writeFallbackStorage(value);
  }
}

// 現在の難易度にクリア記録を追加し、上位だけ残して返す。
function addRankingRecord(seconds) {
  const rankings = loadRankings();
  const record = { seconds, moves, date: new Date().toISOString().slice(0, 10) };
  // 同じ秒数の場合は手数が少ない記録を上位にする。
  rankings[mode] = [...rankings[mode], record]
    .sort((a, b) => a.seconds - b.seconds || a.moves - b.moves)
    .slice(0, RANKING_LIMIT);
  saveRankings(rankings);
  return rankings[mode];
}

// 現在の難易度に合わせてランキング表示と最速表示を更新する。
function updateRankingView(list = loadRankings()[mode]) {
  rankingModeEl.textContent = MODE_LABELS[mode];
  bestEl.textContent = list.length ? formatTime(list[0].seconds) : "--:--";
  renderRankingList(rankingListEl, list);
}

// ランキング配列から表示用のDOMを作り直す。
function renderRankingList(target, list) {
  target.innerHTML = "";
  if (!list.length) {
    const empty = document.createElement("li");
    empty.className = "empty-ranking";
    empty.textContent = "記録なし";
    target.append(empty);
    return;
  }

  list.forEach((record) => {
    const item = document.createElement("li");
    item.innerHTML = `<strong>${formatTime(record.seconds)}</strong><span>${record.moves}手</span><small>${record.date}</small>`;
    target.append(item);
  });
}

// ゲーム開始時刻を記録し、タイマー表示を更新し続ける。
function startTimer() {
  clearInterval(timerId);
  startedAt = Date.now();
  timerEl.textContent = "00:00";
  timerId = setInterval(() => {
    timerEl.textContent = formatTime(Math.floor((Date.now() - startedAt) / 1000));
  }, 500);
}

// 指定された盤面サイズ分の牌ペアを作り、位置だけシャッフルする。
function makeDeck(size) {
  const pairCount = size / 2;
  const deck = [];
  for (let i = 0; i < pairCount; i++) {
    const typeIndex = i % TILE_TYPES.length;
    const type = TILE_TYPES[typeIndex];
    deck.push({ id: typeIndex, ...type });
    deck.push({ id: typeIndex, ...type });
  }
  return shuffle(deck);
}

// 難易度に応じて盤面、状態、表示を初期化して新しいゲームを始める。
function newGame(nextMode = mode) {
  mode = nextMode;
  rows = MODES[mode].rows;
  cols = MODES[mode].cols;
  selected = null;
  moves = 0;
  locked = false;
  hideClearDialog();
  board = makeDeck(rows * cols);

  boardEl.style.setProperty("--rows", rows);
  boardEl.style.setProperty("--cols", cols);
  boardEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  boardEl.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
  fitBoardToViewport();
  modeButtons.forEach((button) => button.classList.toggle("active", button.dataset.mode === mode));
  updateRankingView();
  startTimer();
  clearPath();
  render();
  ensureMove();
  setMessage("同じ牌を2回まで曲がる線でつなげます");
}

// 現在のboard配列をもとに、牌または空セルを盤面へ描画する。
function render() {
  boardEl.innerHTML = "";
  board.forEach((tile, index) => {
    if (!tile) {
      const empty = document.createElement("div");
      empty.className = "empty";
      boardEl.append(empty);
      return;
    }

    const button = document.createElement("button");
    button.className = "tile";
    button.type = "button";
    button.dataset.index = index;
    button.dataset.family = tile.family;
    button.dataset.suit = tile.suit;
    if (tile.value) button.dataset.value = tile.value;
    button.setAttribute("aria-label", `${tile.mark} の牌`);
    button.innerHTML = tileFace(tile);
    if (selected === index) button.classList.add("selected");
    boardEl.append(button);
  });
  updateStats();
}

// 牌データから牌面のHTMLを組み立てる。
function tileFace(tile) {
  if (tile.suit === "pin") {
    return `<span class="pips">${tilePositions(tile.value).map((pos) => `<i data-pos="${pos}"></i>`).join("")}</span>`;
  }

  if (tile.suit === "sou") {
    return `<span class="bamboo">${tilePositions(tile.value).map((pos) => `<i data-pos="${pos}"></i>`).join("")}</span>`;
  }

  if (tile.suit === "wan") {
    return `<span class="corner top">${tile.mark}</span><span class="mark">${tile.mark}</span><span class="submark">萬</span>`;
  }

  if (tile.suit === "season") {
    return `<span class="corner top">${tile.mark}</span><span class="flower"></span><span class="mark">${tile.mark}</span>`;
  }

  return `<span class="corner top">${tile.mark}</span><span class="mark">${tile.mark}</span><span class="corner bottom">${tile.mark}</span>`;
}

// 筒子と索子の1から9を、3x3グリッド上の配置番号へ変換する。
function tilePositions(value) {
  const layouts = {
    1: [5],
    2: [1, 9],
    3: [1, 5, 9],
    4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9],
    6: [1, 3, 4, 6, 7, 9],
    7: [1, 3, 4, 5, 6, 7, 9],
    8: [1, 2, 3, 4, 6, 7, 8, 9],
    9: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  };
  return layouts[value] || [5];
}

// 残り牌数と手数を画面に反映する。
function updateStats() {
  remainingEl.textContent = board.filter(Boolean).length;
  movesEl.textContent = moves;
}

// ヘッダー下の短い状態メッセージを更新する。
function setMessage(text) {
  messageEl.textContent = text;
}

// board配列の添字を、外周1マス分を含む探索用座標に変換する。
function pos(index) {
  return { r: Math.floor(index / cols) + 1, c: (index % cols) + 1 };
}

// 探索用座標をboard配列の添字に戻す。
function idx(r, c) {
  return (r - 1) * cols + (c - 1);
}

// 指定座標が経路をふさぐ牌かどうかを判定する。
function isBlocked(r, c, from, to) {
  if (r < 1 || r > rows || c < 1 || c > cols) return false;
  const index = idx(r, c);
  return index !== from && index !== to && Boolean(board[index]);
}

// 2回まで曲がれる経路があるかを幅優先探索で調べる。
function findPath(from, to) {
  if (from === to || !board[from] || !board[to] || board[from].id !== board[to].id) return null;

  // 外周の空白も通れるように、0行/0列からrows+1/cols+1までを探索範囲にする。
  const start = pos(from);
  const goal = pos(to);
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 0, dc: 1 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
  ];
  const queue = [{ ...start, dir: -1, turns: 0, path: [start] }];
  const seen = new Map();

  while (queue.length) {
    const current = queue.shift();
    if (current.r === goal.r && current.c === goal.c) return current.path;

    dirs.forEach((dir, dirIndex) => {
      const turns = current.dir === -1 || current.dir === dirIndex ? current.turns : current.turns + 1;
      if (turns > 2) return;

      const next = { r: current.r + dir.dr, c: current.c + dir.dc };
      if (next.r < 0 || next.r > rows + 1 || next.c < 0 || next.c > cols + 1) return;
      if (isBlocked(next.r, next.c, from, to)) return;

      const key = `${next.r},${next.c},${dirIndex}`;
      if ((seen.get(key) ?? 3) <= turns) return;
      seen.set(key, turns);

      const path = current.dir === dirIndex
        ? [...current.path.slice(0, -1), next]
        : [...current.path, next];
      queue.push({ ...next, dir: dirIndex, turns, path });
    });
  }

  return null;
}

// 探索用座標から、SVG上で線を引くための牌中心座標を求める。
function boardPoint(point) {
  const metrics = boardMetrics();
  return {
    x: (point.c - 1) * metrics.pitchW + metrics.cellW / 2,
    y: (point.r - 1) * metrics.pitchH + metrics.cellH / 2,
  };
}

// 盤面のセル幅、高さ、隙間をまとめて取得する。
function boardMetrics() {
  const style = getComputedStyle(boardEl);
  const gap = Number.parseFloat(style.columnGap) || 0;
  const cellW = (boardEl.clientWidth - gap * (cols - 1)) / cols;
  const cellH = (boardEl.clientHeight - gap * (rows - 1)) / rows;
  const pitchW = cellW + gap;
  const pitchH = cellH + gap;
  return { cellW, cellH, gap, pitchW, pitchH };
}

// 現在のブラウザ表示領域に収まる最大サイズで盤面を固定する。
function fitBoardToViewport() {
  if (!rows || !cols) return;
  const shell = boardEl.parentElement;
  const shellStyle = getComputedStyle(shell);
  const shellPaddingX = Number.parseFloat(shellStyle.paddingLeft) + Number.parseFloat(shellStyle.paddingRight);
  const shellPaddingY = Number.parseFloat(shellStyle.paddingTop) + Number.parseFloat(shellStyle.paddingBottom);
  const shellRect = shell.getBoundingClientRect();
  const availableWidth = Math.max(220, shell.clientWidth - shellPaddingX);
  const availableHeight = Math.max(180, window.innerHeight - shellRect.top - shellPaddingY - 22);
  const ratio = (cols * TILE_RATIO) / rows;
  const width = Math.min(availableWidth, availableHeight * ratio);
  const height = width / ratio;
  boardEl.style.width = `${Math.floor(width)}px`;
  boardEl.style.height = `${Math.floor(height)}px`;
}

// 消せる牌同士を結ぶ線をSVGで描画する。
function drawPath(path) {
  clearPath();
  fitBoardToViewport();
  const shellRect = boardEl.parentElement.getBoundingClientRect();
  const boardRect = boardEl.getBoundingClientRect();
  const metrics = boardMetrics();
  const pathPad = Math.ceil(Math.max(MIN_PATH_PAD, metrics.cellW / 2 + metrics.gap + 8, metrics.cellH / 2 + metrics.gap + 8));
  pathLayer.style.left = `${boardRect.left - shellRect.left - pathPad}px`;
  pathLayer.style.top = `${boardRect.top - shellRect.top - pathPad}px`;
  pathLayer.style.width = `${boardRect.width + pathPad * 2}px`;
  pathLayer.style.height = `${boardRect.height + pathPad * 2}px`;
  const points = path.map(boardPoint).map((point) => `${point.x},${point.y}`).join(" ");
  pathLayer.setAttribute("viewBox", `${-pathPad} ${-pathPad} ${boardRect.width + pathPad * 2} ${boardRect.height + pathPad * 2}`);
  const line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  line.setAttribute("points", points);
  pathLayer.append(line);
  setTimeout(clearPath, 280);
}

// 牌を結ぶ線を消す。
function clearPath() {
  pathLayer.innerHTML = "";
}

// board配列の添字から、対応する牌DOMを取得する。
function tileEls(indexes) {
  return indexes.map((index) => boardEl.querySelector(`[data-index="${index}"]`)).filter(Boolean);
}

// 2枚の牌が消せるか判定し、消せる場合はアニメーション後に盤面から取り除く。
function tryPair(first, second) {
  const path = findPath(first, second);
  if (!path) {
    setMessage("その組み合わせはつながりません");
    selected = second;
    render();
    return;
  }

  locked = true;
  moves += 1;
  drawPath(path);
  tileEls([first, second]).forEach((tile) => tile.classList.add("removing"));
  setTimeout(() => {
    board[first] = null;
    board[second] = null;
    selected = null;
    locked = false;
    render();
    if (board.every((tile) => !tile)) finishGame();
    else ensureMove();
  }, 170);
}

// 牌クリック時の選択、選択解除、ペア判定を処理する。
function handleTileClick(event) {
  const tileEl = event.target.closest(".tile");
  if (locked) return;

  if (!tileEl) {
    if (selected !== null) {
      selected = null;
      clearHint();
      render();
      setMessage("選択を解除しました");
    }
    return;
  }

  const index = Number(tileEl.dataset.index);
  if (!board[index]) return;

  clearHint();
  if (selected === null) {
    selected = index;
    render();
    setMessage("もう一枚を選んでください");
    return;
  }

  // 2枚目のクリックは、消せるペア判定または次の選択牌への切り替えになる。
  if (selected === index) {
    selected = null;
    render();
    setMessage("選択を解除しました");
    return;
  }

  tryPair(selected, index);
}

// 現在の盤面から、消せるペアを1組探す。
function findMove() {
  const byId = new Map();
  board.forEach((tile, index) => {
    if (!tile) return;
    if (!byId.has(tile.id)) byId.set(tile.id, []);
    byId.get(tile.id).push(index);
  });

  for (const indexes of byId.values()) {
    for (let i = 0; i < indexes.length; i++) {
      for (let j = i + 1; j < indexes.length; j++) {
        const path = findPath(indexes[i], indexes[j]);
        if (path) return { first: indexes[i], second: indexes[j], path };
      }
    }
  }
  return null;
}

// ヒント表示用の強調を消す。
function clearHint() {
  document.querySelectorAll(".hint").forEach((tile) => tile.classList.remove("hint"));
}

// 消せるペアを1組強調表示する。手詰まりなら残り牌を混ぜる。
function showHint() {
  clearHint();
  const move = findMove();
  if (!move) {
    setMessage("手詰まりです。混ぜます");
    reshuffleRemaining();
    return;
  }
  selected = null;
  render();
  tileEls([move.first, move.second]).forEach((tile) => tile.classList.add("hint"));
  drawPath(move.path);
  setMessage("この2枚が消せます");
}

// 消えていない牌だけを集め、位置をシャッフルする。
function reshuffleRemaining() {
  clearHint();
  selected = null;
  const openIndexes = [];
  const tiles = [];
  board.forEach((tile, index) => {
    if (!tile) return;
    openIndexes.push(index);
    tiles.push(tile);
  });

  const shuffled = shuffle(tiles);
  openIndexes.forEach((index, i) => {
    board[index] = shuffled[i];
  });
  render();
  ensureMove();
}

// 少なくとも1組は消せるように、必要なら残り牌を並び替える。
function ensureMove() {
  let attempts = 0;
  let changed = false;
  while (!findMove() && attempts < 30) {
    const openIndexes = [];
    const tiles = [];
    board.forEach((tile, index) => {
      if (!tile) return;
      openIndexes.push(index);
      tiles.push(tile);
    });
    shuffle(tiles).forEach((tile, i) => {
      board[openIndexes[i]] = tile;
    });
    changed = true;
    attempts += 1;
  }
  if (!findMove()) setMessage("手詰まりです。混ぜるを押してください");
  if (changed) render();
}

// クリア時の記録保存、ランキング更新、結果表示をまとめて行う。
function finishGame() {
  clearInterval(timerId);
  const seconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
  const currentRanking = addRankingRecord(seconds);
  updateRankingView(currentRanking);
  setMessage(`クリア ${formatTime(seconds)} / ${moves}手`);
  showClearDialog(seconds, currentRanking);
}

// クリア結果のポップアップを表示する。
function showClearDialog(seconds, currentRanking) {
  clearTimeEl.textContent = formatTime(seconds);
  clearMovesEl.textContent = moves;
  renderRankingList(clearRankingListEl, currentRanking);
  clearDialog.classList.remove("hidden");
}

// クリア結果のポップアップを閉じる。
function hideClearDialog() {
  clearDialog.classList.add("hidden");
}

boardEl.addEventListener("click", handleTileClick);
document.querySelector("#newGame").addEventListener("click", () => newGame());
document.querySelector("#hint").addEventListener("click", showHint);
document.querySelector("#shuffle").addEventListener("click", () => {
  reshuffleRemaining();
  setMessage("残りの牌を混ぜました");
});
modeButtons.forEach((button) => {
  button.addEventListener("click", () => newGame(button.dataset.mode));
});
document.querySelector("#closeDialog").addEventListener("click", hideClearDialog);
clearDialog.addEventListener("click", (event) => {
  if (event.target === clearDialog) hideClearDialog();
});
window.addEventListener("resize", () => {
  fitBoardToViewport();
  clearPath();
});

newGame("easy");
