import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function ForecastChart({ prediction }) {
  if (!prediction) return null

  const data = [
    { label: 'P10', value: prediction.confidence_interval.p10 },
    { label: 'P50', value: prediction.confidence_interval.p50 },
    { label: 'P90', value: prediction.confidence_interval.p90 }
  ]

  return (
    <div className="chart-card">
      <h3>Forecast Distribution ({prediction.horizon})</h3>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Area type="monotone" dataKey="value" stroke="#2563eb" fill="#93c5fd" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
