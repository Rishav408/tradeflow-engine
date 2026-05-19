import { useRef, useEffect } from 'react';

export default function MarketTicker({ ticks }) {
  const prevRef = useRef({});

  useEffect(() => {
    ticks.forEach((t) => { prevRef.current[t.symbol] = t.price; });
  }, [ticks]);

  if (!ticks.length) {
    return (
      <div className="ticker-bar">
        <div className="ticker-item">
          <span className="ticker-symbol" style={{ color: 'var(--text-muted)' }}>
            Connecting to market feed...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="ticker-bar">
      {ticks.map((tick) => {
        const prev = prevRef.current[tick.symbol] ?? tick.price;
        const flashClass = tick.price > prev
          ? 'tick-flash-up'
          : tick.price < prev
            ? 'tick-flash-down'
            : '';
        return (
          <div key={tick.symbol} className={`ticker-item ${flashClass}`}>
            <span className="ticker-symbol">{tick.symbol}</span>
            <span className="ticker-price">
              ₹{tick.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
            <span className={`ticker-change ${tick.change >= 0 ? 'up' : 'down'}`}>
              {tick.change >= 0 ? '▲' : '▼'} {Math.abs(tick.change).toFixed(2)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}