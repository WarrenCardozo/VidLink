// VidLink - Thread Management and Accessibility Enhancements

(function () {
    "use strict";

    const nameInput = document.getElementById("thread-name");
    const linkInput = document.getElementById("video-link");
    const videoList = document.getElementById("video-list");
    const savedList = document.getElementById("saved-threads");
    const searchInput = document.getElementById("thread-search");

    if (!nameInput || !linkInput || !videoList || !savedList) return;

    // Live thread name character counter
    const nameCount = document.createElement("small");
    nameCount.id = "thread-name-count";
    nameInput.after(nameCount);
    nameInput.setAttribute("aria-describedby", nameCount.id);

    // Live video counter
    const videoCount = document.createElement("p");
    videoCount.setAttribute("role", "status");
    videoList.before(videoCount);
    // Remind users to save changes after reordering
const saveReminder = document.createElement("p");

saveReminder.textContent =
    "Remember to save your thread after changing the video order.";

videoList.before(saveReminder);

    // Local storage privacy information
    const privacy = document.createElement("p");

    privacy.textContent =
        "Saved threads stay in this browser. Clearing browser data may remove them.";

    savedList.after(privacy);

    // Improve search accessibility
    if (searchInput) {
        searchInput.setAttribute("aria-label", "Search saved threads");
    }

    function updateCounters() {
        nameCount.textContent =
            " " + nameInput.value.length + " characters";

        videoCount.textContent =
            videos.length +
            (videos.length === 1 ? " video" : " videos");
    }

    nameInput.addEventListener("input", updateCounters);

    // Extend YouTube URL support to livestreams
    const originalGetVideoId = getVideoId;

    getVideoId = function (link) {

        const existing = originalGetVideoId(link);

        if (existing) return existing;

        try {
            const url = new URL(link.trim());

            const match = url.pathname.match(
                /^\/live\/([A-Za-z0-9_-]{11})\/?$/
            );

            if (
                ["https:", "http:"].includes(url.protocol) &&
                ["youtube.com", "www.youtube.com",
                 "m.youtube.com"].includes(url.hostname) &&
                match
            ) {
                return match[1];
            }

        } catch {
            return null;
        }

        return null;
    };

    // Reusable function for creating buttons
    function makeButton(label, action) {

        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", action);

        return button;
    }

    // Extend video list with sequencing controls
    const originalDisplayVideos = displayVideos;

    displayVideos = function () {

        originalDisplayVideos();

        Array.from(videoList.children).forEach(
            function (item, index) {

                function move(offset) {

                    const target = index + offset;

                    if (target < 0 || target >= videos.length) {
                        return;
                    }

                    [videos[index], videos[target]] =
                        [videos[target], videos[index]];

                    displayVideos();

                    showStatus(
                        "Video moved. Save the thread to keep this order."
                    );
                }

                const up = makeButton("Move up", function () {
                    move(-1);
                });

                const down = makeButton("Move down", function () {
                    move(1);
                });

                up.disabled = index === 0;
                down.disabled = index === videos.length - 1;

                item.append(" ", up, " ", down);
            }
        );

        updateCounters();
    };

    // Extend saved threads with video counts and deletion
    const originalDisplaySavedThreads = displaySavedThreads;

    displaySavedThreads = function () {

        originalDisplaySavedThreads();

        const query = searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

        const matching = threads.map(function (thread, index) {

            return { thread, index };

        }).filter(function (entry) {

            return entry.thread.name.toLowerCase().includes(query);

        });

        matching.forEach(function (entry, position) {

            const row = savedList.children[position];

            if (!row) return;

            row.append(
                " (" + entry.thread.videos.length + " videos) "
            );

            const deleteButton = makeButton("Delete", function () {

                if (!confirm(
                    "Delete saved thread: " + entry.thread.name + "?"
                )) {
                    return;
                }

                const updated = threads.filter(function (_, i) {
                    return i !== entry.index;
                });

                try {

                    localStorage.setItem(
                        "vidlinkThreads",
                        JSON.stringify(updated)
                    );

                } catch {

                    showStatus("Unable to delete the thread.");
                    return;
                }

                threads = updated;

                if (currentThread === entry.index) {

                    currentThread = null;

                } else if (
                    currentThread !== null &&
                    currentThread > entry.index
                ) {
                    currentThread--;
                }

                displaySavedThreads();

                showStatus(
                    "Saved thread deleted. Any open editor draft is retained."
                );
            });

            row.append(deleteButton);
        });
    };

    // Keyboard accessibility
    // Press Enter to add a YouTube video
    linkInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {

            event.preventDefault();
            addVideo();
        }
    });

    // Prevent accidental loss of unsaved changes
    window.addEventListener("beforeunload", function (event) {

        const saved = currentThread === null
            ? null
            : threads[currentThread];

        const name = nameInput.value.trim();

        const changed = saved
            ? name !== saved.name ||
              JSON.stringify(videos) !== JSON.stringify(saved.videos)
            : Boolean(name || videos.length);

        if (changed || linkInput.value.trim()) {

            event.preventDefault();
            event.returnValue = "";
        }
    });

    // Initialise additional functionality
    displayVideos();
    displaySavedThreads();

})();
// Retrieve descriptive YouTube video titles
(function () {
    "use strict";

    const videoList = document.getElementById("video-list");

    if (!videoList) return;

    const titleCache = new Map();

    async function getVideoTitle(videoId) {

        if (!titleCache.has(videoId)) {

            const request = (async function () {
                try {
                    const videoUrl =
                        "https://www.youtube.com/watch?v=" + videoId;

                    const endpoint =
                        "https://www.youtube.com/oembed?url=" +
                        encodeURIComponent(videoUrl) +
                        "&format=json";

                    const response = await fetch(endpoint, {
                        credentials: "omit"
                    });

                    if (!response.ok) return null;

                    const data = await response.json();

                    return typeof data.title === "string"
                        ? data.title.trim()
                        : null;

                } catch {
                    return null;
                }
            })();

            titleCache.set(videoId, request);
        }

        return titleCache.get(videoId);
    }

    function displayVideoTitles() {

        const links = videoList.querySelectorAll("li a");

        links.forEach(async function (link, index) {

            const url = new URL(link.href);
            const videoId = url.searchParams.get("v");

            if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) {
                return;
            }

            const title = await getVideoTitle(videoId);

            if (!videoList.contains(link)) return;

            link.textContent =
                "Video " + (index + 1) + ": " +
                (title || videoId);
        });
    }

    const originalDisplayVideos = displayVideos;

    displayVideos = function () {
        originalDisplayVideos();
        displayVideoTitles();
    };

    displayVideoTitles();

})();
