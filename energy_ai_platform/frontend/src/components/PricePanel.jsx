export function PricePanel({ live }) {
  return (
    <div className="card-grid">
      {live.map((item) => (
        <div key={item.symbol} className="card">
          <h3>{item.symbol}</h3>
          <p className="price">${item.last_price.toFixed(2)}</p>
          <p>Volume: {item.volume.toLocaleString()}</p>
          <p>Open Interest: {item.open_interest.toLocaleString()}</p>
        </div>
      ))}
    </div>
  )
}
