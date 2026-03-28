import { useEffect, useMemo, useState } from 'react'
import { fetchLiveData, fetchPrediction, fetchScenarios } from './lib/api'
import { PricePanel } from './components/PricePanel'
import { ForecastChart } from './components/ForecastChart'
import { ScenarioChart } from './components/ScenarioChart'
import './styles.css'

const SYMBOLS = ['BRENT', 'WTI', 'HENRY_HUB', 'LNG']

export default function App() {
  const [symbol, setSymbol] = useState('BRENT')
  const [horizon, setHorizon] = useState('1d')
  const [live, setLive] = useState([])
  const [prediction, setPrediction] = useState(null)
  const [scenarios, setScenarios] = useState([])

  const topDrivers = useMemo(() => prediction?.key_drivers ?? [], [prediction])

  useEffect(() => {
    const loadAll = async () => {
      const [livePayload, predictionPayload, scenarioPayload] = await Promise.all([
        fetchLiveData(),
        fetchPrediction(symbol, horizon),
        fetchScenarios(symbol)
      ])
      setLive(livePayload)
      setPrediction(predictionPayload)
      setScenarios(scenarioPayload)
    }
    loadAll()
    const timer = setInterval(loadAll, 60_000)
    return () => clearInterval(timer)
  }, [symbol, horizon])

  return (
    <main className="layout">
      <header>
        <h1>Energy AI/ML Intelligence Platform</h1>
        <p>Probabilistic forecasting for crude oil and natural gas with scenario simulation.</p>
      </header>

      <section className="controls">
        <label>
          Symbol
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            {SYMBOLS.map((sym) => (
              <option key={sym}>{sym}</option>
            ))}
          </select>
        </label>
        <label>
          Horizon
          <select value={horizon} onChange={(e) => setHorizon(e.target.value)}>
            <option value="1d">Next Day</option>
            <option value="1w">Next Week</option>
            <option value="1m">Next Month</option>
          </select>
        </label>
      </section>

      <PricePanel live={live} />
      <ForecastChart prediction={prediction} />
      <ScenarioChart scenarios={scenarios} />

      <section className="chart-card">
        <h3>Key Drivers</h3>
        <ul>
          {topDrivers.map((driver) => (
            <li key={driver.feature}>
              {driver.feature}: {(driver.impact * 100).toFixed(1)}%
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
