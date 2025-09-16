let eyeImg;
let processedEyeImg;
let video;
let bodyPose;
let poses = [];

let moveCount = 0;
let lastPupilX = 0;
let isMovingRight = true;
let state = 'tracking'; // 'tracking' or 'message'

let messageStartTime; // To store the time when the message screen appears
let messageDuration = 60000; // 60 seconds in milliseconds

function preload() {
  eyeImg = loadImage('Eye empty from adobe stock.png');
  bodyPose = ml5.bodyPose();
}

function setup() {
  createCanvas(windowWidth, windowHeight);

  // --- Image Processing ---
  processedEyeImg = createImage(eyeImg.width, eyeImg.height);
  processedEyeImg.loadPixels();
  eyeImg.loadPixels();

  for (let i = 0; i < eyeImg.pixels.length; i += 4) {
    let r = eyeImg.pixels[i];
    let g = eyeImg.pixels[i + 1];
    let b = eyeImg.pixels[i + 2];
    let a = eyeImg.pixels[i + 3];

    if (r < 50 && g < 50 && b < 50) {
      processedEyeImg.pixels[i] = 255;
      processedEyeImg.pixels[i + 1] = 255;
      processedEyeImg.pixels[i + 2] = 255;
      processedEyeImg.pixels[i + 3] = a;
    } else if (r > 200 && g > 200 && b > 200) {
      processedEyeImg.pixels[i] = 0;
      processedEyeImg.pixels[i + 1] = 0;
      processedEyeImg.pixels[i + 2] = 0;
      processedEyeImg.pixels[i + 3] = 0;
    } else {
      processedEyeImg.pixels[i] = r;
      processedEyeImg.pixels[i + 1] = g;
      processedEyeImg.pixels[i + 2] = b;
      processedEyeImg.pixels[i + 3] = a;
    }
  }
  processedEyeImg.updatePixels();

  // --- MoveNet Setup ---
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  bodyPose.detectStart(video, gotPoses);
}

function draw() {
  if (state === 'tracking') {
    background(0);

    let targetX = width / 2;
    let targetY = height / 2;

    if (poses.length > 0) {
      let nose = poses[0].keypoints[0];

      if (nose.confidence > 0.5) {
        targetX = nose.x;
        targetY = nose.y;
      }
    }

    let pupilRange = 40;

    let eye1X = width / 2 - 150;
    let eye1Y = height / 2;
    imageMode(CENTER);
    image(processedEyeImg, eye1X, eye1Y, 400, 400);

    let pupil1X = map(targetX, 0, video.width, eye1X - pupilRange, eye1X + pupilRange);
    let pupil1Y = eye1Y-50;

    noStroke();
    fill(255);
    ellipse(pupil1X, pupil1Y, 30, 30);

    let eye2X = width / 2 + 150;
    let eye2Y = height / 2;
    image(processedEyeImg, eye2X, eye2Y, 400, 400);

    let pupil2X = map(targetX, 0, video.width, eye2X - pupilRange, eye2X + pupilRange);
    let pupil2Y = eye2Y-50;

    noStroke();
    fill(255);
    ellipse(pupil2X, pupil2Y, 30, 30);

    // --- Pupil Movement Tracking Logic ---
    let currentPupilX = pupil1X;
    let movementThreshold = 5;

    if (abs(currentPupilX - lastPupilX) > movementThreshold) {
      if (currentPupilX > lastPupilX && !isMovingRight) {
        isMovingRight = true;
        moveCount++;
      } else if (currentPupilX < lastPupilX && isMovingRight) {
        isMovingRight = false;
        moveCount++;
      }
    }
    lastPupilX = currentPupilX;

    if (moveCount >= 15) {
      state = 'message';
      messageStartTime = millis();
      moveCount = 0;
    }
  } else if (state === 'message') {
    background(0);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(48);
    text("You ever feel watched?", width / 2, height / 2 - 50);
    textSize(32);
    text("This can be why.", width / 2, height / 2 + 20);

    if (millis() - messageStartTime >= messageDuration) {
      state = 'tracking';
    }
  }
}

function gotPoses(results) {
  poses = results;
}