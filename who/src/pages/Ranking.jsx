import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchAllRankings, getGamePlayTime } from '../utils/api'
import './Ranking.css'

function formatPlayTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}분 ${String(seconds).padStart(2, '0')}초`
}

export default function Ranking() {
  const navigate = useNavigate()
  const [rankings, setRankings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [animatedTime, setAnimatedTime] = useState(0)

  const detectiveName = window.localStorage.getItem('detectiveName') || '나'
  const criminalCaught = window.localStorage.getItem('criminalCaught') === 'true'
  const lastPlayTime = parseInt(window.localStorage.getItem('lastPlayTime') || '0', 10)
  const lastSuspectName = window.localStorage.getItem('lastSuspectName') || ''
  const myRecord = {
    name: detectiveName,
    playTime: lastPlayTime || getGamePlayTime(),
    criminalCaught,
    suspectName: lastSuspectName,
  }

  useEffect(() => {
    let isMounted = true

    fetchAllRankings()
      .then((data) => {
        if (!isMounted) return
        setRankings(data)
      })
      .catch((fetchError) => {
        console.error('랭킹 불러오기 실패:', fetchError)
        if (!isMounted) return
        setError('랭킹 정보를 불러오지 못했습니다.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const records = (() => {
    const normalizedName = detectiveName.trim()

    const dedupedByName = []
    const seenNames = new Set()
    const sortedByRank = [...rankings].sort((a, b) => {
      if (a.playTime !== b.playTime) return a.playTime - b.playTime
      return new Date(a.createdAt) - new Date(b.createdAt)
    })

    for (const record of sortedByRank) {
      const key = String(record.name).trim()
      if (!seenNames.has(key)) {
        seenNames.add(key)
        dedupedByName.push({
          ...record,
          isCurrentUser: key === normalizedName,
        })
      }
    }

    const hasCurrentUser = dedupedByName.some((record) => record.isCurrentUser)
    if (hasCurrentUser) {
      return dedupedByName.map((record, index) => ({
        ...record,
        rank: index + 1,
      }))
    }

    if (!myRecord.playTime || myRecord.playTime <= 0) {
      return dedupedByName.map((record, index) => ({
        ...record,
        rank: index + 1,
      }))
    }

    const inserted = [...dedupedByName]
    const insertIndex = inserted.findIndex((record) => myRecord.playTime < record.playTime)
    const row = {
      id: 'local',
      name: normalizedName,
      playTime: myRecord.playTime,
      criminalCaught: myRecord.criminalCaught,
      isCurrentUser: true,
    }

    if (insertIndex === -1) {
      inserted.push(row)
    } else {
      inserted.splice(insertIndex, 0, row)
    }

    return inserted.map((record, index) => ({
      ...record,
      rank: index + 1,
    }))
  })()

  const myRank = records.find((r) => r.isCurrentUser)?.rank ?? '-'
  const animatedMinutes = Math.floor(animatedTime / 60)
  const animatedSeconds = String(animatedTime % 60).padStart(2, '0')
  const arrestStatusLabel = criminalCaught ? '범인 검거 성공' : '범인 검거 실패'

  useEffect(() => {
    let animationFrame = 0
    const delayTimer = setTimeout(() => {
      const duration = 1400
      const startTime = performance.now()

      function countUp(now) {
        const progress = Math.min((now - startTime) / duration, 1)
        const easedProgress = 1 - Math.pow(1 - progress, 3)
        setAnimatedTime(Math.round(myRecord.playTime * easedProgress))
        if (progress < 1) animationFrame = requestAnimationFrame(countUp)
      }

      animationFrame = requestAnimationFrame(countUp)
    }, 400)

    return () => {
      clearTimeout(delayTimer)
      cancelAnimationFrame(animationFrame)
    }
  }, [myRecord.playTime])

  return (
    <div className="ranking-page">
      <main className="ranking-board">
        {error && <p className="ranking-error">{error}</p>}

        {/* ── 왼쪽: 내 기록 카드 ── */}
        <section className="ranking-my-panel">
          <p className="ranking-eyebrow">오늘의 수사 기록</p>
          <h1 className="ranking-my-title">내 플레이 시간</h1>

          <div
            className="ranking-my-time"
            aria-live="polite"
            aria-label={formatPlayTime(animatedTime)}
          >
            <span className="time-group">
              <span className="time-num">{animatedMinutes}</span>
              <span className="time-unit">분</span>
            </span>
            <span className="time-group">
              <span className="time-num">{animatedSeconds}</span>
              <span className="time-unit">초</span>
            </span>
          </div>

          <div className="ranking-rank-stamp">
            CLASS RANK {String(myRank).padStart(2, '0')}
          </div>

          <div
            className={[
              'ranking-arrest-stamp',
              criminalCaught ? 'ranking-arrest-stamp--success' : 'ranking-arrest-stamp--failed',
            ].join(' ')}
          >
            {arrestStatusLabel}
          </div>

          <div className="ranking-my-footer">
            <p className="ranking-my-name">{myRecord.name}의 기록</p>
            <p className="ranking-my-record-no">
              Record No.{String(myRank).padStart(2, '0')}
            </p>
          </div>

          <p className="ranking-flavor-text">
            {criminalCaught
              ? '검거 결과까지 오늘의 기록에 남았습니다.'
              : '미해결 기록도 칠판에 함께 남았습니다.'}
          </p>
        </section>

        {/* ── 오른쪽: 랭킹 기록판 ── */}
        <section className="ranking-board-panel">
          <div className="ranking-board-header">
            <div className="ranking-board-header-labels">
              <p className="ranking-eyebrow ranking-eyebrow--en">CLASS RECORD</p>
              <p className="ranking-today-label">TODAY'S RESULT</p>
            </div>
            <h2 className="ranking-board-title">플레이 시간 랭킹</h2>
          </div>

          <ol className="ranking-list">
            {records.map((record, index) => (
              <li
                key={record.id}
                className={[
                  'ranking-row',
                  record.rank === 1 ? 'ranking-row--first' : '',
                  record.isCurrentUser ? 'ranking-row--me' : '',
                ].filter(Boolean).join(' ')}
                style={{ '--row-delay': `${460 + index * 82}ms` }}
              >
                <span className="ranking-row-num">
                  {String(record.rank).padStart(2, '0')}
                </span>
                <span className="ranking-row-main">
                  <span className="ranking-row-name">{record.name}</span>
                  {record.isCurrentUser && (
                    <span className="ranking-row-me-tag">내 기록</span>
                  )}
                </span>
                <span
                  className={[
                    'ranking-row-arrest',
                    record.criminalCaught ? 'ranking-row-arrest--success' : 'ranking-row-arrest--failed',
                  ].join(' ')}
                >
                  {record.criminalCaught ? '검거 성공' : '검거 실패'}
                </span>
                <span className="ranking-row-time">
                  {formatPlayTime(record.playTime)}
                </span>
              </li>
            ))}
          </ol>
        </section>

      </main>

      <div className="ranking-actions">
        <button
          className="ranking-btn ranking-btn--secondary"
          type="button"
          onClick={() => navigate('/inputname')}
        >
          다시 도전하기
        </button>
        <button
          className="ranking-btn ranking-btn--primary"
          type="button"
          onClick={() => navigate('/')}
        >
          처음 화면으로
        </button>
      </div>
    </div>
  )
}
