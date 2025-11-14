const video = document.getElementById('webcam');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const alarm = document.getElementById('alarm');
const startBtn = document.getElementById('startBtn');

let lastSpoken = "";
let speaking = false;

function speak(text) {
  if (speaking) return;
  speaking = true;
  const msg = new SpeechSynthesisUtterance(text);
  msg.lang = "en-US";
  msg.rate = 1;
  msg.pitch = 1;
  window.speechSynthesis.speak(msg);
  msg.onend = () => speaking = false;
}

async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  video.srcObject = stream;

  return new Promise((resolve) => {
    video.onloadedmetadata = () => resolve(video);
  });
}

async function detectFrame(model) {
  const predictions = await model.detect(video);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  predictions.forEach(pred => {
    const [x, y, width, height] = pred.bbox;
    ctx.strokeStyle = "lime";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.fillStyle = "lime";
    ctx.font = "16px Poppins";
    ctx.fillText(pred.class, x, y > 10 ? y - 5 : 10);
  });

  const objects = predictions.map(p => p.class.toLowerCase());

  if (objects.length > 0) {
    const sentence = "I can see " + objects.join(", ") + ".";
    if (sentence !== lastSpoken) {
      speak(sentence);
      lastSpoken = sentence;
    }
  } else {
    lastSpoken = "";
  }

  if (objects.some(obj => obj.includes("cell phone"))) {
    alarm.play();
  }

  requestAnimationFrame(() => detectFrame(model));
}

async function runDetection() {
  startBtn.disabled = true;
  startBtn.innerText = "Detecting...";

  const model = await cocoSsd.load();
  await setupCamera();

  video.play();
  speak("Camera started. Ready to detect visible items.");

  detectFrame(model);
  startBtn.innerText = "Running...";
}

startBtn.addEventListener("click", runDetection);
