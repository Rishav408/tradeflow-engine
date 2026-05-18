import { useRef, useEffect } from 'react';

export default function MarketTicker({ ticks }) {
  const prevPrices = useRef({});

  useEffect(() => {
    ticks.forEach((t) => { prevPrices.current[t.symbol] = t.price; });
  }, [ticks]);

  if (!ticks.length) {
    return (
      <div className="ticker-strip">
        <div className="ticker-item">
          <span className="ticker-symbol" style={{ color: 'var(--text-muted)' }}>
            Waiting for market data...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="ticker-strip">
      {ticks.map((tick) => {
        const prev = prevPrices.current[tick.symbol] || tick.price;
        const flashClass = tick.price > prev ? 'ticker-flash-green' : tick.price < prev ? 'ticker-flash-red' : '';
        return (
          <div key={tick.symbol} className={`ticker-item ${flashClass}`}>
            <span className="ticker-symbol">{tick.symbol}</span>
            <span className="ticker-price">₹{tick.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            <span className={`ticker-change ${tick.change >= 0 ? 'up' : 'down'}`}>
              {tick.change >= 0 ? '▲' : '▼'} {Math.abs(tick.change).toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
