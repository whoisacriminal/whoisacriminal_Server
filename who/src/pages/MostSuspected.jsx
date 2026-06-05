import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchSuspectStats } from '../utils/api'
import './MostSuspected.css'

import yideungPhoto from '../assets/suspect/yideung.png'
import teamwonPhoto from '../assets/suspect/teamwon.png'
import sarangPhoto from '../assets/suspect/sarang.png'
import dongchangPhoto from '../assets/suspect/dongchang.png'

const suspectMetadata = {
  yun: { name: '이등', photo: yideungPhoto },
  woo: { name: '팀원', photo: teamwonPhoto },
  lee: { name: '사랑', photo: sarangPhoto },
  jo: { name: '동창', photo: dongchangPhoto },
}

const defaultSuspects = [
  { suspectId: 'yun', suspectName: '이등', picks: 0, percentage: 0, photo: yideungPhoto },
  { suspectId: 'woo', suspectName: '팀원', picks: 0, percentage: 0, photo: teamwonPhoto },
  { suspectId: 'lee', suspectName: '사랑', picks: 0, percentage: 0, photo: sarangPhoto },
  { suspectId: 'jo', suspectName: '동창', picks: 0, percentage: 0, photo: dongchangPhoto },
]

function MostSuspected() {
  const navigate = useNavigate()
  const [suspects, setSuspects] = useState([])
  const [totalPicks, setTotalPicks] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    fetchSuspectStats()
      .then((data) => {
        if (!isMounted) return
        const loadedSuspects = data.stats.map((stat) => ({
          suspectId: stat.suspectId,
          suspectName: stat.suspectName,
          picks: stat.picks,
          percentage: stat.percentage,
          photo: suspectMetadata[stat.suspectId]?.photo || dongchangPhoto,
        }))
        setSuspects(loadedSuspects)
        setTotalPicks(data.totalPicks)
      })
      .catch((fetchError) => {
        console.error('용의자 통계 불러오기 실패:', fetchError)
        if (!isMounted) return
        setError('용의자 통계를 불러오지 못했습니다.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const displayedSuspects = suspects.length ? suspects : defaultSuspects
  const sortedSuspects = [...displayedSuspects].sort((a, b) => b.picks - a.picks)

  return (
    <main className="most-suspected-page">
      <h1 className="most-suspected-title">최다 지목 용의자</h1>

      {loading && <p className="most-suspected-status">통계 데이터를 불러오는 중입니다...</p>}
      {error && <p className="most-suspected-status most-suspected-status--error">{error}</p>}

      <div className="most-suspected-summary">
        <p>총 지목 횟수: {totalPicks}회</p>
      </div>

      <section className="suspect-photo-list" aria-label="용의자 득표율">
        {sortedSuspects.map((suspect) => (
          <article className="suspect-photo-card" key={suspect.suspectId}>
            <div className="suspect-photo-frame">
              <img src={suspect.photo} alt={`${suspect.suspectName} 증명사진`} />
            </div>
            <strong>{suspect.percentage}%</strong>
            <p className="suspect-picks">{suspect.picks}회 지목</p>
            <div className="suspect-percent-bar" aria-hidden="true">
              <span style={{ width: `${suspect.percentage}%` }} />
            </div>
          </article>
        ))}
      </section>

      <button className="most-suspected-back" type="button" onClick={() => navigate('/ranking')}>
        랭킹 확인
      </button>
    </main>
  )
}

export default MostSuspected
