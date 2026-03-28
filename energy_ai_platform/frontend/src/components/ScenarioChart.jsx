import { Line, LineChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function ScenarioChart({ scenarios }) {
  if (!scenarios.length) return null

  const merged = scenarios[0].forecast_path.map((point, idx) => {
    const row = { horizon: point.horizon }
    scenarios.forEach((sc) => {
      row[sc.scenario_name] = sc.forecast_path[idx].price
    })
    return row
  })

  return (
    <div className="chart-card">
      <h3>Scenario Comparison</h3>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={merged}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="horizon" />
          <YAxis />
          <Tooltip />
          <Legend />
          {scenarios.map((scenario, idx) => (
            <Line
              key={scenario.scenario_name}
              type="monotone"
              dataKey={scenario.scenario_name}
              stroke={['#ef4444', '#f59e0b', '#10b981'][idx % 3]}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
