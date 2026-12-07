
const startButton = document.getElementById("start");
const menu = document.getElementById("menu");
const level = document.getElementById("level");
const board = document.getElementById("board");
const message = document.getElementById("message");

let player = 12;
const target = 3;
const size = 4;
let moves = 0;
let finished = false;

function drawBoard() {
  board.innerHTML = "";

  for (let i = 0; i < size * size; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";

    if (i === player) {
      cell.classList.add("player");
      cell.textContent = "◆";
    } else if (i === target) {
      cell.classList.add("target");
      cell.textContent = "◉";
    }

    board.appendChild(cell);
  }
}

function startGame() {
  player = 12;
  moves = 0;
  finished = false;

  menu.hidden = true;
  level.hidden = false;

  message.textContent = "Mové el núcleo hasta el destino.";
  drawBoard();
}

function move(dx, dy) {
  if (finished) return;

  const x = player % size;
  const y = Math.floor(player / size);

  const newX = x + dx;
  const newY = y + dy;

  if (
    newX < 0 || newX >= size ||
    newY < 0 || newY >= size
  ) return;

  player = newY * size + newX;
  moves++;

  drawBoard();

  if (player === target) {
    finished = true;
    message.textContent =
      "¡NIVEL COMPLETADO! Movimientos: " + moves;
  } else {
    message.textContent = "Movimientos: " + moves;
  }
}

startButton.addEventListener("click", startGame);

const controls = document.createElement("div");
controls.id = "controls";

controls.innerHTML = `
  <button data-x="0" data-y="-1">▲</button>
  <div>
    <button data-x="-1" data-y="0">◀</button>
    <button data-x="0" data-y="1">▼</button>
    <button data-x="1" data-y="0">▶</button>
  </div>
`;

level.appendChild(controls);

controls.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  move(
    Number(button.dataset.x),
    Number(button.dataset.y)
  );
});
