
// showThreadEditor() toggles between hidden and not hidden depending on if the text/arrow is clicked

// showImportStatus() displays the status of the import, mainly for error checking, to check reason it failed 

// normalizeThread() Checks the pasted semi-structured JSON from importThreadJson() and turns it into a valid saved threads object

// importThreadJson() Used by a button to show or hide a text box with a button to import saved threads for the sharing feature. 

function showThreadEditor() {
  const editor = document.getElementById("thread-editor");
  const btn = document.getElementById("create-thread-btn");

  editor.hidden = !editor.hidden; // only two states 
  btn.textContent = editor.hidden ? "+ Create New Thread" : "Close Thread";
}

function showImportStatus(message) {
    document.getElementById("import-status").textContent = message;
}

function normalizeThread(raw) {
    if (!raw || typeof raw.name !== "string" || raw.name.trim() === "" ||
        !Array.isArray(raw.videos)) {
        return null;
    }
    // raw is validated:
    // raw is an object with a non-empty string name and a videos array
    // the individual video entries are checked in the loop below


    const ids = [];

    raw.videos.forEach(function(entry) {
        if (typeof entry !== "string") return; // skips anything that is not text 

        const text = entry.trim(); // remove trailing spaces and leading spaces

        // regex check for entire string matching against [A-Za-z0-9_-]{11}
        // if looks like video id then use as is, otherwise pass it to getVideoId in incase it is the full youtube link
        const id = /^[A-Za-z0-9_-]{11}$/.test(text) ? text : getVideoId(text); 
            

        // 1. Truthiness check, if  getVideoId outputs a null value(failed link) then dont push to ids
        // 2. If duplicate video then don't push
        if (id && !ids.includes(id)) {
            ids.push(id);
        }
    });

    if (ids.length === 0) return null;

    return { name: raw.name.trim(), videos: ids };
}

function importThreadJson() {
    const box = document.getElementById("json-input");
    let data;


    // JSON.parse throws an error on invalid JSON
    try {
        data = JSON.parse(box.value);
    } catch {
        showImportStatus("That is not valid JSON.");
        return;
    }
    
 
    // either 1 thread or multiple thread, hence data vs [data]
    const list = Array.isArray(data) ? data : [data];

    // in the case of normalizeThread() returning null for invalid threads, .filter(Boolean) removes those nulls
    // thus, imported holds clean valid values
    const imported = list.map(normalizeThread).filter(Boolean);


    // imported returned [] if .filter(Boolean) returned null
    if (imported.length === 0) {
        showImportStatus('No valid threads found. Each needs a "name" and a "videos" list.');
        return;
    }

    // problem: if threads is changed first and the save to storage fails (full,browser blocked), the page shows
    // imported threads that were never saved (they vanish on refresh)
    // therefore:
    // builds a new list instead of changing threads directly
    // this way threads is untouched if saving fails
    const updated = [...threads, ...imported];



    // saves to localStorage first, it can fail (storage full or blocked)
    try {
        localStorage.setItem("vidlinkThreads", JSON.stringify(updated));
    } catch {
        showImportStatus("Unable to save the imported thread.");
        return;
    }


    // save worked, safe to update the threads variable and refresh the display
    threads = updated;
    displaySavedThreads();


    // opens the first imported thread
    // the new threads sit at the end of the list, so this index is where they start
    openThread(threads.length - imported.length);

    box.value = "";

        // shows how many threads were imported, with wording for one or many
    showImportStatus(
        imported.length === 1
            ? "Thread imported."
            : imported.length + " threads imported."
    );
}