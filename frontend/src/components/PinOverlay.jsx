import { useState } from 'react';

export default function PinOverlay({ expectedPin, onUnlock }) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (entered === expectedPin) {
      setError(false);
      onUnlock();
    } else {
      setError(true);
    }
  };

  return (
    <div className="pin-overlay">
      <form className="pin-card" onSubmit={handleSubmit}>
        <div className="brand-logo large">S</div>
        <h2>Enter PIN</h2>
        <p className="muted-text">Enter your 4-digit PIN to unlock SoloSpend</p>
        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          className="pin-input"
          placeholder="••••"
          value={entered}
          onChange={(e) => setEntered(e.target.value)}
          autoFocus
        />
        {error && <p className="error-text">Incorrect PIN. Try again.</p>}
        <button type="submit" className="btn-primary">
          Unlock
        </button>
      </form>
    </div>
  );
}
