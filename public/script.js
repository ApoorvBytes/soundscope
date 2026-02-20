async function searchSong() {
    const query = document.getElementById("songInput").value.trim();

    if (!query) {
        alert("Please enter a song name");
        return;
    }

    document.getElementById("result").innerHTML = `
    <div class="loading-card">
        <ul class="wave-menu">
            <li></li>
            <li></li>
            <li></li>
            <li></li>
            <li></li>
            <li></li>
            <li></li>
            <li></li>
            <li></li>
            <li></li>
        </ul>
        <p>Analyzing your track...</p>
    </div>
`;

    try {
        // 🔍 Search
        const searchResponse = await fetch(`/search?q=${query}`);
        const searchData = await searchResponse.json();

        if (!searchData.tracks || searchData.tracks.items.length === 0) {
            document.getElementById("result").innerHTML = "No song found";
            return;
        }

        const track = searchData.tracks.items[0];

        // 📄 Details
        const detailsResponse = await fetch(`/track-details?id=${track.id}`);
        const detailsData = await detailsResponse.json();

        const detailedTrack = detailsData.track;
        const artist = detailsData.artist;

        displayResult(detailedTrack, artist);

        // 🎶 Recommendations
        const recResponse = await fetch(`/recommendations?artistName=${artist.name}`);
        const recommendations = await recResponse.json();

        displayRecommendations(recommendations, detailedTrack.id);

    } catch (error) {
        console.error("Frontend Error:", error);
        document.getElementById("result").innerHTML = "Something went wrong.";
    }
}

// 🎭 Mood Logic
function detectMood(track) {
    const title = track.name.toLowerCase();
    const duration = track.duration_ms / 60000;

    let mood = "🎧 Balanced Mood";
    let color = "#1db954";
    let score = 50; // default mid

    if (track.explicit) {
        mood = "🔥 Party Vibes";
        color = "#ff4d4d";
        score = 85;
    }
    else if (title.includes("love")) {
        mood = "❤️ Romantic";
        color = "#ff66b2";
        score = 70;
    }
    else if (title.includes("night")) {
        mood = "🌙 Night Chill";
        color = "#6c5ce7";
        score = 40;
    }
    else if (duration > 5) {
        mood = "🎵 Deep / Chill";
        color = "#00b894";
        score = 35;
    }
    else if (duration < 2.5) {
        mood = "⚡ Energetic";
        color = "#fdcb6e";
        score = 75;
    }

    return { mood, color, score };
}

function getBackgroundForMood(mood) {
    if (mood.includes("Party")) return "linear-gradient(135deg, #ff416c, #ff4b2b)";
    if (mood.includes("Romantic")) return "linear-gradient(135deg, #ff9a9e, #fecfef)";
    if (mood.includes("Night")) return "linear-gradient(135deg, #141e30, #243b55)";
    if (mood.includes("Deep")) return "linear-gradient(135deg, #134e5e, #71b280)";
    if (mood.includes("Energetic")) return "linear-gradient(135deg, #f7971e, #ffd200)";
    return "linear-gradient(135deg, #0f2027, #203a43, #2c5364)";
}

// 🎵 Show Main Song
function displayResult(track, artist) {
    const moodData = detectMood(track);
    document.body.style.background = getBackgroundForMood(moodData.mood);

    let audioPlayer = "";

    if (track.preview_url) {
        audioPlayer = `
            <div class="audio-player">
                <audio controls>
                    <source src="${track.preview_url}" type="audio/mpeg">
                    Your browser does not support the audio element.
                </audio>
            </div>
        `;
    } else {
       audioPlayer = `
    <div class="no-preview">
        🎵 Preview not available for this track
    </div>
`;
    }

    document.getElementById("result").innerHTML = `
        <div class="result-content">
            <img src="${track.album.images[0].url}" class="album-cover">
            <div class="track-info">
                <h2>${track.name}</h2>
                <p><strong>Artist:</strong> ${artist.name}</p>
                <p><strong>Album:</strong> ${track.album.name}</p>
                <p><strong>Duration:</strong> ${(track.duration_ms / 60000).toFixed(2)} minutes</p>

                <div class="mood-badge" style="background:${moodData.color}">
    ${moodData.mood}
</div>

<div class="mood-meter">
    <div class="mood-bar" 
         style="width:${moodData.score}%; background:${moodData.color}">
    </div>
</div>

                ${audioPlayer}
            </div>
        </div>
    `;
}

// 🎶 Show Recommendations
function displayRecommendations(tracks, currentTrackId) {
    const resultDiv = document.getElementById("result");

    const filteredTracks = tracks.filter(t => t.id !== currentTrackId);

    if (filteredTracks.length === 0) {
        resultDiv.insertAdjacentHTML("beforeend",
            `<p style="margin-top:20px;">No recommendations available.</p>`
        );
        return;
    }

    let html = `<h3 style="margin-top:30px;">🎵 Recommended Songs</h3>`;

    filteredTracks.slice(0, 5).forEach(track => {
        html += `
            <div class="recommendation-item" onclick="analyzeRecommended('${track.name.replace(/'/g, "\\'")}')">
                <img src="${track.album.images[2]?.url || track.album.images[0]?.url}" />
                <div>
                    <strong>${track.name}</strong><br>
                    <span>${track.artists[0].name}</span>
                </div>
            </div>
        `;
    });

    resultDiv.insertAdjacentHTML("beforeend", html);
}

// 🔁 Click Recommendation
async function analyzeRecommended(songName) {
    document.getElementById("songInput").value = songName;
    await searchSong();
}