require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;

if (!clientId || !clientSecret) {
    console.error("❌ CLIENT_ID or CLIENT_SECRET missing in .env file");
    process.exit(1);
}

// 🔐 Get Spotify Token
async function getToken() {
    const response = await axios.post(
        "https://accounts.spotify.com/api/token",
        new URLSearchParams({
            grant_type: "client_credentials",
        }),
        {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            auth: {
                username: clientId,
                password: clientSecret,
            },
        }
    );
    return response.data.access_token;
}
app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});
// 🔍 Search Track
app.get("/search", async (req, res) => {
    try {
        const token = await getToken();
        const query = req.query.q;

        const response = await axios.get(
            `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=1`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        res.json(response.data);

    } catch (err) {
        console.error("Search Error:", err.response?.data || err.message);
        res.status(500).json({ error: "Search failed" });
    }
});

// 📄 Track + Artist Details
app.get("/track-details", async (req, res) => {
    try {
        const token = await getToken();
        const trackId = req.query.id;

        const trackResponse = await axios.get(
            `https://api.spotify.com/v1/tracks/${trackId}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        const track = trackResponse.data;
        const artistId = track.artists[0].id;

        const artistResponse = await axios.get(
            `https://api.spotify.com/v1/artists/${artistId}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        res.json({
            track: track,
            artist: artistResponse.data
        });

    } catch (err) {
        console.error("Details Error:", err.response?.data || err.message);
        res.status(500).json({ error: "Track details failed" });
    }
});

// 🎵 Recommendations (Search by same artist name)
app.get("/recommendations", async (req, res) => {
    try {
        const token = await getToken();
        const artistName = req.query.artistName;

        const response = await axios.get(
            `https://api.spotify.com/v1/search?q=artist:${encodeURIComponent(artistName)}&type=track&limit=6`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        res.json(response.data.tracks.items);

    } catch (err) {
        console.error("Recommendation Error:", err.response?.data || err.message);
        res.status(500).json({ error: "Recommendation failed" });
    }
});

// 🚀 START SERVER
app.listen(3000, () => {
    console.log("🔥 Server running on http://localhost:3000 🔥");
});