import { useEffect, useState } from 'react'
import { doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore'
import { db } from './firebase'
import './App.css'

const GENRES = [
  {
    id: 'all',
    name: 'All Popular',
    color: '#fbbf24',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6L12 2z" />
      </svg>
    )
  },
  {
    id: '28',
    name: 'Action',
    color: '#f97316',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    )
  },
  {
    id: '35',
    name: 'Comedy',
    color: '#34d399',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
        <line x1="9" y1="9" x2="9.01" y2="9" />
        <line x1="15" y1="9" x2="15.01" y2="9" />
      </svg>
    )
  },
  {
    id: '10749',
    name: 'Romance',
    color: '#f43f5e',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    )
  },
  {
    id: '27',
    name: 'Horror',
    color: '#a78bfa',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
      </svg>
    )
  }
]

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 6).toUpperCase()
}

function getTrailerUrl(title) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' official trailer')}`
}

function App() {
  const [movies, setMovies] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [roomCode] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('room')?.toUpperCase() || generateRoomCode()
  })
  const [copied, setCopied] = useState(false)

  const [players, setPlayers] = useState([])
  const [votes, setVotes] = useState({}) // { [movieId]: [player1, player2] }

  const [playerName, setPlayerName] = useState('')
  const [currentPlayer, setCurrentPlayer] = useState('')
  const [selectedGenre, setSelectedGenre] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [phase, setPhase] = useState('name') // 'name' | 'genre' | 'voting' | 'results'

  const apiKey = import.meta.env.VITE_TMDB_API_KEY

  // Keep ?room=XXXX in URL
  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('room') !== roomCode) {
      url.searchParams.set('room', roomCode)
      window.history.replaceState({}, '', url.toString())
    }
  }, [roomCode])

  // Real-time sync with Firebase Firestore across ANY device/phone
  useEffect(() => {
    const roomRef = doc(db, 'rooms', roomCode)
    const unsubscribe = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data()
        setPlayers(data.players || [])
        setVotes(data.votes || {})
        if (data.movies && data.movies.length > 0) {
          setMovies(data.movies)
        }
        if (data.selectedGenre) {
          setSelectedGenre(data.selectedGenre)
        }
      } else {
        setPlayers([])
        setVotes({})
      }
    })

    return () => unsubscribe()
  }, [roomCode])

  async function fetchMoviesByGenre(genreId) {
    setLoading(true)
    setError(null)
    try {
      const url =
        genreId === 'all'
          ? `https://api.themoviedb.org/3/movie/popular?api_key=${apiKey}&language=en-US&page=1`
          : `https://api.themoviedb.org/3/discover/movie?api_key=${apiKey}&with_genres=${genreId}&sort_by=popularity.desc&language=en-US&page=1`

      const res = await fetch(url)
      if (!res.ok) {
        throw new Error('Failed to fetch movies. Please check your API key or connection.')
      }
      const data = await res.json()
      const top20 = data.results.slice(0, 20)
      setMovies(top20)
      setCurrentIndex(0)
      setPhase('voting')

      // Save the 20 movies & genre to Firestore so everyone in the room gets the exact same list
      const roomRef = doc(db, 'rooms', roomCode)
      await setDoc(roomRef, { selectedGenre: genreId, movies: top20 }, { merge: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  function handleNameSubmit(e) {
    e.preventDefault()
    const trimmed = playerName.trim()
    if (!trimmed) return
    setCurrentPlayer(trimmed)
    setPlayerName('')
    if (selectedGenre && movies.length > 0) {
      setCurrentIndex(0)
      setPhase('voting')
    } else {
      setPhase('genre')
    }
  }

  function handleSelectGenre(genreId) {
    setSelectedGenre(genreId)
    fetchMoviesByGenre(genreId)
  }

  async function handleVote(liked) {
    const movie = movies[currentIndex]
    const nextVotes = { ...votes }

    if (liked) {
      const existing = nextVotes[movie.id] || []
      if (!existing.includes(currentPlayer)) {
        nextVotes[movie.id] = [...existing, currentPlayer]
      }
    }

    setVotes(nextVotes)

    if (currentIndex + 1 < movies.length) {
      setCurrentIndex((prev) => prev + 1)
    } else {
      const nextPlayers = players.includes(currentPlayer)
        ? players
        : [...players, currentPlayer]

      setPlayers(nextPlayers)
      setPhase('results')

      // Save player + their votes to Firestore in real time
      const roomRef = doc(db, 'rooms', roomCode)
      await setDoc(
        roomRef,
        {
          players: nextPlayers,
          votes: nextVotes,
          selectedGenre,
          movies
        },
        { merge: true }
      )
    }
  }

  function handleNextPlayer() {
    setCurrentPlayer('')
    setCurrentIndex(0)
    setPhase('name')
  }

  async function handleResetAll() {
    setPlayers([])
    setVotes({})
    setMovies([])
    setSelectedGenre(null)
    setCurrentPlayer('')
    setCurrentIndex(0)
    setPhase('name')

    const roomRef = doc(db, 'rooms', roomCode)
    await deleteDoc(roomRef)
  }

  const rankedMovies = movies
    .map((movie) => {
      const voters = votes[movie.id] || []
      const count = voters.length
      const percentage = players.length > 0 ? Math.round((count / players.length) * 100) : 0
      return { ...movie, voters, count, percentage }
    })
    .filter((m) => m.count > 0)
    .sort((a, b) => b.percentage - a.percentage || b.count - a.count || b.vote_average - a.vote_average)

  const perfectMatches = rankedMovies.filter((m) => m.percentage === 100)
  const otherMatches = rankedMovies.filter((m) => m.percentage < 100)

  if (loading) {
    return <h2 className="status-msg">Loading 20 movies...</h2>
  }

  if (error) {
    return <h2 className="status-msg error">Error: {error}</h2>
  }

  const currentMovie = movies[currentIndex]
  const progress = movies.length > 0 ? ((currentIndex + 1) / movies.length) * 100 : 0

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">Movie Night Matcher</h1>

        <div className="room-bar">
          <span className="room-code">
            Room: <strong>{roomCode}</strong>
          </span>
          <button
            type="button"
            className={`btn-copy ${copied ? 'copied' : ''}`}
            onClick={handleCopyLink}
          >
            {copied ? '✓ Link Copied!' : 'Copy Invite Link'}
          </button>
        </div>

        <div className="players-bar">
          Joined &amp; voted ({players.length}):{' '}
          <strong>{players.length > 0 ? players.join(', ') : 'No one yet'}</strong>
        </div>
      </header>

      {/* PHASE 1: Enter Name */}
      {phase === 'name' && (
        <div className="name-card">
          <h2 className="welcome-title">What should we watch tonight?</h2>
          <p className="welcome-subtitle">
            Enter your name, pick a genre, vote on <strong>20 movies</strong>, and discover the
            movie everyone wants to watch.
          </p>

          <form onSubmit={handleNameSubmit} className="name-form">
            <input
              type="text"
              className="name-input"
              placeholder="Enter your name..."
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Continue
            </button>
          </form>

          {players.length > 0 && (
            <div className="view-results-wrap">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPhase('results')}
              >
                View Group Results
              </button>
            </div>
          )}
        </div>
      )}

      {/* PHASE 1.5: Choose Genre */}
      {phase === 'genre' && (
        <div className="name-card">
          <h2 className="welcome-title">Pick a genre, {currentPlayer}!</h2>
          <p className="welcome-subtitle">
            We&apos;ll show you <strong>20 movies</strong> from the genre you choose.
          </p>
          <div className="genre-grid">
            {GENRES.map((g) => (
              <button
                key={g.id}
                type="button"
                className="genre-card"
                onClick={() => handleSelectGenre(g.id)}
              >
                <div style={{ width: '32px', height: '32px', color: g.color, marginBottom: '6px' }}>
                  {g.icon}
                </div>
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PHASE 2: Voting Card */}
      {phase === 'voting' && currentMovie && (
        <div className="voting-section">
          <p className="voting-status">
            <span>{currentPlayer}</span> is voting ({currentIndex + 1} / {movies.length})
          </p>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="movie-vote-card">
            <img
              className="movie-vote-poster"
              src={`https://image.tmdb.org/t/p/w500${currentMovie.poster_path}`}
              alt={currentMovie.title}
            />
            <div className="movie-vote-details">
              <div>
                <h2 className="movie-vote-title">{currentMovie.title}</h2>
                <div className="movie-meta">
                  <span className="meta-badge rating">
                    ★ {currentMovie.vote_average.toFixed(1)}
                  </span>
                  {currentMovie.release_date && (
                    <span className="meta-badge">{currentMovie.release_date.slice(0, 4)}</span>
                  )}
                </div>
                <div className="overview-box">
                  <p className="movie-overview">
                    {currentMovie.overview || 'No description available for this movie.'}
                  </p>
                </div>
              </div>

              <div className="vote-actions">
                <button className="btn-vote btn-skip" onClick={() => handleVote(false)}>
                  <span className="icon">✕</span> Skip
                </button>
                <button className="btn-vote btn-like" onClick={() => handleVote(true)}>
                  <span className="icon">♥</span> Like
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 3: Combined Group Results */}
      {phase === 'results' && (
        <section className="results-header">
          <h2>Group Results</h2>
          <div className="results-actions">
            <button className="btn btn-primary" onClick={handleNextPlayer}>
              + Next Person Votes
            </button>
            <button className="btn btn-secondary" onClick={handleResetAll}>
              Start Over
            </button>
          </div>

          {perfectMatches.length > 0 && (
            <div className="to-watch-section">
              <div className="to-watch-header">
                <span className="to-watch-badge">★ 100% MATCH</span>
                <h3 className="to-watch-title">To Watch Tonight</h3>
              </div>
              <div className="results-grid">
                {perfectMatches.map((movie) => (
                  <div key={movie.id} className="result-card winner">
                    <img
                      className="result-poster"
                      src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                      alt={movie.title}
                    />
                    <div className="result-body">
                      <div className="winner-badge">★ TO WATCH</div>
                      <h3 className="result-title">{movie.title}</h3>
                      <div className="match-percent perfect">{movie.percentage}% Match</div>
                      <p className="match-voters">
                        {movie.count}/{players.length} votes ({movie.voters.join(', ')})
                      </p>
                      <a
                        className="btn-trailer"
                        href={getTrailerUrl(movie.title)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        ▶ Watch Trailer
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {otherMatches.length > 0 && (
            <div style={{ marginBottom: '36px' }}>
              <h3 className="section-heading">Other Matches</h3>
              <div className="results-grid">
                {otherMatches.map((movie) => (
                  <div key={movie.id} className="result-card">
                    <img
                      className="result-poster"
                      src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                      alt={movie.title}
                    />
                    <div className="result-body">
                      <h3 className="result-title">{movie.title}</h3>
                      <div className="match-percent">{movie.percentage}% Match</div>
                      <p className="match-voters">
                        {movie.count}/{players.length} votes ({movie.voters.join(', ')})
                      </p>
                      <a
                        className="btn-trailer"
                        href={getTrailerUrl(movie.title)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        ▶ Watch Trailer
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {players.length > 0 && (
            <div className="picks-section">
              <h3 className="section-heading">Everyone&apos;s Picks</h3>
              <div className="picks-grid">
                {players.map((p) => {
                  const likedTitles = movies
                    .filter((m) => (votes[m.id] || []).includes(p))
                    .map((m) => m.title)
                  return (
                    <div key={p} className="player-pick-card">
                      <div className="player-pick-header">
                        <span className="player-avatar">{p.charAt(0)}</span>
                        <span className="player-pick-name">{p}</span>
                        <span className="player-pick-count">{likedTitles.length} liked</span>
                      </div>
                      <div className="movie-tags">
                        {likedTitles.length > 0 ? (
                          likedTitles.map((title) => (
                            <span key={title} className="movie-tag">
                              {title}
                            </span>
                          ))
                        ) : (
                          <span className="movie-tag empty">No likes yet</span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {rankedMovies.length === 0 && (
            <p className="empty-msg">No movies were liked yet!</p>
          )}
        </section>
      )}
    </div>
  )
}

export default App