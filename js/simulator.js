const cube = document.getElementById("cube");

/* =========================
   CAMERA ROTATION
========================= */

let rotationX = -25;
let rotationY = 35;
let history = [];
let isDragging = false;
let prevX, prevY;

const turn1 = new Audio("/assets/sounds/turn.mp3");
const turn2 = new Audio("/assets/sounds/turn.mp3");

let soundToggle = false;

function playTurn(){
  const s = soundToggle ? turn1 : turn2;
  soundToggle = !soundToggle;
  s.currentTime = 0;
  s.play();
}

// unlock audio after first interaction
document.addEventListener("click", () => {

  turn1.play().then(() => {
    turn1.pause();
    turn1.currentTime = 0;
  });

  turn2.play().then(() => {
    turn2.pause();
    turn2.currentTime = 0;
  });

}, { once: true });

let view = {
  front: "F",
  back: "B",
  right: "R",
  left: "L",
  up: "U",
  down: "D"
};

cube.addEventListener("mousedown", e => {
  isDragging = true;
  prevX = e.clientX;
  prevY = e.clientY;
});

window.addEventListener("mouseup", () => {
  isDragging = false;
});

window.addEventListener("mousemove", e => {
  if (!isDragging) return;

  const dx = e.clientX - prevX;
  const dy = e.clientY - prevY;

  rotationY += dx * 0.4;
  rotationX -= dy * 0.4;

  cube.style.transform =
    `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;

  prevX = e.clientX;
  prevY = e.clientY;
});

function isSolved() {

  return Object.values(cubeState).every(face =>
    face.every(c => c === face[0])
  );
}

/* =========================
   MODE (UI ONLY)
========================= */

let interactionMode = "locked";


let autoTimer = null;

function autoSolve() {

  if (autoTimer) return;

  autoTimer = setInterval(() => {

    if (isSolved()) {
        clearInterval(autoTimer);
        autoTimer = null;
        recording = true;
        return;
        }

    // if (solveIndex >= solution.length) {
    //   clearInterval(autoTimer);
    //   autoTimer = null;
    //   return;
    // }

    animateMove(solution[solveIndex]);
    solveIndex++;

  }, 350);
}
function toggleMode() {

  interactionMode =
    interactionMode === "locked" ? "unlocked" : "locked";

  const label = document.getElementById("modeLabel");
  const btn = document.getElementById("modeBtn");

  if (interactionMode === "locked") {

    label.textContent = "Mode: Locked";
    btn.textContent = "Unlock";

  } else {

    label.textContent = "Mode: Unlocked";
    btn.textContent = "Lock";

    // ⭐ Snap to solving orientation
    rotationX = -25;
    rotationY = 35;

    cube.style.transform =
      `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;
  }
}

/* =========================
   CUBE STATE
========================= */

function createSolvedCube() {
  return {
    U: Array(9).fill("white"),
    D: Array(9).fill("yellow"),
    F: Array(9).fill("green"),
    B: Array(9).fill("blue"),
    L: Array(9).fill("orange"),
    R: Array(9).fill("red")
  };
}

let cubeState = createSolvedCube();

/* =========================
   UPDATE VISUALS
========================= */

function updateCube() {
  const faces = ["F","B","R","L","U","D"];
  const classes = ["front","back","right","left","top","bottom"];

  faces.forEach((face, i) => {
    const squares = document.querySelectorAll(
      `.${classes[i]} .square`
    );

    squares.forEach((sq, j) => {
      sq.className = "square " + cubeState[face][j];
    });
  });
}

updateCube();

let animating = false;

