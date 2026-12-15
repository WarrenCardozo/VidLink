let videos = [];
let threads = [];
let currentThread = null;
let selectedThreadIndexes = new Set();

// Extract the video ID from a YouTube link
function getVideoId(link) {
    try {
        const url = new URL(link.trim());
        let videoId = null;

        if (url.protocol !== "https:" &&
            url.protocol !== "http:") {
            return null;
        }

        if (url.hostname === "youtu.be") {
            videoId = url.pathname.split("/")[1];
        } else if (
            ["youtube.com", "www.youtube.com",
                "m.youtube.com"].includes(url.hostname)
        ) {
            if (url.pathname === "/watch") {
                videoId = url.searchParams.get("v");
            } else if (
                url.pathname.startsWith("/shorts/") ||
                url.pathname.startsWith("/embed/")
            ) {
                videoId = url.pathname.split("/")[2];
            }
        }

        if (/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) {
            return videoId;
        }

        return null;

    } catch {
        return null;
    }
}

// Add a video to the current thread
function addVideo() {
    const input = document.getElementById("video-link");
    const videoId = getVideoId(input.value);

    if (!videoId) {
        showStatus("Please enter a valid YouTube link.");
        return false;
    }

    if (videos.includes(videoId)) {
        showStatus("This video has already been added.");
        return false;
    }

    videos.push(videoId);
    input.value = "";

    displayVideos();
    showStatus("Video added successfully.");
    return true;
}

// Display all added videos
function displayVideos() {
    const list = document.getElementById("video-list");
    list.innerHTML = "";

    videos.forEach(function(videoId, index) {
        const item = document.createElement("li");

        const link = document.createElement("a");
        link.href = "https://www.youtube.com/watch?v=" + videoId;
        link.textContent = "Video " + (index + 1) + ": " + videoId;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove";

        removeButton.onclick = function() {
            videos.splice(index, 1);
            displayVideos();
        };

        item.appendChild(link);
        item.appendChild(document.createTextNode(" "));
        item.appendChild(removeButton);
        list.appendChild(item);
    });
}

// Save the thread using browser local storage
function saveThread() {
    const name = document.getElementById("thread-name")
                            .value.trim();

    if (name === "") {
        showStatus("Please enter a thread name.");
        return;
    }

    const pendingLink = document.getElementById("video-link")
                                .value.trim();

    if (pendingLink && !addVideo()) {
        return;
    }

    if (videos.length === 0) {
        showStatus("Please add at least one video.");
        return;
    }

    const thread = {
        name: name,
        videos: [...videos]
    };

    const updatedThreads = [...threads];

    let index = currentThread;

    if (index === null) {
        updatedThreads.push(thread);
        index = updatedThreads.length - 1;
    } else {
        updatedThreads[index] = thread;
    }

    try {
        localStorage.setItem(
            "vidlinkThreads",
            JSON.stringify(updatedThreads)
        );

        threads = updatedThreads;
        currentThread = index;

        displaySavedThreads();
        showStatus("Thread saved successfully.");

    } catch {
        showStatus("Unable to save the thread.");
    }
}

//Warren: Create a separate function for opening of a thread 
//Warren: add loadThread(thread.videos) to push to view port referenced from -> vidLoader.js

function openThread(index) {
    const thread = threads[index];
    currentThread = index;

    document.getElementById("thread-name").value = thread.name;
    document.getElementById("video-link").value = "";

    videos = [...thread.videos]; //Warren: unpacks the videos in the thread 

    displayVideos();  
    loadThread(thread.videos);
}

// Display previously saved threads

// Search saved threads by name
function searchThreads() {
    displaySavedThreads();
}

