// LoadThread() adds the video ids to the viewport to be viewed

// showVideo() called automatically after loading, and unhides the player element
//             adds the src with the unique youtube link identifier to the full url
//             Additional feature of number of videos in the queue 

// nextVideo() & previousVideo() uses modulo to easily loop the queue, and allows to go through the queue forwards and backwards 


let currentVideos = [];
let currentIndex = 0;



function loadThread(videoIds) {
  if (!videoIds || videoIds.length === 0) return;

  currentVideos = [...videoIds];
  currentIndex = 0;
  showVideo();
}

function showVideo() {
  const player = document.getElementById("player");
  const videoNav = document.querySelector(".video-nav");

  player.hidden = false;
  videoNav.hidden = false;

  player.src = "https://www.youtube.com/embed/" + currentVideos[currentIndex];

  document.getElementById("video-counter").textContent =
    "Video " + (currentIndex + 1) + " of " + currentVideos.length;
}

function nextVideo() {
  if (currentVideos.length === 0) return; // prevents empty list from playing 

  currentIndex = (currentIndex + 1) % currentVideos.length;
  showVideo();
}
function previousVideo() {
  if (currentVideos.length === 0) return;

  currentIndex = (currentIndex - 1 + currentVideos.length) % currentVideos.length;
  showVideo();
}

function clearVideoPlayer() {
  currentVideos = [];
  currentIndex = 0;

  const player = document.getElementById("player");
  const videoNav = document.querySelector(".video-nav");

  player.src = "";
  player.hidden = true;
  videoNav.hidden = true;

  document.getElementById("video-counter").textContent = "";
}