function animateMove(type) {

  if (animating) return;

  animating = true;

  // Direction for animation
  let axis = "Y";
  let dir = 1;

  if (type.startsWith("R") || type.startsWith("L"))
    axis = "X";

  if (type.endsWith("prime"))
    dir = -1;

  // Small visual twist
  cube.style.transition = "transform 0.25s ease";

  cube.style.transform =
    `rotateX(${rotationX + (axis==="X"?dir*12:0)}deg)
     rotateY(${rotationY + (axis==="Y"?dir*12:0)}deg)`;

  setTimeout(() => {

    cube.style.transition = "";

    // Apply real cube logic
    move(type);

    // Restore orientation
    cube.style.transform =
      `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;

    animating = false;

  }, 250);
}

/* =========================
   MOVE DISPATCHER
========================= */

function invertMove(m) {

  if (m.endsWith("prime"))
    return m.replace("prime", "");

  return m + "prime";
}

let solution = [];
let solveIndex = 0;

function prepareSolve() {

  solution = history
    .slice()
    .reverse()
    .map(invertMove);

  solveIndex = 0;
}

function stepSolve() {

  if (solveIndex >= solution.length) return;

  animateMove(solution[solveIndex]);
  solveIndex++;
}

function move(type) {

  history.push(type);
  playTurn();

  if (type === "R") rotateR();
  if (type === "Rprime") rotateRprime();

  if (type === "U") rotateU();
  if (type === "Uprime") rotateUprime();

  if (type === "D") rotateD();
  if (type === "Dprime") rotateDprime();

  if (type === "L") rotateL();
  if (type === "Lprime") rotateLprime();

  if (type === "F") rotateF();
  if (type === "Fprime") rotateFprime();

  updateCube();
}


function getViewMapping() {

  let y = ((rotationY % 360) + 360) % 360;
  let x = Math.max(Math.min(rotationX, 120), -120);

  // ---- Horizontal orientation ----
  let horizontal;

  if (y >= 315 || y < 45)
    horizontal = { front:"F", right:"R", back:"B", left:"L" };
  else if (y < 135)
    horizontal = { front:"L", right:"F", back:"R", left:"B" };
  else if (y < 225)
    horizontal = { front:"B", right:"L", back:"F", left:"R" };
  else
    horizontal = { front:"R", right:"B", back:"L", left:"F" };

  // ---- Vertical orientation ----
  let up = "U";
  let down = "D";

  if (x > 60) {
    up = horizontal.front;
    down = horizontal.back;
  }
  else if (x < -60) {
    up = horizontal.back;
    down = horizontal.front;
  }

  return {
    ...horizontal,
    up,
    down
  };
}



function moveRelative(type, prime=false) {

  const map = getViewMapping();

  const face =
    type === "R" ? map.right :
    type === "L" ? map.left  :
    type === "F" ? map.front :
    type === "B" ? map.back  :
    type === "U" ? map.up    :
    type === "D" ? map.down  :
    null;

  if (!face) return;
  if (prime) animateMove(face + "prime");
  else animateMove(face);
}
/* =========================
   FACE ROTATION HELPER
========================= */

function rotateFace(f) {
  return [
    f[6], f[3], f[0],
    f[7], f[4], f[1],
    f[8], f[5], f[2]
  ];
}

/* =========================
   MOVES
========================= */

function rotateR() {
  cubeState.R = rotateFace(cubeState.R);

  const t = [cubeState.U[2], cubeState.U[5], cubeState.U[8]];

  [cubeState.U[2], cubeState.U[5], cubeState.U[8]] =
    [cubeState.F[2], cubeState.F[5], cubeState.F[8]];

  [cubeState.F[2], cubeState.F[5], cubeState.F[8]] =
    [cubeState.D[2], cubeState.D[5], cubeState.D[8]];

  [cubeState.D[2], cubeState.D[5], cubeState.D[8]] =
    [cubeState.B[6], cubeState.B[3], cubeState.B[0]];

  [cubeState.B[6], cubeState.B[3], cubeState.B[0]] = t;
}
function rotateRprime(){ rotateR(); rotateR(); rotateR(); }

function rotateU() {
  cubeState.U = rotateFace(cubeState.U);

  const t = cubeState.F.slice(0,3);

  cubeState.F.splice(0,3, ...cubeState.R.slice(0,3));
  cubeState.R.splice(0,3, ...cubeState.B.slice(0,3));
  cubeState.B.splice(0,3, ...cubeState.L.slice(0,3));
  cubeState.L.splice(0,3, ...t);
}
function rotateUprime(){ rotateU(); rotateU(); rotateU(); }

function rotateD() {
  cubeState.D = rotateFace(cubeState.D);

  const t = cubeState.F.slice(6,9);

  cubeState.F.splice(6,3, ...cubeState.L.slice(6,9));
  cubeState.L.splice(6,3, ...cubeState.B.slice(6,9));
  cubeState.B.splice(6,3, ...cubeState.R.slice(6,9));
  cubeState.R.splice(6,3, ...t);
}
function rotateDprime(){ rotateD(); rotateD(); rotateD(); }

function rotateL() {
  cubeState.L = rotateFace(cubeState.L);

  const t = [cubeState.U[0], cubeState.U[3], cubeState.U[6]];

  [cubeState.U[0], cubeState.U[3], cubeState.U[6]] =
    [cubeState.B[8], cubeState.B[5], cubeState.B[2]];

  [cubeState.B[8], cubeState.B[5], cubeState.B[2]] =
    [cubeState.D[0], cubeState.D[3], cubeState.D[6]];

  [cubeState.D[0], cubeState.D[3], cubeState.D[6]] =
    [cubeState.F[0], cubeState.F[3], cubeState.F[6]];

  [cubeState.F[0], cubeState.F[3], cubeState.F[6]] = t;
}
function rotateLprime(){ rotateL(); rotateL(); rotateL(); }

function rotateF() {
  cubeState.F = rotateFace(cubeState.F);

  const t = [cubeState.U[6], cubeState.U[7], cubeState.U[8]];

  [cubeState.U[6], cubeState.U[7], cubeState.U[8]] =
    [cubeState.L[8], cubeState.L[5], cubeState.L[2]];

  [cubeState.L[8], cubeState.L[5], cubeState.L[2]] =
    [cubeState.D[2], cubeState.D[1], cubeState.D[0]];

  [cubeState.D[2], cubeState.D[1], cubeState.D[0]] =
    [cubeState.R[0], cubeState.R[3], cubeState.R[6]];

  [cubeState.R[0], cubeState.R[3], cubeState.R[6]] = t;
}
function rotateFprime(){ rotateF(); rotateF(); rotateF(); }

/* =========================
   SCRAMBLE / RESET
========================= */

function scramble() {
  const moves = ["R","Rprime","U","Uprime","D","Dprime","L","Lprime","F","Fprime"];
  for (let i=0;i<20;i++)
    move(moves[Math.floor(Math.random()*moves.length)]);
}

function resetCube() {
  cubeState = createSolvedCube();
  updateCube();
}

/* =========================
   KEYBOARD CONTROLS
========================= */

document.addEventListener("keydown", e => {

  const key = e.key.toUpperCase();
  const prime = e.shiftKey;

  const ROT_STEP = 12;

  // ---- CAMERA ROTATION ----
  switch (e.key) {

    case "ArrowLeft":
        rotationY -= ROT_STEP;
        break;

    case "ArrowRight":
        rotationY += ROT_STEP;
        break;

    case "ArrowUp":
        rotationX -= ROT_STEP;
        break;

    case "ArrowDown":
        rotationX += ROT_STEP;
        break;
    }

    // ⭐ Clamp AFTER switch
    rotationX = Math.max(Math.min(rotationX, 120), -120);

  // Normalize horizontal rotation
  rotationY = ((rotationY % 360) + 360) % 360;

  // ---- CUBE MOVES ----
  switch (key) {

    case "R":
      moveRelative("R", prime);
      break;

    case "L":
      moveRelative("L", prime);
      break;

    case "U":
      moveRelative("U", prime);
      break;

    case "D":
      moveRelative("D", prime);
      break;

    case "F":
      moveRelative("F", prime);
      break;

    case "B":
      moveRelative("B", prime);
      break;

    case "S":
      scramble();
      break;

    case "X":
      resetCube();
      break;
  }

  // ---- Apply camera transform ----
  cube.style.transform =
    `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;

});