// Display saved threads with checkboxes and search filtering
function displaySavedThreads() {
    const list = document.getElementById("saved-threads");
    const searchInput = document.getElementById("thread-search");

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    list.innerHTML = "";

    const filteredThreads = threads
        .map(function(thread, index) {
            return { thread: thread, index: index };
        })
        .filter(function(item) {
            return item.thread.name
                .toLowerCase()
                .includes(searchText);
        });

    if (filteredThreads.length === 0) {
        const item = document.createElement("li");
        item.textContent = searchText
            ? "No threads found."
            : "No saved threads yet.";

        list.appendChild(item);
        return;
    }

    filteredThreads.forEach(function(item) {
        const listItem = document.createElement("li");

        // Checkbox for selecting a thread
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = "thread-select-" + item.index;
        checkbox.checked = selectedThreadIndexes.has(item.index);
        checkbox.setAttribute(
            "aria-label",
            "Select " + item.thread.name + " for export"
        );

        checkbox.addEventListener("change", function() {
            if (checkbox.checked) {
                selectedThreadIndexes.add(item.index);
            } else {
                selectedThreadIndexes.delete(item.index);
            }
        });

        // Label for checkbox
         const label = document.createElement("label");
         label.htmlFor = checkbox.id;
         label.textContent = item.thread.name;

        // Button to open the selected thread
        const openButton = document.createElement("button");
        openButton.type = "button";
        openButton.textContent = "Open";

        openButton.onclick = function() {
            openThread(item.index);
            showStatus("Saved thread opened.");
        };

        listItem.appendChild(checkbox);
        listItem.appendChild(label);
        listItem.appendChild(openButton);

        list.appendChild(listItem);
    });
}


// Start a new thread
function newThread() {
    document.getElementById("thread-name").value = "";
    document.getElementById("video-link").value = "";

    videos = [];
    currentThread = null;
    clearVideoPlayer();
    displayVideos();
    showStatus("New thread created.");
}

// Display feedback to the user
function showStatus(message) {
    document.getElementById("status").textContent = message;
}

// Retrieve saved threads when the page loads
try {
    const saved = JSON.parse(
        localStorage.getItem("vidlinkThreads") || "[]"
    );

    if (Array.isArray(saved)) {
        threads = saved.filter(function(thread) {
            return thread &&
                typeof thread.name === "string" &&
                Array.isArray(thread.videos) &&
                thread.videos.every(function(id) {
                    return typeof id === "string" &&
                        /^[A-Za-z0-9_-]{11}$/.test(id);
                });
        });
    }

    displaySavedThreads();

} catch {
    showStatus("Unable to load saved threads.");
}

// Export selected threads as a JSON file
function exportSelectedThreads() {
    const status = document.getElementById("export-status");

    if (selectedThreadIndexes.size === 0) {
        status.textContent = "Please select at least one thread to export.";
        return;
    }

    const selectedThreads = Array.from(selectedThreadIndexes)
        .map(function(index) {
            return threads[index];
        })
        .filter(Boolean);

    const jsonData = JSON.stringify(selectedThreads, null, 2);

    const blob = new Blob([jsonData], {
        type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "learning-threads.json";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    status.textContent =
        selectedThreads.length + " thread(s) exported successfully.";
}

// Delete selected threads from Local Storage
function deleteSelectedThreads() {
    const status = document.getElementById("delete-status");

    if (selectedThreadIndexes.size === 0) {
        status.textContent = "Please select at least one thread to delete.";
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete the selected threads?"
    );

    if (!confirmed) {
        return;
    }

    // Keep only threads that are not selected
    const updatedThreads = threads.filter(function(thread, index) {
        return !selectedThreadIndexes.has(index);
    });

    // Save the updated list before changing the current data
    try {
        localStorage.setItem(
            "vidlinkThreads",
            JSON.stringify(updatedThreads)
        );
    } catch {
        status.textContent = "Unable to delete the selected threads.";
        return;
    }

    threads = updatedThreads;
    selectedThreadIndexes.clear();

    // Reset the editor because the saved thread list has changed
    currentThread = null;
    clearVideoPlayer();
    videos = [];

document.getElementById("thread-name").value = "";
document.getElementById("video-link").value = "";
clearVideoPlayer();
displayVideos();
displaySavedThreads();

    status.textContent = "Selected threads deleted successfully.";
}