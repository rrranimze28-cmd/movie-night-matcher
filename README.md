# 🎬 Movie Night Matcher

A real-time **Movie Night Matcher** web application built with **React (Vite)**, **Firebase Firestore**, and the **TMDB API** to help friends pick a movie to watch together effortlessly.

## ✨ Features

* **Real-Time Group Voting:** Create or join a shared room using a unique invite link and vote in real time.
* **Atomic Sync:** Uses Firebase Firestore listeners and `arrayUnion` so multiple friends can vote simultaneously without overwriting each other's choices.
* **Genre Selection:** Filter movies by genre powered by the TMDB API.
* **Instant Group Results:** Automatically calculates and displays matching movies (e.g., 100% Match) as soon as everyone votes.
* **Responsive Dark UI:** Clean and modern interface designed for both desktop and mobile.

## 🛠️ Tech Stack

* **Frontend:** React (Vite), CSS3
* **Database & Real-Time Sync:** Firebase Firestore
* **Hosting:** Firebase Hosting
* **API:** TMDB API (The Movie Database)

## 🚀 Live Demo

[Movie Night Matcher](https://movie-night-matcher-e01f4.web.app)

## 📁 Project Structure

```text
movie-night-matcher/
├── public/
├── src/
│   ├── App.jsx
│   └── firebase.js
├── .firebaserc
├── .gitignore
├── firebase.json
├── index.html
├── package.json
└── vite.config.js
